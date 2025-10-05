import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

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
    
    const body = await request.json()
    const { bin_value, price_min, price_max, confidence, reason } = body
    
    if (!reason) {
      return NextResponse.json({ error: 'Override reason required' }, { status: 400 })
    }
    
    const serviceClient = createServiceClient()
    
    // Update valuation with override
    const { data: valuation, error } = await serviceClient
      .from('valuations')
      .update({
        bin_value,
        price_min,
        price_max,
        confidence,
        is_overridden: true,
        override_by: user.id,
        override_at: new Date().toISOString(),
        override_reason: reason
      })
      .eq('valuation_id', params.id)
      .select()
      .single()
    
    if (error) {
      throw error
    }
    
    // Log audit trail
    await serviceClient
      .from('audit_logs')
      .insert({
        user_id: user.id,
        action: 'valuation_override',
        details: {
          valuation_id: params.id,
          bin_value,
          price_min,
          price_max,
          confidence,
          reason
        }
      })
    
    return NextResponse.json({ valuation })
    
  } catch (error) {
    console.error('Override valuation error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
