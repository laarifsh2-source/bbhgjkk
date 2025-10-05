-- Comprehensive database health check script

-- 1. Check if all tables exist
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE columns.table_name = tables.table_name) as column_count
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('users', 'valuations', 'combiner_sessions', 'coin_transactions', 'audit_logs')
ORDER BY table_name;

-- 2. Check RLS is enabled
SELECT 
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('users', 'valuations', 'combiner_sessions', 'coin_transactions', 'audit_logs');

-- 3. Check for functions
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN (
    'create_valuation_with_coin_deduction',
    'create_combiner_session_with_coin_deduction',
    'add_coins',
    'handle_new_user'
  );

-- 4. Count records in each table
SELECT 'users' as table_name, COUNT(*) as record_count FROM public.users
UNION ALL
SELECT 'valuations', COUNT(*) FROM public.valuations
UNION ALL
SELECT 'combiner_sessions', COUNT(*) FROM public.combiner_sessions
UNION ALL
SELECT 'coin_transactions', COUNT(*) FROM public.coin_transactions
UNION ALL
SELECT 'audit_logs', COUNT(*) FROM public.audit_logs;

-- 5. Check indexes
SELECT 
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- 6. Check for recent activity
SELECT 
  'Recent Users' as category,
  COUNT(*) as count
FROM public.users
WHERE created_at > NOW() - INTERVAL '7 days'
UNION ALL
SELECT 
  'Recent Valuations',
  COUNT(*)
FROM public.valuations
WHERE created_at > NOW() - INTERVAL '7 days'
UNION ALL
SELECT 
  'Recent Transactions',
  COUNT(*)
FROM public.coin_transactions
WHERE timestamp > NOW() - INTERVAL '7 days';

-- 7. Check for failed valuations
SELECT 
  status,
  COUNT(*) as count
FROM public.valuations
GROUP BY status
ORDER BY status;

-- 8. Top users by activity
SELECT 
  u.email,
  u.coins_balance,
  COUNT(v.valuation_id) as valuation_count
FROM public.users u
LEFT JOIN public.valuations v ON u.user_id = v.user_id
GROUP BY u.user_id, u.email, u.coins_balance
ORDER BY valuation_count DESC
LIMIT 10;
