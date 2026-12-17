# Deploying FatFit (Supabase + Vercel)

Production = one Supabase project + one Vercel project connected to `main`.
Every push to `main` deploys; CI (lint, types, unit, SQL, integration isolation, Playwright) must be green first.

## 1. Supabase
1. Create a project (region close to your users, e.g. `us-east-1`).
2. **Exposed schemas**: Project Settings → API → add `app` (all business operations are RPCs in that schema). From SQL this is
   `alter role authenticator set pgrst.db_schemas = 'public, graphql_public, app'; notify pgrst, 'reload config';`
3. **Migrations**: apply every file in `supabase/migrations/` in order.
   - With the CLI: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
   - Each migration must be applied exactly once; `supabase_migrations.schema_migrations` records them. Never edit an applied migration; add a new one.
4. **Auth → URL configuration**
   - Site URL: `https://<prod-domain>`
   - Redirect URLs: `https://<prod-domain>/auth/callback`, `https://*-<team>.vercel.app/auth/callback` (previews), `http://localhost:3000/auth/callback`.
   - **Public sign-up is off** (Authentication → Sign In / Providers → "Allow new users to sign up" disabled). The app has no sign-up page.
5. **Adding a user** (owner only): Authentication → Users → *Add user* → *Create new user*, with email + password and **Auto Confirm User** checked (no email is sent). The person signs in at `/login`; on first sign-in they create their business (onboarding). Equivalent SQL-free alternative: the Auth admin API with the service-role key, from your own machine only.
6. **Storage**: migration 0008 creates the private buckets `product-images`, `receipts` and `invoices` with size/MIME limits and tenant-folder policies. Nothing is public.
7. **Backups**: enable daily backups (Pro plan) or schedule `pg_dump` before any risky migration.

## 2. Vercel
1. Import the GitHub repo; Framework Preset **Next.js** (an "Other" preset serves 404s).
2. Environment variables (Production, Preview, Development):
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://<ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = the project's anon/publishable key
   - Nothing else. The **service-role key must never be added** — the app doesn't use it and RLS is the security boundary.
3. The build fails fast if either variable is missing (`lib/env.ts`).
4. Production domain: add it in Vercel → Domains, then update the Supabase Site URL/redirects.

## 3. After each deploy
- Smoke test on the phone: sign in, open Inicio, Pedidos, Inventario.
- If the push included a migration, apply it **before** or together with the deploy (new code may read new views/RPCs).

## 4. Release checklist
- [ ] CI green on the commit
- [ ] New migrations applied to production, in order
- [ ] `docs/ROADMAP.md` updated
- [ ] Phone smoke test

## Security notes
- Tenancy: every row carries `business_id`; RLS + composite foreign keys + a trigger that forbids changing `business_id`. `tests/integration/isolation.test.ts` proves it against a real stack (reads every tenant table/view as another user, writes, RPCs, Storage).
- Critical operations (receiving purchases, production, cancellations, voids) are `SECURITY DEFINER` RPCs with `search_path = ''` and an explicit membership check.
- History is append-only: inventory and finished-goods movements, supplier prices, payments and expenses are voided/reversed, never deleted. Receipts and invoice files cannot be deleted by clients.
- HTTP security headers are set in `next.config.ts` (frame denial, nosniff, referrer policy, permissions policy, HSTS).
