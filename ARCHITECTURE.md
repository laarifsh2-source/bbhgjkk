# Architecture Documentation

## System Overview

This is a domain valuation SaaS application built with a modern serverless architecture using Next.js, Supabase, and Google Gemini AI.

## Technology Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **React Hooks** - State management

### Backend
- **Next.js API Routes** - Serverless API endpoints
- **Supabase** - PostgreSQL database, auth, and real-time
- **Google Gemini AI** - Large language model for analysis

### Infrastructure
- **Vercel** (recommended) - Hosting and deployment
- **Supabase Cloud** - Managed PostgreSQL and auth
- **Google Cloud** - Gemini API

## Application Flow

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │
       ├─ Authentication (Supabase Auth)
       │
       ├─ UI Rendering (Next.js)
       │
       └─ API Calls
              │
              ▼
       ┌─────────────┐
       │  API Routes │
       └──────┬──────┘
              │
              ├─ Validation & Sanitization
              │
              ├─ Database Operations (Supabase)
              │  │
              │  ├─ User queries
              │  ├─ Valuation records
              │  └─ Transaction logs
              │
              └─ AI Processing (Gemini)
                 │
                 ├─ Feature extraction
                 ├─ Prompt construction
                 ├─ Response validation
                 └─ Result storage
```

## Database Schema

### Entity Relationship Diagram

```
┌─────────────┐
│    users    │
├─────────────┤
│ user_id (PK)│◄────┐
│ email       │     │
│ role        │     │
│ coins_balance│    │
│ preferences │     │
│ created_at  │     │
└─────────────┘     │
                    │
                    │ user_id (FK)
                    │
        ┌───────────┴────────────┐
        │                        │
┌───────▼──────┐      ┌─────────▼─────────┐
│  valuations  │      │ coin_transactions │
├──────────────┤      ├───────────────────┤
│valuation_id  │      │ tx_id (PK)        │
│user_id (FK)  │      │ user_id (FK)      │
│domain        │      │ amount            │
│tld           │      │ type              │
│features      │      │ related_object_id │
│gemini_response│     │ idempotency_key   │
│bin_value     │      │ timestamp         │
│confidence    │      └───────────────────┘
│rationale     │
│tags          │
│status        │
└──────────────┘

┌──────────────────┐      ┌─────────────┐
│combiner_sessions │      │ audit_logs  │
├──────────────────┤      ├─────────────┤
│ session_id (PK)  │      │ log_id (PK) │
│ user_id (FK)     │      │ user_id (FK)│
│ seed_words       │      │ action      │
│ candidates_json  │      │ details     │
│ processed_at     │      │ timestamp   │
└──────────────────┘      └─────────────┘
```

## Security Architecture

### Authentication Flow

```
User → Supabase Auth → JWT Token → API Routes → Database
                                         │
                                         └─> RLS Policies Check
```

### Row-Level Security (RLS)

Each table has RLS policies that ensure:

1. **Users Table**
   - Users can view their own profile
   - Users can update their own preferences
   - Admins can view/update all users

2. **Valuations Table**
   - Users can view/insert/update their own valuations
   - Admins can view/update all valuations

3. **Transactions Table**
   - Users can view their own transactions
   - Only system can insert (via functions)
   - Admins can view all transactions

### Security Layers

```
┌────────────────────────────────────┐
│  Layer 1: Input Validation         │
│  - Sanitize domain input           │
│  - Validate email format           │
│  - Check parameter types           │
└────────────────────────────────────┘
              │
              ▼
┌────────────────────────────────────┐
│  Layer 2: Authentication           │
│  - JWT token verification          │
│  - Session validation              │
│  - Role checking                   │
└────────────────────────────────────┘
              │
              ▼
┌────────────────────────────────────┐
│  Layer 3: Authorization            │
│  - RLS policies                    │
│  - Function-level permissions      │
│  - Admin role verification         │
└────────────────────────────────────┘
              │
              ▼
┌────────────────────────────────────┐
│  Layer 4: Data Protection          │
│  - Prompt injection prevention     │
│  - SQL injection prevention (via   │
│    prepared statements)            │
│  - API key protection              │
└────────────────────────────────────┘
```

## Domain Valuation Process

### Detailed Flow Diagram

```
┌─────────────┐
│ User Input  │
│ "example.com"│
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│ 1. Sanitization     │
│ - Remove XSS        │
│ - Trim whitespace   │
│ - Length limit      │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 2. Normalization    │
│ - Convert to ASCII  │
│ - Punycode (IDN)    │
│ - Lowercase         │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 3. PSL Parsing      │
│ - Extract TLD       │
│ - Get registrable   │
│ - Validate format   │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 4. Feature Extract  │
│ - Length: 7         │
│ - Hyphens: 0        │
│ - Numbers: 0        │
│ - Vowels: 3         │
│ - Dictionary: yes   │
│ - Pronounce: 85     │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 5. Atomic TX Start  │
│ - Lock user row     │
│ - Check balance     │
│ - Deduct coins      │
│ - Create record     │
│ - Log transaction   │
│ - Commit            │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 6. Gemini Call      │
│ - Build prompt      │
│ - Add features JSON │
│ - Request JSON resp │
│ - Set temperature   │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 7. Response Parse   │
│ - Extract JSON      │
│ - Validate schema   │
│ - Check constraints │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 8. Store Results    │
│ - Raw response      │
│ - Parsed values     │
│ - Update status     │
│ - Set timestamp     │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 9. Return to User   │
│ - BIN: $500         │
│ - Range: $300-$750  │
│ - Confidence: 78%   │
│ - Rationale: [...]  │
└─────────────────────┘
```

## Gemini Integration

### Prompt Engineering

```
System Context
├─ Role: Domain valuation expert
├─ Task: Provide conservative valuations
└─ Output: Structured JSON

Input Data
├─ Domain: "example.com"
├─ Features: {
│    length: 7,
│    has_numbers: false,
│    pronounceable_score: 85,
│    ...
│  }
└─ Instructions: Conservative pricing rules

Output Schema
├─ bin_value: number
├─ price_min: number
├─ price_max: number
├─ currency: string
├─ confidence: 0-100
├─ rationale: string[] (2-6 items)
├─ tags: string[]
└─ assumptions: string

Constraints
├─ price_min ≤ bin_value ≤ price_max
├─ confidence ∈ [0, 100]
└─ realistic market values
```

### Fallback Strategy

```
Try Gemini API
    │
    ├─ Success → Use AI result
    │
    └─ Failure
         │
         └─> Heuristic Fallback
              │
              ├─ Base value: $100
              ├─ TLD multiplier
              ├─ Length factor
              ├─ Dictionary bonus
              ├─ Pronounceability
              └─ Penalties (numbers, hyphens)
              │
              └─> Return fallback valuation
```

## Coin Transaction System

### Atomic Transaction Flow

```sql
BEGIN;
  -- 1. Lock user row
  SELECT * FROM users WHERE user_id = $1 FOR UPDATE;
  
  -- 2. Check balance
  IF coins_balance < cost THEN RAISE EXCEPTION 'Insufficient coins';
  
  -- 3. Check idempotency
  IF EXISTS (SELECT 1 FROM coin_transactions WHERE idempotency_key = $2)
    THEN RETURN existing_id;
  
  -- 4. Create valuation record
  INSERT INTO valuations (...) RETURNING valuation_id;
  
  -- 5. Deduct coins
  UPDATE users SET coins_balance = coins_balance - cost;
  
  -- 6. Log transaction
  INSERT INTO coin_transactions (...);
COMMIT;
```

### Idempotency

All coin operations use idempotency keys to prevent:
- Double-charging on network retry
- Race conditions
- Duplicate transactions

Format: `{operation}-{user_id}-{resource}-{timestamp}`

Example: `valuation-abc123-example.com-1699564800000`

## Admin Panel

### Features

1. **Dashboard**
   - Total users
   - Total valuations
   - Failed valuations
   - Success rate

2. **Valuation Management**
   - View all valuations
   - Filter by status
   - Re-run failed valuations
   - Override values with reason

3. **User Management**
   - View all users
   - Check balances
   - Adjust coins (future)
   - Ban/unban (future)

4. **Audit Logging**
   - All admin actions logged
   - User ID tracking
   - Timestamp recording
   - Action details stored

## Error Handling

### Error Flow

```
API Request
    │
    ├─> Validation Error (400)
    │    └─> Return user-friendly message
    │
    ├─> Authentication Error (401)
    │    └─> Redirect to login
    │
    ├─> Authorization Error (403)
    │    └─> Show access denied
    │
    ├─> Insufficient Coins (402)
    │    └─> Show buy coins prompt
    │
    ├─> Server Error (500)
    │    ├─> Log to monitoring
    │    ├─> Use fallback if available
    │    └─> Show generic error
    │
    └─> AI Service Error
         ├─> Retry once
         ├─> Use heuristic fallback
         └─> Mark as completed with note
```

## Performance Optimization

### Current Optimizations

1. **Database**
   - Indexes on frequently queried columns
   - RLS policies optimized
   - Connection pooling (Supabase)

2. **API Routes**
   - Server-side rendering where appropriate
   - Client-side data fetching for dynamic content
   - Parallel requests where possible

3. **Frontend**
   - Code splitting
   - Image optimization
   - CSS minification

### Future Optimizations

1. **Caching**
   ```
   Domain Request
       │
       ├─> Check Redis cache
       │    └─> Hit? Return cached
       │
       └─> Miss? Process & cache
   ```

2. **Queue System**
   ```
   User Request → Queue → Worker Pool → Database
                    │
                    └─> Batch processing
   ```

3. **CDN**
   - Static assets
   - Edge caching
   - Geographic distribution

## Monitoring & Observability

### Metrics to Track

1. **Business Metrics**
   - Valuations per day
   - Coins spent
   - User signups
   - Conversion rate

2. **Technical Metrics**
   - API response time
   - Gemini API latency
   - Database query time
   - Error rate

3. **Cost Metrics**
   - Gemini API costs
   - Database usage
   - Bandwidth
   - Storage

### Logging Strategy

```
Application Logs
├─ Info: Normal operations
├─ Warning: Unexpected but handled
├─ Error: Failures
└─ Debug: Development only

Audit Logs
├─ All admin actions
├─ Coin transactions
├─ Valuation overrides
└─ User role changes

Performance Logs
├─ Slow queries (>1s)
├─ Failed API calls
├─ Rate limit hits
└─ Resource usage
```

## Deployment Architecture

### Production Stack

```
┌──────────────┐
│   Cloudflare │ (CDN, DDoS protection)
└──────┬───────┘
       │
       ▼
┌──────────────┐
│    Vercel    │ (Next.js hosting)
└──────┬───────┘
       │
       ├─────> Supabase (Database & Auth)
       │
       └─────> Google Cloud (Gemini API)
```

### Scaling Strategy

1. **Vertical Scaling**
   - Increase database resources
   - Upgrade Vercel plan

2. **Horizontal Scaling**
   - Add worker processes
   - Implement queue system
   - Database read replicas

3. **Regional Distribution**
   - Multi-region deployment
   - Edge caching
   - Closest region routing

## Data Flow Examples

### Signup Flow

```
1. User submits email/password
2. Supabase Auth creates account
3. Trigger fires: on_auth_user_created
4. Insert into public.users table
5. Set coins_balance = 100
6. Create welcome transaction
7. Return success to user
8. Redirect to dashboard
```

### Valuation Flow

```
1. User enters "example.com"
2. Frontend validates format
3. POST /api/valuations
4. Server validates & normalizes
5. Extract features
6. create_valuation_with_coin_deduction()
   - Atomic transaction
7. Call Gemini API
8. Parse & validate response
9. Update database
10. Return results
11. Frontend displays
```

### Admin Override Flow

```
1. Admin views valuation
2. Clicks "Override"
3. Enters new values + reason
4. POST /api/admin/valuations/[id]/override
5. Verify admin role
6. Update valuation record
7. Set is_overridden = true
8. Log to audit_logs
9. Return updated record
10. Refresh UI
```

---

This architecture is designed to be:
- **Secure** - Multiple security layers
- **Scalable** - Ready for growth
- **Maintainable** - Clear separation of concerns
- **Observable** - Comprehensive logging
- **Cost-effective** - Serverless where possible
