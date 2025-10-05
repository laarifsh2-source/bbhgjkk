-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE valuation_status AS ENUM ('pending', 'processing', 'completed', 'failed');
CREATE TYPE transaction_type AS ENUM ('purchase', 'spend', 'refund', 'admin_adjustment');

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'user',
  coins_balance INTEGER NOT NULL DEFAULT 0 CHECK (coins_balance >= 0),
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Valuations table
CREATE TABLE public.valuations (
  valuation_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  tld TEXT NOT NULL,
  normalized_domain TEXT NOT NULL, -- punycode normalized
  request_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  status valuation_status NOT NULL DEFAULT 'pending',
  cost_in_coins INTEGER NOT NULL,
  
  -- Deterministic features
  features JSONB NOT NULL, -- stores all domain features
  
  -- Gemini response
  gemini_response_raw JSONB, -- raw response from Gemini
  gemini_model TEXT,
  gemini_prompt_hash TEXT, -- hash of prompt for versioning
  
  -- Parsed valuation results
  bin_value NUMERIC(12, 2),
  price_min NUMERIC(12, 2),
  price_max NUMERIC(12, 2),
  currency TEXT DEFAULT 'USD',
  confidence INTEGER CHECK (confidence >= 0 AND confidence <= 100),
  rationale_summary JSONB, -- array of bullet points
  tags JSONB, -- array of tags/factors
  assumptions TEXT,
  
  -- Admin overrides
  is_overridden BOOLEAN DEFAULT FALSE,
  override_by UUID REFERENCES public.users(user_id),
  override_at TIMESTAMPTZ,
  override_reason TEXT,
  
  -- Metadata
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  is_favorite BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Combiner sessions table
CREATE TABLE public.combiner_sessions (
  session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  seed_words JSONB NOT NULL, -- array of seed words
  candidates_json JSONB NOT NULL, -- array of candidate results
  max_candidates INTEGER NOT NULL,
  cost_in_coins INTEGER NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Coin transactions table (immutable audit log)
CREATE TABLE public.coin_transactions (
  tx_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  amount INTEGER NOT NULL, -- positive for credit, negative for debit
  type transaction_type NOT NULL,
  related_object_id UUID, -- references valuation_id or session_id
  related_object_type TEXT, -- 'valuation' or 'combiner_session' or 'purchase'
  description TEXT,
  idempotency_key TEXT UNIQUE,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Payment gateway details (for purchases)
  payment_gateway TEXT,
  payment_reference TEXT,
  payment_metadata JSONB
);

-- Audit logs table
CREATE TABLE public.audit_logs (
  log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(user_id) ON DELETE SET NULL,
  action TEXT NOT NULL, -- e.g., 'valuation_override', 'user_role_change', 'coin_adjustment'
  details JSONB NOT NULL,
  ip_address INET,
  user_agent TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_valuations_user_id ON public.valuations(user_id);
CREATE INDEX idx_valuations_domain ON public.valuations(normalized_domain);
CREATE INDEX idx_valuations_status ON public.valuations(status);
CREATE INDEX idx_valuations_created_at ON public.valuations(created_at DESC);
CREATE INDEX idx_valuations_user_created ON public.valuations(user_id, created_at DESC);

CREATE INDEX idx_combiner_sessions_user_id ON public.combiner_sessions(user_id);
CREATE INDEX idx_combiner_sessions_created_at ON public.combiner_sessions(created_at DESC);

CREATE INDEX idx_coin_transactions_user_id ON public.coin_transactions(user_id);
CREATE INDEX idx_coin_transactions_timestamp ON public.coin_transactions(timestamp DESC);
CREATE INDEX idx_coin_transactions_type ON public.coin_transactions(type);
CREATE INDEX idx_coin_transactions_idempotency ON public.coin_transactions(idempotency_key);

CREATE INDEX idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON public.audit_logs(timestamp DESC);
CREATE INDEX idx_audit_logs_action ON public.audit_logs(action);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_valuations_updated_at BEFORE UPDATE ON public.valuations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
