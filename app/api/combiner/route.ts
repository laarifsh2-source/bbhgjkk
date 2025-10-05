import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { generateDomainCombinations, extractDomainFeatures, sanitizeDomainInput } from '@/lib/utils/domain'
import { getGeminiBrandability } from '@/lib/utils/gemini'
import { CombinerCandidate } from '@/lib/types/database'

const COMBINER_COST_COINS = parseInt(process.env.COMBINER_COST_COINS || '5')

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const body = await request.json()
    const { seed_words, max_candidates = 20 } = body
    
    if (!seed_words || !Array.isArray(seed_words) || seed_words.length < 2 || seed_words.length > 4) {
      return NextResponse.json({ 
        error: 'Please provide 2-4 seed words' 
      }, { status: 400 })
    }
    
    // Sanitize seed words
    const sanitizedWords = seed_words.map(w => sanitizeDomainInput(w)).filter(w => w.length > 0)
    
    if (sanitizedWords.length < 2) {
      return NextResponse.json({ 
        error: 'At least 2 valid seed words required' 
      }, { status: 400 })
    }
    
    // Generate idempotency key
    const idempotencyKey = `combiner-${user.id}-${sanitizedWords.join('-')}-${Date.now()}`
    
    // Use service client for database operations
    const serviceClient = createServiceClient()
    
    try {
      // Create combiner session with atomic coin deduction
      const { data: sessionId, error: createError } = await serviceClient.rpc(
        'create_combiner_session_with_coin_deduction',
        {
          p_user_id: user.id,
          p_seed_words: sanitizedWords,
          p_max_candidates: Math.min(max_candidates, 20),
          p_cost_in_coins: COMBINER_COST_COINS,
          p_idempotency_key: idempotencyKey
        }
      )
      
      if (createError) {
        if (createError.message.includes('Insufficient coins')) {
          return NextResponse.json({ 
            error: 'Insufficient coins', 
            required: COMBINER_COST_COINS 
          }, { status: 402 })
        }
        throw createError
      }
      
      // Generate domain combinations
      const combinations = generateDomainCombinations(sanitizedWords, Math.min(max_candidates, 20))
      
      // Process each candidate with Gemini
      const candidates: CombinerCandidate[] = []
      
      for (const domain of combinations) {
        try {
          const features = extractDomainFeatures(domain)
          const brandability = await getGeminiBrandability(domain, features)
          
          candidates.push({
            domain,
            brandability_score: brandability.score,
            tagline: brandability.tagline,
            features
          })
        } catch (error) {
          console.error(`Error processing ${domain}:`, error)
          // Continue with next candidate
        }
      }
      
      // Sort by brandability score
      candidates.sort((a, b) => b.brandability_score - a.brandability_score)
      
      // Update session with results
      await serviceClient
        .from('combiner_sessions')
        .update({ 
          candidates_json: candidates,
          processed_at: new Date().toISOString()
        })
        .eq('session_id', sessionId)
      
      // Fetch and return complete session
      const { data: session } = await serviceClient
        .from('combiner_sessions')
        .select('*')
        .eq('session_id', sessionId)
        .single()
      
      return NextResponse.json({ 
        success: true, 
        session,
        cost_in_coins: COMBINER_COST_COINS
      })
      
    } catch (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json({ 
        error: dbError instanceof Error ? dbError.message : 'Database error' 
      }, { status: 500 })
    }
    
  } catch (error) {
    console.error('Combiner error:', error)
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
    
    const { data: sessions, error } = await supabase
      .from('combiner_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)
    
    if (error) {
      throw error
    }
    
    return NextResponse.json({ sessions })
    
  } catch (error) {
    console.error('Get combiner sessions error:', error)
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
