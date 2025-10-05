import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const { data: valuation, error } = await supabase
      .from('valuations')
      .select('*')
      .eq('valuation_id', params.id)
      .single()
    
    if (error) {
      return NextResponse.json({ error: 'Valuation not found' }, { status: 404 })
    }
    
    // Check if user owns this valuation or is admin
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('user_id', user.id)
      .single()
    
    if (valuation.user_id !== user.id && userData?.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    
    return NextResponse.json({ valuation })
    
  } catch (error) {
    console.error('Get valuation error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { is_favorite } = body
    
    // Only allow updating is_favorite field by user
    const { data: valuation, error } = await supabase
      .from('valuations')
      .update({ is_favorite })
      .eq('valuation_id', params.id)
      .eq('user_id', user.id)
      .select()
      .single()
    
    if (error) {
      return NextResponse.json({ error: 'Failed to update' }, { status: 400 })
    }
    
    return NextResponse.json({ valuation })
    
  } catch (error) {
    console.error('Update valuation error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
