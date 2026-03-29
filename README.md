# ReliefOS — AI-Powered Nonprofit Distribution Intelligence

## Quick Start (5 minutes)

```bash
# 1. Install dependencies
npm install

# 2. Copy env file and fill in your Supabase credentials
cp .env.example .env.local

# 3. Run dev server
npm run dev
# → http://localhost:3000
```

## Supabase Setup

1. Create project at https://app.supabase.com
2. Go to **SQL Editor** → run `schema.sql`
3. Go to **SQL Editor** → run `seed.sql` (optional demo data)
4. Copy **Project URL** and **API keys** from Settings → API into `.env.local`

## Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
ANTHROPIC_API_KEY=sk-ant-...     # optional — only for Impact Narrative feature
NEXT_PUBLIC_ORG_NAME="Your Org"
```

## Deploy to Vercel

```bash
npx vercel --prod
```
Add all env vars in Vercel → Project → Settings → Environment Variables.

## Folder Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout with fonts
│   ├── page.tsx                # Redirects to /dashboard
│   ├── globals.css             # All CSS (design tokens, components)
│   ├── dashboard/page.tsx      # Main dashboard
│   ├── donations/new/page.tsx  # Add donation form
│   ├── demand/new/page.tsx     # Add demand request form
│   ├── allocations/page.tsx    # Run matching engine + results
│   ├── analytics/page.tsx      # Impact analytics + charts
│   └── api/
│       ├── donations/route.ts          GET + POST
│       ├── demand/route.ts             GET + POST
│       ├── demand/recipients/route.ts  GET (for form dropdown)
│       ├── allocations/run/route.ts    POST (engine) + GET
│       ├── analytics/route.ts          GET
│       └── impact-narrative/route.ts   POST (Anthropic)
├── components/
│   ├── layout/Sidebar.tsx
│   └── ui/
│       ├── UrgencyPips.tsx
│       └── ScoreBreakdown.tsx
├── lib/
│   ├── supabase.ts         # Client factory functions
│   ├── matching-engine.ts  # Core allocation algorithm
│   ├── constants.ts        # Categories, urgency labels
│   └── utils.ts            # cn(), formatDaysLeft(), etc.
└── types/index.ts          # All TypeScript interfaces

schema.sql    # Run first in Supabase SQL Editor
seed.sql      # Run second for demo data
```

## Matching Algorithm

Priority-Weighted Greedy Bipartite Matching.

| Factor | Weight | Logic |
|---|---|---|
| Urgency | 35% | `(urgency - 1) / 4` — linear 1→0, 5→1 |
| Perishability | 30% | Exponential decay `exp(-daysLeft/30)` — same-day=1.0 |
| Vulnerability | 20% | `(score-1)/9 + sizeBonus` — household risk index |
| Demand Gap | 10% | `1 - fulfilled/needed` — prioritizes least-served |
| Distance | 5% | `1 - km/50` — haversine inverse linear |

All pairs scored → sorted descending → greedy quantity assignment.

## Tech Stack

- **Frontend**: Next.js 14 App Router, TypeScript, Recharts
- **Backend**: Next.js API Routes (serverless)
- **Database**: Supabase (PostgreSQL + Row Level Security)
- **Algorithm**: Custom TypeScript, no ML dependencies
- **AI**: Anthropic Claude (Impact Narrative feature only)
- **Deploy**: Vercel
