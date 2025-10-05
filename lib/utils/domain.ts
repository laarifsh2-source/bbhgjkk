import psl from 'psl'
import punycode from 'punycode/'
import { DomainFeatures } from '@/lib/types/database'

// Common English dictionary words for basic matching
const COMMON_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was', 'one', 'our', 'out', 'day',
  'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did',
  'its', 'let', 'put', 'say', 'she', 'too', 'use', 'app', 'web', 'tech', 'digital', 'online', 'cloud', 'data',
  'smart', 'fast', 'best', 'pro', 'shop', 'store', 'market', 'home', 'life', 'world', 'global', 'local',
  'auto', 'car', 'food', 'health', 'money', 'news', 'sport', 'travel', 'music', 'game', 'book', 'photo'
])

/**
 * Validates and normalizes a domain name
 * Returns normalized domain and TLD, or throws error
 */
export function validateAndNormalizeDomain(input: string): {
  normalized: string
  tld: string
  domain: string
  isValid: boolean
  error?: string
} {
  try {
    // Remove protocol and trailing slashes
    let domain = input.trim().toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/.*$/, '')
    
    // Remove trailing dot
    domain = domain.replace(/\.$/, '')
    
    // Check for empty
    if (!domain) {
      return { normalized: '', tld: '', domain: '', isValid: false, error: 'Domain cannot be empty' }
    }
    
    // Convert to punycode if contains non-ASCII
    const normalized = /[^\x00-\x7F]/.test(domain) ? punycode.toASCII(domain) : domain
    
    // Parse with PSL
    const parsed = psl.parse(normalized)
    
    if (parsed.error) {
      return { normalized, tld: '', domain: normalized, isValid: false, error: parsed.error.message }
    }
    
    if (!parsed.tld) {
      return { normalized, tld: '', domain: normalized, isValid: false, error: 'Invalid TLD' }
    }
    
    // Get the domain without TLD
    const domainWithoutTld = parsed.domain || parsed.input
    
    return {
      normalized,
      tld: parsed.tld,
      domain: domainWithoutTld,
      isValid: true
    }
  } catch (error) {
    return {
      normalized: input,
      tld: '',
      domain: input,
      isValid: false,
      error: error instanceof Error ? error.message : 'Invalid domain'
    }
  }
}

/**
 * Extracts deterministic features from a domain name
 */
export function extractDomainFeatures(domain: string): DomainFeatures {
  const domainWithoutTld = domain.split('.')[0] // Get just the domain part
  
  // Basic counts
  const length = domainWithoutTld.length
  const hyphenCount = (domainWithoutTld.match(/-/g) || []).length
  const numberCount = (domainWithoutTld.match(/\d/g) || []).length
  
  // Character analysis
  const vowels = domainWithoutTld.match(/[aeiou]/gi) || []
  const vowelCount = vowels.length
  const consonants = domainWithoutTld.match(/[bcdfghjklmnpqrstvwxyz]/gi) || []
  const consonantCount = consonants.length
  const vowelConsonantRatio = consonantCount > 0 ? vowelCount / consonantCount : 0
  
  // Character types
  const characterTypes: string[] = []
  if (/[a-z]/i.test(domainWithoutTld)) characterTypes.push('alphabetic')
  if (/\d/.test(domainWithoutTld)) characterTypes.push('numeric')
  if (/-/.test(domainWithoutTld)) characterTypes.push('hyphen')
  
  // Dictionary matching
  const words = domainWithoutTld.split('-')
  const dictionaryWords = words.filter(word => COMMON_WORDS.has(word.toLowerCase()))
  const hasDictionaryMatch = dictionaryWords.length > 0
  
  // Repeated characters
  const repeatedCharacters = /(.)\1{2,}/.test(domainWithoutTld)
  
  // Pronounceability score (heuristic)
  let pronounceableScore = 50 // base score
  
  // Good vowel/consonant ratio
  if (vowelConsonantRatio >= 0.3 && vowelConsonantRatio <= 1.5) {
    pronounceableScore += 20
  }
  
  // Not too long
  if (length <= 10) {
    pronounceableScore += 15
  } else if (length > 15) {
    pronounceableScore -= 20
  }
  
  // No numbers is better
  if (numberCount === 0) {
    pronounceableScore += 10
  } else {
    pronounceableScore -= 15
  }
  
  // No hyphens is better
  if (hyphenCount === 0) {
    pronounceableScore += 10
  } else {
    pronounceableScore -= 10
  }
  
  // Has dictionary words
  if (hasDictionaryMatch) {
    pronounceableScore += 15
  }
  
  // Not too many repeated chars
  if (!repeatedCharacters) {
    pronounceableScore += 5
  }
  
  // Clamp between 0-100
  pronounceableScore = Math.max(0, Math.min(100, pronounceableScore))
  
  return {
    length,
    has_hyphens: hyphenCount > 0,
    hyphen_count: hyphenCount,
    has_numbers: numberCount > 0,
    number_count: numberCount,
    vowel_count: vowelCount,
    consonant_count: consonantCount,
    vowel_consonant_ratio: Math.round(vowelConsonantRatio * 100) / 100,
    has_dictionary_match: hasDictionaryMatch,
    dictionary_words: dictionaryWords,
    character_types: characterTypes,
    starts_with_number: /^\d/.test(domainWithoutTld),
    ends_with_number: /\d$/.test(domainWithoutTld),
    repeated_characters: repeatedCharacters,
    pronounceable_score: Math.round(pronounceableScore)
  }
}

/**
 * Sanitize domain input to prevent injection attacks
 */
export function sanitizeDomainInput(input: string): string {
  // Remove any control characters, null bytes, etc.
  return input.replace(/[\x00-\x1F\x7F]/g, '')
    .trim()
    .slice(0, 253) // Max domain length
}

/**
 * Generate combinations from seed words
 */
export function generateDomainCombinations(
  seedWords: string[],
  maxCandidates: number = 20
): string[] {
  const combinations: Set<string> = new Set()
  const sanitized = seedWords.map(w => w.toLowerCase().trim()).filter(w => w.length > 0)
  
  if (sanitized.length === 0) return []
  
  // Direct combinations
  for (let i = 0; i < sanitized.length; i++) {
    for (let j = 0; j < sanitized.length; j++) {
      if (i !== j) {
        combinations.add(sanitized[i] + sanitized[j])
        combinations.add(sanitized[i] + '-' + sanitized[j])
      }
    }
  }
  
  // Three word combinations (if we have enough words)
  if (sanitized.length >= 3) {
    for (let i = 0; i < Math.min(sanitized.length, 3); i++) {
      for (let j = 0; j < Math.min(sanitized.length, 3); j++) {
        for (let k = 0; k < Math.min(sanitized.length, 3); k++) {
          if (i !== j && j !== k && i !== k) {
            combinations.add(sanitized[i] + sanitized[j] + sanitized[k])
          }
        }
      }
    }
  }
  
  // Common prefixes and suffixes
  const prefixes = ['get', 'my', 'the', 'go', 'use']
  const suffixes = ['app', 'hub', 'ly', 'ify', 'io']
  
  for (const word of sanitized) {
    for (const prefix of prefixes) {
      combinations.add(prefix + word)
    }
    for (const suffix of suffixes) {
      combinations.add(word + suffix)
    }
  }
  
  // Convert to array and limit
  return Array.from(combinations).slice(0, maxCandidates)
}
