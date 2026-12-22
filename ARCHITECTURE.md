# Israeli Driving Theory Prep App Architecture (דרגה B)

## 1. Project Overview
A production-ready, mobile-first Next.js (App Router, TypeScript, Tailwind CSS) web application for practicing the Israeli private car (דרגה B) driving theory exam, backed by Supabase Auth and PostgreSQL.

## 2. Directory Structure
```text
├── .clineignore              # Excludes datasets, .next, node_modules from LLM context
├── .gitattributes            # Line ending normalization (LF)
├── .env.example              # Environment variables template
├── ARCHITECTURE.md           # Living documentation
├── package.json
├── next.config.js
├── tailwind.config.ts
├── supabase/
│   └── migrations/
│       └── 001_init.sql      # Supabase schema & RLS policies
├── scripts/
│   └── sync-questions.ts     # Standalone data.gov.il synchronization script
└── src/
    ├── app/
    │   ├── layout.tsx        # RTL Hebrew root layout with Google Heebo font
    │   ├── page.tsx          # Student Dashboard (Streak, Daily Goal, Weak Points)
    │   ├── login/page.tsx    # Passwordless Auth (Google OAuth + Magic Link)
    │   ├── pending/page.tsx  # Wait screen for pending admin approval
    │   ├── blocked/page.tsx  # Access deactivated screen
    │   ├── practice/
    │   │   ├── topics/page.tsx     # Topic selection practice
    │   │   ├── simulation/page.tsx # Timed exam simulation (30 questions, 40 min)
    │   │   └── mistakes/page.tsx   # Mistake bank drill
    │   ├── admin/
    │   │   └── page.tsx      # Admin Console (Users, Content, Usage Analytics)
    │   └── api/
    │       └── admin/
    │           └── sync/route.ts # Server API endpoint for dataset sync
    ├── components/
    │   ├── Navbar.tsx        # Top & Bottom navigation bar (RTL)
    │   └── PracticeEngine.tsx# Interactive question renderer with shortcuts
    ├── lib/
    │   ├── parser.ts         # Cheerio / Regex parser for data.gov.il HTML
    │   └── supabase/
    │       ├── client.ts     # Browser Supabase client
    │       ├── server.ts     # Server Supabase client
    │       └── middleware.ts # Gatekeeper middleware logic
    ├── types/
    │   └── index.ts          # TypeScript type definitions
    └── data/
        └── questions.json    # Local JSON backup of theory questions
```

## 3. Database Schema (Supabase PostgreSQL)
- **`users`**: User records with `role` ('student' | 'admin'), `status` ('invited' | 'pending' | 'active' | 'deactivated'), streak info, daily goals.
- **`questions`**: Official Category B question bank (`gov_id`, `category`, `question_text`, `options`, `correct_index`, `image_url`, `is_active`).
- **`user_answers`**: Log of all student answer attempts.
- **`mistake_bank`**: Tracks active wrong answers per user until answered correctly.
- **`simulations`**: Exam simulation history and score cards.

## 4. Auth & Gatekeeper Flow
1. User logs in via Google OAuth or Magic Link at `/login`.
2. Supabase Auth trigger or Next.js Middleware checks user record:
   - Matches `INITIAL_ADMIN_EMAIL` -> Bootstrap as `admin`, `active`.
   - Record `status === 'invited'` -> Upgrade to `active`.
   - New uninvited user -> Create as `status === 'pending'`, redirect to `/pending`.
   - Status `deactivated` -> Redirect to `/blocked`.
   - Access to `/admin` requires `role === 'admin'`.

## 5. Environment Variables
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase API Endpoint URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase Public Anon Key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase Service Role Key for admin operations
- `INITIAL_ADMIN_EMAIL`: Email of the initial admin user to auto-bootstrap
