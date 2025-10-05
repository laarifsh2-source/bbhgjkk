import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { validateAndNormalizeDomain, extractDomainFeatures, sanitizeDomainInput } from '@/lib/utils/domain'
import { getGeminiValuation } from '@/lib/utils/gemini'

const VALUATION_COST_COINS = parseInt(process.env.VALUATION_COST_COINS || '10')

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { domain: inputDomain } = body
    
    if (!inputDomain) {
      return NextResponse.json({ error: 'Domain is required' }, { status: 400 })
    }
    
    // Sanitize input
    const sanitized = sanitizeDomainInput(inputDomain)
    
    // Validate and normalize domain
    const { normalized, tld, domain, isValid, error: validationError } = validateAndNormalizeDomain(sanitized)
    
    if (!isValid) {
      return NextResponse.json({ error: validationError || 'Invalid domain' }, { status: 400 })
    }
    
    // Extract features
    const features = extractDomainFeatures(normalized)
    
    // Generate idempotency key
    const idempotencyKey = `valuation-${user.id}-${normalized}-${Date.now()}`
    
    // Use service client for database operations
    const serviceClient = createServiceClient()
    
    try {
      // Create valuation with atomic coin deduction
      const { data: valuationId, error: createError } = await serviceClient.rpc(
        'create_valuation_with_coin_deduction',
        {
          p_user_id: user.id,
          p_domain: domain,
          p_tld: tld,
          p_normalized_domain: normalized,
          p_features: features,
          p_cost_in_coins: VALUATION_COST_COINS,
          p_idempotency_key: idempotencyKey
        }
      )
      
      if (createError) {
        if (createError.message.includes('Insufficient coins')) {
          return NextResponse.json({ 
            error: 'Insufficient coins', 
            required: VALUATION_COST_COINS 
          }, { status: 402 })
        }
        throw createError
      }
      
      // Update status to processing
      await serviceClient
        .from('valuations')
        .update({ status: 'processing' })
        .eq('valuation_id', valuationId)
      
      // Get Gemini valuation
      try {
        const geminiResult = await getGeminiValuation(domain, tld, features)
        
        // Update valuation with results
        await serviceClient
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
            assumptions: geminiResult.result.assumptions
          })
          .eq('valuation_id', valuationId)
        
        // Fetch and return complete valuation
        const { data: valuation } = await serviceClient
          .from('valuations')
          .select('*')
          .eq('valuation_id', valuationId)
          .single()
        
        return NextResponse.json({ 
          success: true, 
          valuation,
          cost_in_coins: VALUATION_COST_COINS
        })
        
      } catch (geminiError) {
        console.error('Gemini error:', geminiError)
        
        // Update valuation as failed
        await serviceClient
          .from('valuations')
          .update({
            status: 'failed',
            error_message: geminiError instanceof Error ? geminiError.message : 'AI processing failed',
            processed_at: new Date().toISOString()
          })
          .eq('valuation_id', valuationId)
        
        return NextResponse.json({ 
          error: 'Failed to process valuation',
          valuation_id: valuationId
        }, { status: 500 })
      }
      
    } catch (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json({ 
        error: dbError instanceof Error ? dbError.message : 'Database error' 
      }, { status: 500 })
    }
    
  } catch (error) {
    console.error('Valuation error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '10')
    const offset = parseInt(searchParams.get('offset') || '0')
    
    const { data: valuations, error } = await supabase
      .from('valuations')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)
    
    if (error) {
      throw error
    }
    
    return NextResponse.json({ valuations })
    
  } catch (error) {
    console.error('Get valuations error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
