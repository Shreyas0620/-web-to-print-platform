# Deployment Guide — Digital Heroes

## 1. Create a New Supabase Project
1. Create a new project in Supabase (do not reuse personal/existing projects).
2. Open **SQL Editor** and run the migrations in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_storage.sql`
   - `supabase/migrations/0003_seed_data.sql`
   - `supabase/migrations/0004_grants_and_permissions.sql`
3. In **Authentication → URL Configuration**, set **Site URL** to your Vercel deployment URL and add `<APP_URL>/auth/callback` to **Redirect URLs**.

## 2. Configure Stripe (Test Mode) & Resend
1. Obtain Stripe test keys (`pk_test_...`, `sk_test_...`) and configure a webhook pointing to `<APP_URL>/api/webhooks/stripe` listening for `checkout.session.completed`, `checkout.session.expired`, and `payment_intent.payment_failed`.
2. Obtain a Resend API key and verified sender identity.

## 3. Deploy to a New Vercel Account
1. Push this repository to GitHub.
2. Import the repository into a new Vercel account.
3. Configure all environment variables from `.env.example` in Vercel Project Settings.
4. Deploy and verify `/api/health`.

## 4. Bootstrap First Administrator
1. Register a normal account at `/register` and verify email.
2. Call the bootstrap endpoint once from a secure terminal:
```bash
curl -X POST https://<your-app-url>/api/admin/bootstrap \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@yourdomain.com","secret":"<ADMIN_BOOTSTRAP_SECRET>"}'
```
3. Sign in and navigate to `/admin`.
