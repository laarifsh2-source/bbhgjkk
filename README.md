# Domain Valuation SaaS

A secure, scalable web SaaS platform where authenticated users can spend coins to evaluate domain names or generate candidate domain combinations using AI-powered analysis.

## Features

### Core Functionality

- 🔐 **Authentication & User Management** - Secure signup/signin with Supabase Auth, role-based access (user/admin)
- 💰 **Coin-Based System** - Users receive 100 free coins on signup, purchase more coins to continue
- 📊 **Domain Valuation** - AI-powered domain evaluation with BIN prices, confidence scores, and detailed rationale
- 🎨 **Domain Combiner** - Generate brandable domain combinations from seed words with AI scoring
- 👨‍💼 **Admin Panel** - Comprehensive admin dashboard for auditing, re-running valuations, and overriding results
- 📈 **Transaction History** - Complete audit trail of all coin transactions
- ⚡ **Real-time Updates** - Built with Supabase Realtime capabilities (optional)

### Security Features

- Row-Level Security (RLS) policies on all database tables
- Input sanitization to prevent prompt injection attacks
- Server-side only API key usage (never exposed to client)
- Atomic coin deduction with idempotency keys
- Rate limiting and cost control ready
- GDPR-compliant data handling

### Technical Highlights

- **Next.js 14** with App Router
- **TypeScript** for type safety
- **Supabase** for database, auth, and real-time
- **Google Gemini AI** for domain analysis
- **Tailwind CSS** for modern, responsive UI
- **Public Suffix List (PSL)** for proper domain parsing
- **Punycode** support for international domains
- **Deterministic feature extraction** with fallback heuristics

## Architecture

### Database Schema

The application uses PostgreSQL via Supabase with the following main tables:

- **users** - User profiles with coins balance and roles
- **valuations** - Domain evaluation records with AI responses
- **combiner_sessions** - Domain generator session results
- **coin_transactions** - Immutable audit log of all transactions
- **audit_logs** - Admin action tracking

All tables have Row-Level Security (RLS) enabled with appropriate policies.

### API Routes

- `POST /api/valuations` - Create new domain valuation
- `GET /api/valuations` - List user's valuations
- `GET /api/valuations/[id]` - Get specific valuation
- `PATCH /api/valuations/[id]` - Update favorite status
- `POST /api/combiner` - Generate domain combinations
- `GET /api/combiner` - List combiner sessions
- `GET /api/coins/transactions` - List coin transactions
- `GET /api/user/profile` - Get user profile
- `GET /api/admin/valuations` - Admin: List all valuations
- `POST /api/admin/valuations/[id]/override` - Admin: Override valuation
- `POST /api/admin/valuations/[id]/rerun` - Admin: Re-run valuation
- `GET /api/admin/users` - Admin: List all users

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Supabase account and project
- Google Gemini API key

### 1. Clone and Install

```bash
git clone <repository-url>
cd domain-valuation-saas
npm install
```

### 2. Environment Configuration

Create a `.env.local` file in the root directory:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Gemini API Configuration
GEMINI_API_KEY=your_gemini_api_key

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
VALUATION_COST_COINS=10
COMBINER_COST_COINS=5
```

### 3. Database Setup

#### Option A: Using Supabase CLI (Recommended)

```bash
# Install Supabase CLI
npm install -g supabase

# Link to your project
supabase link --project-ref your-project-ref

# Push migrations
supabase db push
```

#### Option B: Manual Setup

1. Go to your Supabase project dashboard
2. Navigate to the SQL Editor
3. Run the migration files in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_functions.sql`

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Create Admin User

After signing up your first user, you'll need to manually promote them to admin:

```sql
-- In Supabase SQL Editor
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'your-email@example.com';
```

## Usage Guide

### For Users

1. **Sign Up** - Create an account (receive 100 free coins)
2. **Evaluate Domain** - Enter a domain name to get AI valuation
3. **Generate Domains** - Use Domain Combiner with 2-4 seed words
4. **View History** - Check your past valuations and transactions
5. **Buy Coins** - Purchase more coins when needed

### For Admins

1. Access **Admin Panel** from the navigation menu
2. **View All Valuations** - See all user valuations with details
3. **Re-run Valuations** - Retry failed valuations or refresh results
4. **Override Values** - Manually adjust valuation results with reason
5. **Monitor Users** - Track user activity and coin balances
6. **Audit Logs** - Review all admin actions

## Domain Valuation Flow

1. **User Input** - Domain name entered by user
2. **Validation** - Sanitized, normalized (punycode), parsed with PSL
3. **Feature Extraction** - Deterministic features calculated:
   - Length, hyphens, numbers
   - Vowel/consonant ratio
   - Dictionary word matching
   - Pronounceability score
   - Character type analysis
4. **Coin Deduction** - Atomic transaction with idempotency
5. **AI Analysis** - Gemini API call with structured prompt
6. **Response Validation** - Schema validation (price_min ≤ BIN ≤ price_max)
7. **Storage** - Raw and parsed results stored
8. **User Notification** - Results displayed with detailed breakdown

## Gemini Prompt Strategy

The application uses carefully constructed prompts to ensure:

- **Conservative valuations** - Realistic market prices
- **Structured output** - JSON schema validation
- **Detailed rationale** - 2-6 bullet point explanations
- **Confidence scoring** - 0-100% accuracy estimate
- **Assumption tracking** - Missing data documentation
- **Fallback handling** - Heuristic-based backup valuations

## Security Considerations

### Implemented

- ✅ Server-side API key management
- ✅ Row-Level Security (RLS) policies
- ✅ Input sanitization and validation
- ✅ Prompt injection prevention
- ✅ Atomic transactions with idempotency
- ✅ Audit logging for admin actions
- ✅ HTTPS-only in production (recommended)

### To Implement in Production

- ⚠️ Rate limiting per user/IP
- ⚠️ DDoS protection (Cloudflare, etc.)
- ⚠️ Advanced monitoring and alerting
- ⚠️ Automated backup and recovery
- ⚠️ GDPR compliance features (data export/delete)
- ⚠️ Payment gateway integration
- ⚠️ Email verification flow
- ⚠️ 2FA for admin accounts

## Payment Integration (Design Only)

The coins purchase page is implemented but payment processing is not connected. To complete:

1. Choose payment provider (Stripe, PayPal, etc.)
2. Create webhook endpoint for payment confirmation
3. Call `add_coins()` database function on successful payment
4. Implement refund handling
5. Add payment receipt generation

## Scaling Considerations

### Current Architecture

- Synchronous processing (works for small-scale)
- Direct Gemini API calls from API routes
- Single-region deployment

### For High Scale

1. **Queue System** - Bull, BullMQ, or Supabase pg_cron
2. **Worker Processes** - Separate workers for AI processing
3. **Caching** - Redis for repeated domain lookups
4. **CDN** - Static asset delivery
5. **Database** - Connection pooling, read replicas
6. **Rate Limiting** - Redis-based distributed rate limiting
7. **Monitoring** - Sentry, DataDog, or similar

## Testing

### Manual Testing Checklist

- [ ] Sign up new user
- [ ] Evaluate valid domain (.com, .net, etc.)
- [ ] Evaluate international domain (IDN)
- [ ] Test insufficient coins error
- [ ] Generate domain combinations
- [ ] View transaction history
- [ ] Admin: View all valuations
- [ ] Admin: Re-run failed valuation
- [ ] Admin: Override valuation values

### Automated Testing (To Implement)

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# API integration tests
npm run test:api
```

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables
4. Deploy

### Docker

```bash
# Build
docker build -t domain-valuation .

# Run
docker run -p 3000:3000 --env-file .env domain-valuation
```

## Troubleshooting

### Common Issues

**"Insufficient coins" error**
- Check user's coins_balance in database
- Verify VALUATION_COST_COINS environment variable

**"Invalid domain" error**
- Check Public Suffix List (PSL) parsing
- Verify punycode conversion for IDNs

**Gemini API errors**
- Verify GEMINI_API_KEY is correct
- Check API quota and rate limits
- Review prompt length (max tokens)

**Database connection errors**
- Verify Supabase credentials
- Check RLS policies
- Ensure migrations are applied

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

For issues, questions, or feature requests:
- Open a GitHub issue
- Email: support@domainval.example

## Roadmap

### Phase 1 (Current)
- ✅ Core valuation functionality
- ✅ Domain combiner
- ✅ Admin panel
- ✅ Transaction history

### Phase 2 (Next)
- [ ] Payment gateway integration
- [ ] Email notifications
- [ ] Advanced analytics
- [ ] Bulk domain upload
- [ ] API access for developers

### Phase 3 (Future)
- [ ] Mobile app
- [ ] Domain marketplace integration
- [ ] Historical price tracking
- [ ] ML model training on collected data
- [ ] Multi-language support

---

Built with ❤️ using Next.js, Supabase, and Google Gemini AI
