# System Architecture — Digital Heroes

## Overview

Digital Heroes separates public storefront surfaces, customer portal (`/dashboard/*`), and internal production management (`/admin/*`) while sharing a single strongly-typed PostgreSQL backend via Supabase.

```
Browser (Next.js Client)
  ├── Storefront & Dynamic Configurator (/products/[slug])
  ├── Web-to-Print Fabric.js Studio (/designer)
  ├── Customer Portal (/dashboard/*)
  └── Production Console (/admin/*)
          │
          ▼  (Authenticated HTTPS + Cookies)
Next.js Server (App Router + API Routes)
  ├── Middleware (src/middleware.ts) — session refresh & role gate
  ├── Pricing Engine (src/lib/pricing/engine.ts) — decimal.js
  ├── Print-File Engine (src/lib/print/pdf-engine.ts) — pdf-lib + sharp
  ├── CSV Merge Engine (src/lib/print/csv-merge.ts) — papaparse + archiver
  ├── Payment Provider (src/lib/payments/provider.ts) — Stripe + webhooks
  └── Email Service (src/lib/email/resend.ts) — Resend
          │
          ▼
Supabase Platform
  ├── PostgreSQL (28 tables, RLS enabled on all tables)
  ├── Supabase Auth (JWT cookies via @supabase/ssr)
  └── Storage (public-assets, customer-artwork, proofs, production-files)
```

## Key Architectural Boundaries

- **Server-Side Pricing:** Client previews use the same `calculateOrderPricing` module for instant UX, but `/api/checkout` and `/api/orders/[id]/reorder` always recalculate prices from authoritative database records.
- **Proof Approval Gate:** `validateOrderTransition` (`src/lib/orders/pipeline.ts`) and `/api/admin/orders/[id]/generate-production` strictly block production entry and file generation until `payment_status === 'paid'` and the active proof is `approved`.
- **Background Worker Migration Path:** `generateProductionPrintFiles` and `generateVariableDataZip` are isolated behind `production_jobs` and `variable_data_jobs` tables, allowing heavy jobs (>500 rows or large raster composites) to move to an external queue/worker without changing API contracts.
