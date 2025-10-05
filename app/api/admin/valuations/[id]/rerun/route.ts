import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getGeminiValuation } from '@/lib/utils/gemini'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    // Check if user is admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('user_id', user.id)
      .single()
    
    if (userData?.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    
    const serviceClient = createServiceClient()
    
    // Get existing valuation
    const { data: valuation, error: fetchError } = await serviceClient
      .from('valuations')
      .select('*')
      .eq('valuation_id', params.id)
      .single()
    
    if (fetchError || !valuation) {
      return NextResponse.json({ error: 'Valuation not found' }, { status: 404 })
    }
    
    // Update status to processing
    await serviceClient
      .from('valuations')
      .update({ 
        status: 'processing',
        retry_count: (valuation.retry_count || 0) + 1
      })
      .eq('valuation_id', params.id)
    
    try {
      // Re-run Gemini valuation
      const geminiResult = await getGeminiValuation(
        valuation.domain,
        valuation.tld,
        valuation.features
      )
      
      // Update valuation with new results
      const { data: updatedValuation, error: updateError } = await serviceClient
        .from('valuations')
        .update({
          status: 'completed',
          processed_at: new Date().toISOString(),
          gemini_response_raw: geminiResult.raw,
          gemini_model: geminiResult.model,
          gemini_prompt_hash: geminiResult.promptHash,
          bin_value: geminiResult.result.bin_value,
          price_min: geminiResult.result.price_min,
          price_max: geminiResult.result.price_max,
          currency: geminiResult.result.currency,
          confidence: geminiResult.result.confidence,
          rationale_summary: geminiResult.result.rationale,
          tags: geminiResult.result.tags,
          assumptions: geminiResult.result.assumptions,
          error_message: null
        })
        .eq('valuation_id', params.id)
        .select()
        .single()
      
      if (updateError) {
        throw updateError
      }
      
      // Log audit trail
      await serviceClient
        .from('audit_logs')
        .insert({
          user_id: user.id,
          action: 'valuation_rerun',
          details: {
            valuation_id: params.id,
            retry_count: valuation.retry_count + 1
          }
        })
      
      return NextResponse.json({ valuation: updatedValuation })
      
    } catch (geminiError) {
      // Update as failed
      await serviceClient
        .from('valuations')
        .update({
          status: 'failed',
          error_message: geminiError instanceof Error ? geminiError.message : 'AI processing failed',
          processed_at: new Date().toISOString()
        })
        .eq('valuation_id', params.id)
      
      return NextResponse.json({ 
        error: 'Failed to re-run valuation',
        message: geminiError instanceof Error ? geminiError.message : 'Unknown error'
      }, { status: 500 })
    }
    
  } catch (error) {
    console.error('Re-run valuation error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
