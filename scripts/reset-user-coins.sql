-- Script to reset or adjust user coins
-- Useful for testing or customer support

-- View current balance
SELECT user_id, email, coins_balance, role
FROM public.users
WHERE email = 'user@example.com';

-- Reset coins to 100 (initial amount)
UPDATE public.users
SET coins_balance = 100
WHERE email = 'user@example.com';

-- Or add specific amount
UPDATE public.users
SET coins_balance = coins_balance + 500
WHERE email = 'user@example.com';

-- Create transaction record for the adjustment
INSERT INTO public.coin_transactions (
  user_id,
  amount,
  type,
  description,
  idempotency_key
)
SELECT 
  user_id,
  500,
  'admin_adjustment',
  'Manual coin adjustment by admin',
  'admin-adjustment-' || user_id || '-' || extract(epoch from now())::text
FROM public.users
WHERE email = 'user@example.com';
