-- Script to promote a user to admin role
-- Usage: Replace 'user@example.com' with the actual email address

-- Check current role
SELECT email, role, coins_balance 
FROM public.users 
WHERE email = 'user@example.com';

-- Promote to admin
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'user@example.com';

-- Verify the change
SELECT email, role, coins_balance 
FROM public.users 
WHERE email = 'user@example.com';

-- Optional: Add bonus coins to the admin account
UPDATE public.users 
SET coins_balance = coins_balance + 1000 
WHERE email = 'user@example.com';
