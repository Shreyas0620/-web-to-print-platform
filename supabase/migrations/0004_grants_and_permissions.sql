-- Digital Heroes Web-to-Print Platform
-- Migration 0004: Explicit PostgreSQL Schema, Table, and Function GRANTs
-- Fixes PostgreSQL 42501 ("permission denied for table ...") when RLS is enabled.
-- RLS policies filter rows AFTER PostgreSQL checks table-level GRANT privileges.

-- 1. Schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 2. Function execution for RLS helper
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO anon, authenticated;

-- 3. Public catalog & safe configuration (readable by unauthenticated visitors & customers)
GRANT SELECT ON
  public.divisions,
  public.products,
  public.product_materials,
  public.product_pricing_rules,
  public.product_templates,
  public.gallery_items,
  public.business_settings
TO anon, authenticated;

-- 4. Public contact form submissions (insert-only for visitors & customers)
GRANT INSERT ON public.contact_submissions TO anon, authenticated;

-- 5. Customer-owned tables (RLS restricts every row to auth.uid() = customer_id / id)
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.designs,
  public.design_versions,
  public.design_assets,
  public.uploaded_files,
  public.variable_data_jobs,
  public.variable_data_rows,
  public.notifications
TO authenticated;

GRANT SELECT, INSERT ON
  public.orders,
  public.order_items,
  public.proof_approvals,
  public.proof_revision_requests
TO authenticated;

GRANT SELECT ON
  public.order_status_history,
  public.payments,
  public.proofs,
  public.invoices
TO authenticated;

-- 6. Admin-only / internal tables (NO grants to anon; authenticated admins only via RLS/service_role)
-- production_jobs, production_files, and audit_logs remain inaccessible to anon & regular customers.
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.divisions,
  public.products,
  public.product_materials,
  public.product_pricing_rules,
  public.product_templates,
  public.gallery_items,
  public.business_settings,
  public.orders,
  public.order_items,
  public.order_status_history,
  public.payments,
  public.proofs,
  public.production_jobs,
  public.production_files,
  public.invoices,
  public.audit_logs,
  public.contact_submissions
TO service_role;
