# Security Model — Digital Heroes

## Authentication & Session Handling
- Powered by Supabase Auth with HTTP-only cookie session management (`@supabase/ssr`).
- No tokens are stored in `localStorage`.
- `src/middleware.ts` enforces authentication on `/dashboard/*` and `/admin/*`, and verifies `user_roles.role = 'admin'` before allowing `/admin/*` access.

## Authorization & Anti-Privilege-Escalation
- New users are assigned `customer` role automatically via PostgreSQL trigger `handle_new_user()`.
- Users cannot update `user_roles` via RLS.
- First admin promotion requires `/api/admin/bootstrap` with constant-time (`crypto.timingSafeEqual`) verification against `ADMIN_BOOTSTRAP_SECRET`.

## File & Storage Security
- Private buckets: `customer-artwork`, `proofs`, `production-files`.
- Uploads (`/api/uploads/artwork`) enforce 25 MB limit, extension + MIME check, magic-byte signature validation (`%PDF-`, `\x89PNG`, `<svg`, `%!PS-Adobe`), random filenames, and strict SVG sanitization (removing `<script>`, `on*` handlers, `javascript:` URIs, `foreignObject`).
- Production file downloads (`/api/admin/production-files/[fileId]/download`) verify admin role and issue 60-second signed URLs, logging every download to `audit_logs`.

## Payment & Webhook Integrity
- Stripe Checkout sessions are created server-side; client-supplied prices are ignored.
- `/api/webhooks/stripe` verifies `stripe-signature` and performs idempotency checks before marking orders paid.
