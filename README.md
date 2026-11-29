# VillagePulse — Rural Development Intelligence & Community Reporting Platform

Production-ready, cloud-primary React + TypeScript + Vite application powered exclusively by **Supabase** (PostgreSQL + Auth + Storage + Realtime).

---

## Architecture Highlights
- **Cloud-Primary Storage**: Zero `localStorage`, `sessionStorage`, or hardcoded mock data. Every survey, complaint, timeline event, and photo syncs live across devices via Supabase.
- **6-Sector RDI Engine** (`src/lib/rdi.ts`):
  - **Water**: `(Reliable HH ÷ Surveyed HH) × 100`
  - **Roads**: `(All-weather lanes ÷ Total lanes) × 100`
  - **Healthcare**: `(Covered HH ÷ Surveyed HH) × 100`
  - **Sanitation**: `(Covered HH ÷ Surveyed HH) × 100`
  - **Education**: `(Regular attendees ÷ Enrolled children) × 100`
  - **Infrastructure**: `(Served HH ÷ Surveyed HH) × 100`
  - Equal-weight RDI by default (`Sum of recorded scores ÷ recorded count`), with custom weights toggle and strict incomplete-survey flagging (blank fields are never treated as `0`).
- **2-Step Supabase Authentication**: Email → Password, Magic Link / OTP, Forgot Password, Role-aware registration, and a dedicated Signed-Out confirmation page (`/logout`).
- **Direct Cloud Media**: Citizen photo uploads go directly to the `issue-photos` Supabase Storage bucket.

---

## 1. Supabase Setup
1. Open your Supabase project (`https://cexlcadjsfpfkvoljezj.supabase.co`).
2. Go to **SQL Editor** and run `supabase-schema.sql` to create `profiles`, `surveys`, `issues`, `issue_timeline`, RLS policies, and triggers.
3. Go to **Storage → New Bucket**, create a public bucket named `issue-photos`, and add insert/select policies for `issue-photos`.
4. Go to **Database → Replication** and enable Realtime on `surveys`, `issues`, and `issue_timeline`:
   ```sql
   ALTER PUBLICATION supabase_realtime ADD TABLE public.surveys;
   ALTER PUBLICATION supabase_realtime ADD TABLE public.issues;
   ALTER PUBLICATION supabase_realtime ADD TABLE public.issue_timeline;
   ```

---

## 2. Local Development
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`.
3. Install & run:
   ```bash
   npm install
   npm run dev
   ```

---

## 3. Deploy to Vercel or Netlify
- **Vercel**: Import repository → Framework Preset `Vite` → Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Environment Variables → Deploy. (`vercel.json` handles SPA routing).
- **Netlify**: Import repository → Build command `npm run build`, Publish directory `dist` → Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` → Deploy. (`netlify.toml` handles SPA routing).
