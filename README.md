# Driving School Market Research Survey

Learners Licence Portal market research for South African driving schools.
Full survey (~3 min), WhatsApp-friendly short survey (~1 min), results dashboard, CSV export.

## Stack
Next.js 16.3.4, React 19.2.8, TypeScript 5, Tailwind CSS v4, Prisma 6.19.3, pg 8.23.0, Supabase JS 2.115.0, @prisma/adapter-pg 7.10.0

## Setup
1. `npm install`
2. Copy `.env.example` to `.env` AND `.env.local` and fill in your Supabase DATABASE_URL (pooled, port 6543, ?pgbouncer=true), DIRECT_URL (port 5432), NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. Prisma CLI reads `.env`, Next.js reads `.env.local` - keep both the same.
3. `npx prisma db push`
4. `npm run dev` then open http://localhost:3000

## Deploy to Vercel
Add the same env vars in Vercel, build command is already `prisma generate && next build`.

## Structure
- `app/page.tsx` - entry
- `components/SurveyApp.tsx` - full survey + WhatsApp short survey + dashboard UI
- `app/api/survey/route.ts` - records API (list/create)
- `prisma/schema.prisma` - SurveyResponse model (Json data)
- `lib/prisma.ts`, `lib/supabaseClient.ts`
- `original-artifact/` - original preview source (App.tsx, index.css) exactly as generated
