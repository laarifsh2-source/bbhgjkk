export type UserRole = 'user' | 'admin'
export type ValuationStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type TransactionType = 'purchase' | 'spend' | 'refund' | 'admin_adjustment'

export interface User {
  user_id: string
  email: string
  role: UserRole
  coins_balance: number
  preferences: Record<string, any>
  created_at: string
  updated_at: string
}

export interface DomainFeatures {
  length: number
  has_hyphens: boolean
  hyphen_count: number
  has_numbers: boolean
  number_count: number
  vowel_count: number
  consonant_count: number
  vowel_consonant_ratio: number
  has_dictionary_match: boolean
  dictionary_words: string[]
  character_types: string[] // ['alphabetic', 'numeric', 'hyphen']
  starts_with_number: boolean
  ends_with_number: boolean
  repeated_characters: boolean
  pronounceable_score: number // 0-100
}

export interface ValuationResult {
  bin_value: number
  price_min: number
  price_max: number
  currency: string
  confidence: number // 0-100
  rationale: string[] // 2-6 bullet points
  tags: string[]
  assumptions: string
}

export interface GeminiResponse extends ValuationResult {
  model_version?: string
  processing_time_ms?: number
}

export interface Valuation {
  valuation_id: string
  user_id: string
  domain: string
  tld: string
  normalized_domain: string
  request_time: string
  processed_at?: string
  status: ValuationStatus
  cost_in_coins: number
  features: DomainFeatures
  gemini_response_raw?: any
  gemini_model?: string
  gemini_prompt_hash?: string
  bin_value?: number
  price_min?: number
  price_max?: number
  currency?: string
  confidence?: number
  rationale_summary?: string[]
  tags?: string[]
  assumptions?: string
  is_overridden: boolean
  override_by?: string
  override_at?: string
  override_reason?: string
  error_message?: string
  retry_count: number
  is_favorite: boolean
  created_at: string
  updated_at: string
}

export interface CombinerCandidate {
  domain: string
  brandability_score: number // 0-100
  tagline: string
  features: DomainFeatures
}

export interface CombinerSession {
  session_id: string
  user_id: string
  seed_words: string[]
  candidates_json: CombinerCandidate[]
  max_candidates: number
  cost_in_coins: number
  processed_at: string
  created_at: string
}

export interface CoinTransaction {
  tx_id: string
  user_id: string
  amount: number
  type: TransactionType
  related_object_id?: string
  related_object_type?: string
  description?: string
  idempotency_key?: string
  timestamp: string
  payment_gateway?: string
  payment_reference?: string
  payment_metadata?: any
}

export interface AuditLog {
  log_id: string
  user_id?: string
  action: string
  details: Record<string, any>
  ip_address?: string
  user_agent?: string
  timestamp: string
}
