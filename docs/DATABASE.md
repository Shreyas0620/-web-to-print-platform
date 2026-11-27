# Database Schema & ERD — Digital Heroes

Migrations are located in `supabase/migrations/`:
- `0001_initial_schema.sql`: 28 normalized tables with UUID PKs, foreign keys, indexes, `NUMERIC(12,2)` monetary columns, and `updated_at` triggers.
- `0002_rls_and_storage.sql`: `is_admin()` helper, `handle_new_user()` auth trigger, RLS policies on every table, and 4 storage buckets.
- `0003_seed_data.sql`: Business settings, 6 divisions, 12 products, materials, templates, and gallery items.
- `0004_grants_and_permissions.sql`: Explicit PostgreSQL `GRANT` privileges for `anon`, `authenticated`, and `service_role` so RLS policies evaluate without `42501 permission denied` errors.

## Entity Relationship Diagram

```mermaid
erDiagram
  profiles ||--o{ user_roles : has
  profiles ||--o{ designs : owns
  profiles ||--o{ orders : places
  divisions ||--o{ products : contains
  products ||--o{ product_materials : has
  products ||--o{ product_templates : has
  orders ||--|{ order_items : contains
  orders ||--o{ order_status_history : logs
  orders ||--o{ payments : tracks
  orders ||--o{ proofs : versions
  proofs ||--o{ proof_approvals : records
  proofs ||--o{ proof_revision_requests : receives
  orders ||--o| production_jobs : schedules
  production_jobs ||--o{ production_files : outputs
  orders ||--o| invoices : generates
  variable_data_jobs ||--|{ variable_data_rows : parses
```

## Row Level Security Summary

- **Customers** can only read/write their own `profiles`, `designs`, `uploaded_files`, `variable_data_jobs`, and `orders`.
- **Customers** can never read `production_jobs`, `production_files`, `audit_logs`, or other customers' data.
- **Public visitors** can read only active `divisions`, `products`, `product_materials`, `product_templates`, published `gallery_items`, and safe `business_settings` keys.
- **Administrators** (verified via `public.is_admin()`) manage catalogue, pipeline transitions, proofs, production files, and analytics.
