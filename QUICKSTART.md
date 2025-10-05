# Quick Start Guide

Get your Domain Valuation SaaS up and running in 15 minutes!

## Prerequisites

- Node.js 18+ installed
- Supabase account (free tier works)
- Gemini API key (free tier works)

## Step-by-Step Setup

### 1. Install Dependencies (2 min)

```bash
npm install
```

### 2. Set Up Supabase (5 min)

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for provisioning (2-3 minutes)
3. Go to **Project Settings** > **API** and copy:
   - Project URL
   - anon/public key
   - service_role key

### 3. Get Gemini API Key (2 min)

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click "Create API Key"
3. Copy the key (starts with `AIza...`)

### 4. Configure Environment (1 min)

```bash
# Copy example file
cp .env.example .env.local

# Edit .env.local and paste your keys
```

Your `.env.local` should look like:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
GEMINI_API_KEY=AIzaSy...
NEXT_PUBLIC_APP_URL=http://localhost:3000
VALUATION_COST_COINS=10
COMBINER_COST_COINS=5
```

### 5. Verify Setup (30 sec)

```bash
npm run verify
```

All checks should pass ✅

### 6. Set Up Database (3 min)

**Option A: Supabase Dashboard**

1. Open your Supabase project
2. Go to **SQL Editor**
3. Click **New Query**
4. Copy and run each migration file:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_functions.sql`

**Option B: Supabase CLI** (if installed)

```bash
supabase link --project-ref your-project-ref
supabase db push
```

### 7. Start Development Server (30 sec)

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 8. Create Your Account (1 min)

1. Click **Get Started**
2. Enter email and password
3. You'll get 100 free coins!

### 9. Make Yourself Admin (1 min)

In Supabase **SQL Editor**, run:

```sql
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'your-email@example.com';
```

Sign out and back in to see the Admin Panel.

### 10. Test Everything! (2 min)

✅ Try evaluating a domain: `example.com`
✅ Try the domain combiner: `tech`, `smart`, `app`
✅ Check your transaction history
✅ Visit the admin panel

## 🎉 Congratulations!

Your Domain Valuation SaaS is now running!

## Common Issues

### "npm install" fails
- Update Node.js to version 18+
- Try: `npm cache clean --force`
- Delete `node_modules` and retry

### "Invalid API key" error
- Double-check `.env.local` has no extra spaces
- Make sure keys don't have quotes around them
- Restart dev server after changing `.env.local`

### Database connection fails
- Verify Supabase project is active
- Check credentials in `.env.local`
- Ensure migrations were run successfully

### Gemini API errors
- Verify API key is correct
- Check you have quota remaining
- Try again (rate limit may apply)

## Next Steps

1. **Read the docs**: Check out [README.md](README.md) for full documentation
2. **Customize**: Update branding in `app/page.tsx`
3. **Deploy**: Follow [SETUP_GUIDE.md](SETUP_GUIDE.md) for production deployment
4. **Add features**: See [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) for roadmap

## Need Help?

- Review [SETUP_GUIDE.md](SETUP_GUIDE.md) for detailed instructions
- Check [ARCHITECTURE.md](ARCHITECTURE.md) for technical details
- Run `npm run verify` to diagnose issues

---

**Total Setup Time**: ~15 minutes
**Difficulty**: Beginner-friendly
**Cost**: $0 (using free tiers)

Happy building! 🚀
