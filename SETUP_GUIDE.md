# Complete Setup Guide

This guide will walk you through setting up the Domain Valuation SaaS application from scratch.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Supabase Setup](#supabase-setup)
3. [Gemini API Setup](#gemini-api-setup)
4. [Local Development Setup](#local-development-setup)
5. [Database Configuration](#database-configuration)
6. [Testing the Application](#testing-the-application)
7. [Production Deployment](#production-deployment)
8. [Troubleshooting](#troubleshooting)

## Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** installed ([Download](https://nodejs.org/))
- **npm** or **yarn** package manager
- **Git** for version control
- A **Supabase** account ([Sign up](https://supabase.com))
- A **Google Cloud** account for Gemini API ([Sign up](https://cloud.google.com))

## Supabase Setup

### Step 1: Create a New Project

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Click "New Project"
3. Fill in the details:
   - **Project Name**: domain-valuation-saas
   - **Database Password**: (save this securely)
   - **Region**: Choose closest to your users
4. Click "Create new project"
5. Wait for the project to be provisioned (2-3 minutes)

### Step 2: Get API Credentials

1. Go to **Project Settings** > **API**
2. Copy the following values:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)
   - **service_role key** (starts with `eyJ...`)

⚠️ **Important**: Keep the service_role key secure! Never commit it to version control or expose it to the client.

### Step 3: Configure Authentication

1. Go to **Authentication** > **Providers**
2. Enable **Email** provider
3. Configure email templates (optional):
   - Go to **Authentication** > **Email Templates**
   - Customize "Confirm signup" and "Reset password" emails

### Step 4: Configure URL Settings

1. Go to **Authentication** > **URL Configuration**
2. Add your site URL:
   - **Site URL**: `http://localhost:3000` (for development)
   - **Redirect URLs**: Add `http://localhost:3000/**`

## Gemini API Setup

### Step 1: Enable Gemini API

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click "Get API Key"
3. Create a new API key or use an existing project
4. Copy the API key (starts with `AIza...`)

### Step 2: Understand Pricing

- Gemini 1.5 Flash is used (most cost-effective)
- Pricing: ~$0.00035 per 1K characters input
- Average valuation costs ~$0.01-0.02
- Monitor usage in [Google Cloud Console](https://console.cloud.google.com)

## Local Development Setup

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd domain-valuation-saas
```

### Step 2: Install Dependencies

```bash
npm install
```

This will install all required packages including:
- Next.js and React
- Supabase client libraries
- Google Gemini AI SDK
- Tailwind CSS
- TypeScript and type definitions

### Step 3: Environment Configuration

Create a `.env.local` file in the root directory:

```bash
# Copy the example file
cp .env.example .env.local
```

Edit `.env.local` and add your credentials:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

# Gemini API Configuration
GEMINI_API_KEY=AIzaSy...

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
VALUATION_COST_COINS=10
COMBINER_COST_COINS=5
```

### Step 4: Verify Configuration

Create a simple verification script:

```bash
node -e "
require('dotenv').config({ path: '.env.local' });
console.log('✓ Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? 'Set' : 'Missing');
console.log('✓ Supabase Anon Key:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'Set' : 'Missing');
console.log('✓ Service Role Key:', process.env.SUPABASE_SERVICE_ROLE_KEY ? 'Set' : 'Missing');
console.log('✓ Gemini API Key:', process.env.GEMINI_API_KEY ? 'Set' : 'Missing');
"
```

All values should show "Set".

## Database Configuration

### Option A: Using Supabase Dashboard (Recommended for Beginners)

1. Go to your Supabase project
2. Click **SQL Editor** in the left sidebar
3. Click **New Query**
4. Copy the contents of `supabase/migrations/001_initial_schema.sql`
5. Paste into the editor and click **Run**
6. Repeat for:
   - `002_rls_policies.sql`
   - `003_functions.sql`

### Option B: Using Supabase CLI (Recommended for Advanced Users)

1. Install Supabase CLI:

```bash
npm install -g supabase
```

2. Login to Supabase:

```bash
supabase login
```

3. Link your project:

```bash
supabase link --project-ref your-project-ref
```

Find your project ref in: **Project Settings** > **General** > **Reference ID**

4. Push migrations:

```bash
supabase db push
```

### Verify Database Setup

Run this SQL query in Supabase SQL Editor:

```sql
-- Check if tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('users', 'valuations', 'combiner_sessions', 'coin_transactions', 'audit_logs');
```

You should see all 5 tables listed.

## Testing the Application

### Step 1: Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Step 2: Create Test Account

1. Click **Get Started** or **Sign Up**
2. Enter test email: `test@example.com`
3. Enter password: `testpassword123`
4. Click **Create Account**

You should be redirected to the dashboard with 100 free coins.

### Step 3: Test Domain Valuation

1. Enter a domain: `example.com`
2. Click **Evaluate Domain**
3. Wait for results (5-15 seconds)
4. Verify you see:
   - BIN Value
   - Price Range
   - Confidence Score
   - Rationale bullets
   - Tags

### Step 4: Test Domain Combiner

1. Navigate to **Domain Combiner**
2. Enter seed words: `tech`, `smart`, `app`
3. Click **Generate Domain Ideas**
4. Verify you see:
   - List of candidate domains
   - Brandability scores
   - Taglines

### Step 5: Create Admin User

1. Go to Supabase **SQL Editor**
2. Run this query (replace with your email):

```sql
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'test@example.com';
```

3. Sign out and sign back in
4. You should now see **Admin Panel** in the navigation

### Step 6: Test Admin Features

1. Navigate to **Admin Panel**
2. Verify you can see all valuations
3. Try **Re-run** on a valuation
4. Try **Override** with new values

## Production Deployment

### Deploy to Vercel

1. Push your code to GitHub:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

2. Go to [Vercel Dashboard](https://vercel.com/dashboard)
3. Click **New Project**
4. Import your GitHub repository
5. Configure environment variables:
   - Add all variables from `.env.local`
   - Update `NEXT_PUBLIC_APP_URL` to your production domain
6. Click **Deploy**

### Update Supabase Settings

After deployment:

1. Go to Supabase **Authentication** > **URL Configuration**
2. Add production URLs:
   - **Site URL**: `https://your-domain.vercel.app`
   - **Redirect URLs**: Add `https://your-domain.vercel.app/**`

### Post-Deployment Checklist

- [ ] Test signup/signin on production
- [ ] Verify domain valuation works
- [ ] Test domain combiner
- [ ] Check admin panel access
- [ ] Monitor Gemini API usage
- [ ] Set up error tracking (Sentry, LogRocket)
- [ ] Configure custom domain (optional)
- [ ] Enable HTTPS (automatic with Vercel)

## Troubleshooting

### Issue: "Invalid API Key" Error

**Cause**: Gemini API key is incorrect or not set

**Solution**:
1. Verify `GEMINI_API_KEY` in `.env.local`
2. Check for extra spaces or newlines
3. Generate new API key if needed
4. Restart development server

### Issue: "Unauthorized" on API Routes

**Cause**: Supabase authentication not working

**Solution**:
1. Check `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
2. Clear browser cookies
3. Try signing out and back in
4. Check Supabase project status

### Issue: "Insufficient Coins" Despite Having Balance

**Cause**: Database transaction issue or RLS policy

**Solution**:
1. Check user's balance in Supabase:
   ```sql
   SELECT coins_balance FROM users WHERE email = 'your@email.com';
   ```
2. Manually add coins:
   ```sql
   UPDATE users SET coins_balance = 100 WHERE email = 'your@email.com';
   ```
3. Check for failed transactions

### Issue: Domain Valuation Fails

**Cause**: Gemini API error or network issue

**Solution**:
1. Check Gemini API quota in Google Cloud Console
2. Look for error messages in browser console
3. Check server logs in Vercel (for production)
4. Verify domain format is valid
5. Try with a simple domain like "test.com"

### Issue: Admin Panel Not Showing

**Cause**: User role not set to 'admin'

**Solution**:
```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

Then sign out and back in.

### Issue: Database Connection Errors

**Cause**: Supabase credentials incorrect or project paused

**Solution**:
1. Verify Supabase project is active (not paused)
2. Check service role key is correct
3. Ensure RLS policies are applied
4. Try connecting from Supabase dashboard

### Issue: Build Errors in Production

**Cause**: TypeScript errors or missing dependencies

**Solution**:
1. Run `npm run build` locally first
2. Fix any TypeScript errors
3. Ensure all dependencies are in `package.json`
4. Check Node.js version compatibility

## Getting Help

If you encounter issues not covered here:

1. **Check logs**:
   - Browser console (F12)
   - Supabase logs (Dashboard > Logs)
   - Vercel logs (Dashboard > Deployments > [Latest] > View Function Logs)

2. **Review documentation**:
   - [Next.js Docs](https://nextjs.org/docs)
   - [Supabase Docs](https://supabase.com/docs)
   - [Gemini API Docs](https://ai.google.dev/docs)

3. **Community support**:
   - GitHub Issues
   - Supabase Discord
   - Stack Overflow

## Next Steps

After successful setup:

1. **Customize branding**:
   - Update logo and colors in `app/page.tsx`
   - Modify Tailwind config in `tailwind.config.ts`

2. **Configure email templates**:
   - Supabase > Authentication > Email Templates

3. **Set up monitoring**:
   - Add Sentry for error tracking
   - Set up Vercel Analytics
   - Monitor Gemini API usage

4. **Implement payments**:
   - Choose provider (Stripe, PayPal)
   - Create webhook endpoints
   - Test in sandbox mode

5. **Add features**:
   - Bulk domain upload
   - CSV export
   - Advanced filters
   - API access

---

**Congratulations!** 🎉 Your Domain Valuation SaaS is now set up and running.
