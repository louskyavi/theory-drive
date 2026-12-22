# Drive — Israeli Category B Driving Theory App

- **Stack:** Next.js App Router, TypeScript, Tailwind CSS, Supabase (Google OAuth, passwordless).
- **UI Language:** Hebrew (RTL, `dir="rtl"`).
- **Assets:** Official Ministry of Transport road sign PNGs are already extracted in `public/signs/`. Do not delete or re-extract them.
- **Database Rules (Supabase):**
  - `public.users` uses a `SECURITY DEFINER` helper `public.is_admin()` to prevent RLS infinite recursion.
  - Pre-invited users are stored in `public.users` with a default `gen_random_uuid()` ID (no FK to `auth.users(id)`) and linked by email via the `on_auth_user_created` trigger on first login.
  - Default role for new users is `student`.
- **Workflow:** Always run `npm run build` after changes to verify zero TypeScript or routing errors.