import { GoogleGenerativeAI } from '@google/generative-ai'
import { DomainFeatures, ValuationResult, GeminiResponse } from '@/lib/types/database'
import { z } from 'zod'
import crypto from 'crypto'

// Validation schema for Gemini response
const ValuationSchema = z.object({
  bin_value: z.number().min(0),
  price_min: z.number().min(0),
  price_max: z.number().min(0),
  currency: z.string(),
  confidence: z.number().min(0).max(100),
  rationale: z.array(z.string()).min(2).max(6),
  tags: z.array(z.string()),
  assumptions: z.string()
}).refine(data => data.price_min <= data.bin_value && data.bin_value <= data.price_max, {
  message: "price_min must be <= bin_value <= price_max"
})

const BrandabilitySchema = z.object({
  brandability_score: z.number().min(0).max(100),
  tagline: z.string().max(200),
  rationale: z.string().optional()
})

/**
 * Sanitize prompt input to prevent injection
 */
function sanitizePromptInput(input: any): string {
  if (typeof input === 'string') {
    // Remove any potential prompt injection attempts
    return input.replace(/\[INST\]|\[\/INST\]|<\|im_start\|>|<\|im_end\|>/gi, '')
      .slice(0, 10000) // Limit length
  }
  return JSON.stringify(input).slice(0, 10000)
}

/**
 * Generate hash of prompt for versioning
 */
function generatePromptHash(prompt: string): string {
  return crypto.createHash('sha256').update(prompt).digest('hex').slice(0, 16)
}

/**
 * Get Gemini valuation for a domain
 */
export async function getGeminiValuation(
  domain: string,
  tld: string,
  features: DomainFeatures
): Promise<{ result: ValuationResult; raw: any; model: string; promptHash: string }> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not configured')
  }
  
  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ 
    model: 'gemini-1.5-flash',
    generationConfig: {
      temperature: 0.3, // Lower temperature for more consistent output
      topP: 0.95,
      topK: 40,
      maxOutputTokens: 1024,
    }
  })
  
  // Construct the prompt
  const prompt = `You are a professional domain name valuation expert. Analyze the following domain and provide a conservative, market-realistic valuation.

Domain: ${sanitizePromptInput(domain + '.' + tld)}

Deterministic Features:
${JSON.stringify(features, null, 2)}

Your task:
1. Provide a conservative BIN (Buy It Now) price in USD
2. Provide a realistic price range (min to max)
3. Rate your confidence (0-100%)
4. Give 2-6 bullet points explaining your rationale
5. List relevant tags/factors
6. State your assumptions

Important guidelines:
- Be CONSERVATIVE with valuations
- Most domains are worth $10-$1000, only exceptional domains exceed this
- Premium .com domains can be valued higher
- Domains with numbers, hyphens, or long length typically have lower value
- Dictionary words and brandable domains have higher value
- Consider TLD: .com > .net > .org > others
- Cap unrealistic values - don't suggest prices over $100,000 unless truly exceptional

Respond ONLY with valid JSON matching this exact schema:
{
  "bin_value": <number>,
  "price_min": <number>,
  "price_max": <number>,
  "currency": "USD",
  "confidence": <0-100>,
  "rationale": ["bullet 1", "bullet 2", ...],
  "tags": ["tag1", "tag2", ...],
  "assumptions": "explanation of assumptions and missing data"
}

Ensure: price_min <= bin_value <= price_max`
  
  const promptHash = generatePromptHash(prompt)
  
  try {
    const result = await model.generateContent(prompt)
    const response = result.response
    const text = response.text()
    
    // Try to extract JSON from the response
    let jsonText = text.trim()
    
    // Remove markdown code blocks if present
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    
    // Try to find JSON object
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No JSON object found in response')
    }
    
    const parsed = JSON.parse(jsonMatch[0])
    
    // Validate with schema
    const validated = ValuationSchema.parse(parsed)
    
    return {
      result: validated,
      raw: { text, parsed },
      model: 'gemini-1.5-flash',
      promptHash
    }
  } catch (error) {
    console.error('Gemini valuation error:', error)
    
    // Provide fallback valuation based on heuristics
    const fallbackValuation = generateFallbackValuation(domain, tld, features)
    
    return {
      result: fallbackValuation,
      raw: { error: error instanceof Error ? error.message : 'Unknown error', fallback: true },
      model: 'fallback-heuristic',
      promptHash
    }
  }
}

/**
 * Get Gemini brandability score for a domain candidate
 */
export async function getGeminiBrandability(
  domain: string,
  features: DomainFeatures
): Promise<{ score: number; tagline: string; raw: any }> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not configured')
  }
  
  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ 
    model: 'gemini-1.5-flash',
    generationConfig: {
      temperature: 0.7, // Slightly higher for creative taglines
      topP: 0.95,
      topK: 40,
      maxOutputTokens: 256,
    }
  })
  
  const prompt = `You are a branding expert. Evaluate this domain name candidate for brandability.

Domain: ${sanitizePromptInput(domain)}

Features:
${JSON.stringify(features, null, 2)}

Rate the brandability (0-100) considering:
- Memorability
- Pronounceability
- Uniqueness
- Professional appeal
- Market fit

Also provide a catchy 1-sentence tagline (max 15 words) for this domain.

Respond ONLY with valid JSON:
{
  "brandability_score": <0-100>,
  "tagline": "your tagline here"
}`
  
  try {
    const result = await model.generateContent(prompt)
    const response = result.response
    const text = response.text()
    
    let jsonText = text.trim()
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
    
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No JSON object found in response')
    }
    
    const parsed = JSON.parse(jsonMatch[0])
    const validated = BrandabilitySchema.parse(parsed)
    
    return {
      score: validated.brandability_score,
      tagline: validated.tagline,
      raw: { text, parsed }
    }
  } catch (error) {
    console.error('Gemini brandability error:', error)
    
    // Fallback brandability
    const score = Math.max(20, Math.min(80, features.pronounceable_score))
    return {
      score,
      tagline: `A ${score > 60 ? 'great' : 'potential'} domain for your business`,
      raw: { error: error instanceof Error ? error.message : 'Unknown error', fallback: true }
    }
  }
}

/**
 * Generate fallback valuation using heuristics
 */
function generateFallbackValuation(
  domain: string,
  tld: string,
  features: DomainFeatures
): ValuationResult {
  let baseValue = 100 // Start at $100
  
  // TLD factor
  const tldMultiplier: Record<string, number> = {
    'com': 3.0,
    'net': 1.5,
    'org': 1.3,
    'io': 2.0,
    'ai': 2.5,
    'co': 1.8
  }
  baseValue *= tldMultiplier[tld] || 0.5
  
  // Length factor (shorter is better)
  if (features.length <= 5) {
    baseValue *= 5
  } else if (features.length <= 8) {
    baseValue *= 2
  } else if (features.length > 15) {
    baseValue *= 0.3
  }
  
  // Dictionary words are valuable
  if (features.has_dictionary_match) {
    baseValue *= 2
  }
  
  // Pronounceability
  baseValue *= (features.pronounceable_score / 50)
  
  // Penalties
  if (features.has_numbers) {
    baseValue *= 0.4
  }
  if (features.has_hyphens) {
    baseValue *= 0.5
  }
  if (features.repeated_characters) {
    baseValue *= 0.7
  }
  
  // Calculate range
  const binValue = Math.round(baseValue)
  const priceMin = Math.round(binValue * 0.6)
  const priceMax = Math.round(binValue * 1.5)
  
  const tags = []
  if (features.length <= 6) tags.push('short')
  if (features.has_dictionary_match) tags.push('dictionary-word')
  if (features.pronounceable_score > 70) tags.push('pronounceable')
  if (tld === 'com') tags.push('premium-tld')
  if (features.has_numbers) tags.push('contains-numbers')
  if (features.has_hyphens) tags.push('contains-hyphens')
  
  return {
    bin_value: binValue,
    price_min: priceMin,
    price_max: priceMax,
    currency: 'USD',
    confidence: 60, // Lower confidence for fallback
    rationale: [
      `Domain length: ${features.length} characters`,
      `TLD: .${tld}`,
      features.has_dictionary_match ? 'Contains dictionary words' : 'No dictionary words',
      `Pronounceability score: ${features.pronounceable_score}/100`
    ],
    tags,
    assumptions: 'Fallback heuristic valuation used. AI service unavailable. Based on domain length, TLD, and basic features.'
  }
}
