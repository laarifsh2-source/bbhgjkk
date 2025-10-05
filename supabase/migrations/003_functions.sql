-- Function to atomically deduct coins and create valuation record
CREATE OR REPLACE FUNCTION public.create_valuation_with_coin_deduction(
  p_user_id UUID,
  p_domain TEXT,
  p_tld TEXT,
  p_normalized_domain TEXT,
  p_features JSONB,
  p_cost_in_coins INTEGER,
  p_idempotency_key TEXT
)
RETURNS UUID AS $$
DECLARE
  v_valuation_id UUID;
  v_current_balance INTEGER;
BEGIN
  -- Lock the user row for update
  SELECT coins_balance INTO v_current_balance
  FROM public.users
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  -- Check if user has enough coins
  IF v_current_balance < p_cost_in_coins THEN
    RAISE EXCEPTION 'Insufficient coins. Current balance: %, Required: %', v_current_balance, p_cost_in_coins;
  END IF;
  
  -- Check for duplicate idempotency key
  IF EXISTS (SELECT 1 FROM public.coin_transactions WHERE idempotency_key = p_idempotency_key) THEN
    -- Return existing valuation_id for this idempotency key
    SELECT related_object_id INTO v_valuation_id
    FROM public.coin_transactions
    WHERE idempotency_key = p_idempotency_key AND related_object_type = 'valuation';
    RETURN v_valuation_id;
  END IF;
  
  -- Create valuation record
  INSERT INTO public.valuations (
    user_id, domain, tld, normalized_domain, features, cost_in_coins, status
  ) VALUES (
    p_user_id, p_domain, p_tld, p_normalized_domain, p_features, p_cost_in_coins, 'pending'
  ) RETURNING valuation_id INTO v_valuation_id;
  
  -- Deduct coins from user
  UPDATE public.users
  SET coins_balance = coins_balance - p_cost_in_coins
  WHERE user_id = p_user_id;
  
  -- Record coin transaction
  INSERT INTO public.coin_transactions (
    user_id, amount, type, related_object_id, related_object_type, 
    description, idempotency_key
  ) VALUES (
    p_user_id, -p_cost_in_coins, 'spend', v_valuation_id, 'valuation',
    'Domain valuation for ' || p_domain, p_idempotency_key
  );
  
  RETURN v_valuation_id;
END;
$$ LANGUAGE plpgsql;

-- Function to atomically deduct coins and create combiner session
CREATE OR REPLACE FUNCTION public.create_combiner_session_with_coin_deduction(
  p_user_id UUID,
  p_seed_words JSONB,
  p_max_candidates INTEGER,
  p_cost_in_coins INTEGER,
  p_idempotency_key TEXT
)
RETURNS UUID AS $$
DECLARE
  v_session_id UUID;
  v_current_balance INTEGER;
BEGIN
  -- Lock the user row for update
  SELECT coins_balance INTO v_current_balance
  FROM public.users
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  -- Check if user has enough coins
  IF v_current_balance < p_cost_in_coins THEN
    RAISE EXCEPTION 'Insufficient coins. Current balance: %, Required: %', v_current_balance, p_cost_in_coins;
  END IF;
  
  -- Check for duplicate idempotency key
  IF EXISTS (SELECT 1 FROM public.coin_transactions WHERE idempotency_key = p_idempotency_key) THEN
    -- Return existing session_id for this idempotency key
    SELECT related_object_id INTO v_session_id
    FROM public.coin_transactions
    WHERE idempotency_key = p_idempotency_key AND related_object_type = 'combiner_session';
    RETURN v_session_id;
  END IF;
  
  -- Create combiner session record (empty candidates initially)
  INSERT INTO public.combiner_sessions (
    user_id, seed_words, candidates_json, max_candidates, cost_in_coins
  ) VALUES (
    p_user_id, p_seed_words, '[]'::JSONB, p_max_candidates, p_cost_in_coins
  ) RETURNING session_id INTO v_session_id;
  
  -- Deduct coins from user
  UPDATE public.users
  SET coins_balance = coins_balance - p_cost_in_coins
  WHERE user_id = p_user_id;
  
  -- Record coin transaction
  INSERT INTO public.coin_transactions (
    user_id, amount, type, related_object_id, related_object_type, 
    description, idempotency_key
  ) VALUES (
    p_user_id, -p_cost_in_coins, 'spend', v_session_id, 'combiner_session',
    'Domain combiner session', p_idempotency_key
  );
  
  RETURN v_session_id;
END;
$$ LANGUAGE plpgsql;

-- Function to add coins (admin or payment)
CREATE OR REPLACE FUNCTION public.add_coins(
  p_user_id UUID,
  p_amount INTEGER,
  p_type transaction_type,
  p_description TEXT,
  p_idempotency_key TEXT,
  p_payment_gateway TEXT DEFAULT NULL,
  p_payment_reference TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_tx_id UUID;
BEGIN
  -- Check for duplicate idempotency key
  IF EXISTS (SELECT 1 FROM public.coin_transactions WHERE idempotency_key = p_idempotency_key) THEN
    -- Return existing transaction
    SELECT tx_id INTO v_tx_id
    FROM public.coin_transactions
    WHERE idempotency_key = p_idempotency_key;
    RETURN v_tx_id;
  END IF;
  
  -- Lock the user row for update
  SELECT user_id FROM public.users WHERE user_id = p_user_id FOR UPDATE;
  
  -- Add coins to user
  UPDATE public.users
  SET coins_balance = coins_balance + p_amount
  WHERE user_id = p_user_id;
  
  -- Record coin transaction
  INSERT INTO public.coin_transactions (
    user_id, amount, type, description, idempotency_key,
    payment_gateway, payment_reference
  ) VALUES (
    p_user_id, p_amount, p_type, p_description, p_idempotency_key,
    p_payment_gateway, p_payment_reference
  ) RETURNING tx_id INTO v_tx_id;
  
  RETURN v_tx_id;
END;
$$ LANGUAGE plpgsql;
