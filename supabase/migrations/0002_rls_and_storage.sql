-- Digital Heroes Web-to-Print Platform
-- Migration 0002: Auth Trigger, Helper Functions, Row Level Security (RLS), and Storage Policies

-- Helper: check if current authenticated user is an admin
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = check_user_id
      AND ur.role = 'admin'
  );
$$;

-- Trigger: automatically create profile and default 'customer' role on auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable RLS on ALL tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proof_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proof_revision_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variable_data_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variable_data_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- 1. profiles
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin());

-- 2. user_roles (Users can read own role; ONLY service_role / admin can modify; users cannot self-promote)
CREATE POLICY "user_roles_select_own_or_admin" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "user_roles_admin_manage" ON public.user_roles
  FOR ALL USING (public.is_admin());

-- 3. divisions (Public read active; admin manage)
CREATE POLICY "divisions_public_read" ON public.divisions
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "divisions_admin_manage" ON public.divisions
  FOR ALL USING (public.is_admin());

-- 4. products (Public read active non-deleted; admin manage)
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING ((is_active = TRUE AND deleted_at IS NULL) OR public.is_admin());

CREATE POLICY "products_admin_manage" ON public.products
  FOR ALL USING (public.is_admin());

-- 5. product_materials
CREATE POLICY "materials_public_read" ON public.product_materials
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "materials_admin_manage" ON public.product_materials
  FOR ALL USING (public.is_admin());

-- 6. product_pricing_rules
CREATE POLICY "pricing_rules_public_read" ON public.product_pricing_rules
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "pricing_rules_admin_manage" ON public.product_pricing_rules
  FOR ALL USING (public.is_admin());

-- 7. product_templates
CREATE POLICY "templates_public_read" ON public.product_templates
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "templates_admin_manage" ON public.product_templates
  FOR ALL USING (public.is_admin());

-- 8. designs
CREATE POLICY "designs_customer_own" ON public.designs
  FOR ALL USING ((auth.uid() = customer_id AND deleted_at IS NULL) OR public.is_admin())
  WITH CHECK (auth.uid() = customer_id OR public.is_admin());

-- 9. design_versions
CREATE POLICY "design_versions_own_or_admin" ON public.design_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.designs d
      WHERE d.id = design_id AND (d.customer_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "design_versions_insert_own" ON public.design_versions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.designs d
      WHERE d.id = design_id AND (d.customer_id = auth.uid() OR public.is_admin())
    )
  );

-- 10. design_assets
CREATE POLICY "design_assets_own_or_admin" ON public.design_assets
  FOR ALL USING (auth.uid() = customer_id OR public.is_admin())
  WITH CHECK (auth.uid() = customer_id OR public.is_admin());

-- 11. orders
CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT USING ((auth.uid() = customer_id AND deleted_at IS NULL) OR public.is_admin());

CREATE POLICY "orders_insert_own" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = customer_id OR public.is_admin());

CREATE POLICY "orders_admin_update" ON public.orders
  FOR UPDATE USING (public.is_admin());

-- 12. order_items
CREATE POLICY "order_items_select_own_or_admin" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.customer_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "order_items_admin_all" ON public.order_items
  FOR ALL USING (public.is_admin());

-- 13. order_status_history
CREATE POLICY "order_history_select_own_or_admin" ON public.order_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.customer_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "order_history_admin_insert" ON public.order_status_history
  FOR INSERT WITH CHECK (public.is_admin());

-- 14. payments
CREATE POLICY "payments_select_own_or_admin" ON public.payments
  FOR SELECT USING (auth.uid() = customer_id OR public.is_admin());

CREATE POLICY "payments_admin_all" ON public.payments
  FOR ALL USING (public.is_admin());

-- 15. proofs
CREATE POLICY "proofs_select_own_or_admin" ON public.proofs
  FOR SELECT USING (auth.uid() = customer_id OR public.is_admin());

CREATE POLICY "proofs_admin_all" ON public.proofs
  FOR ALL USING (public.is_admin());

-- 16. proof_approvals
CREATE POLICY "proof_approvals_select_own_or_admin" ON public.proof_approvals
  FOR SELECT USING (auth.uid() = customer_id OR public.is_admin());

CREATE POLICY "proof_approvals_insert_own" ON public.proof_approvals
  FOR INSERT WITH CHECK (auth.uid() = customer_id OR public.is_admin());

-- 17. proof_revision_requests
CREATE POLICY "proof_revisions_select_own_or_admin" ON public.proof_revision_requests
  FOR SELECT USING (auth.uid() = customer_id OR public.is_admin());

CREATE POLICY "proof_revisions_insert_own" ON public.proof_revision_requests
  FOR INSERT WITH CHECK (auth.uid() = customer_id OR public.is_admin());

CREATE POLICY "proof_revisions_admin_update" ON public.proof_revision_requests
  FOR UPDATE USING (public.is_admin());

-- 18. uploaded_files
CREATE POLICY "uploaded_files_own_or_admin" ON public.uploaded_files
  FOR ALL USING (auth.uid() = customer_id OR public.is_admin())
  WITH CHECK (auth.uid() = customer_id OR public.is_admin());

-- 19. production_jobs (ADMIN ONLY - customers never access production jobs)
CREATE POLICY "production_jobs_admin_only" ON public.production_jobs
  FOR ALL USING (public.is_admin());

-- 20. production_files (ADMIN ONLY - customers NEVER access production files)
CREATE POLICY "production_files_admin_only" ON public.production_files
  FOR ALL USING (public.is_admin());

-- 21. variable_data_jobs
CREATE POLICY "variable_data_jobs_own_or_admin" ON public.variable_data_jobs
  FOR ALL USING (auth.uid() = customer_id OR public.is_admin())
  WITH CHECK (auth.uid() = customer_id OR public.is_admin());

-- 22. variable_data_rows
CREATE POLICY "variable_data_rows_own_or_admin" ON public.variable_data_rows
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.variable_data_jobs j
      WHERE j.id = job_id AND (j.customer_id = auth.uid() OR public.is_admin())
    )
  );

-- 23. invoices
CREATE POLICY "invoices_select_own_or_admin" ON public.invoices
  FOR SELECT USING (auth.uid() = customer_id OR public.is_admin());

CREATE POLICY "invoices_admin_all" ON public.invoices
  FOR ALL USING (public.is_admin());

-- 24. notifications
CREATE POLICY "notifications_own_or_admin" ON public.notifications
  FOR ALL USING (auth.uid() = user_id OR public.is_admin());

-- 25. business_settings (Public read safe keys like tax/currency; admin manage)
CREATE POLICY "business_settings_public_read" ON public.business_settings
  FOR SELECT USING (
    setting_key IN ('tax_config', 'currency_config', 'volume_discount_tiers')
    OR public.is_admin()
  );

CREATE POLICY "business_settings_admin_manage" ON public.business_settings
  FOR ALL USING (public.is_admin());

-- 26. audit_logs (ADMIN ONLY)
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT USING (public.is_admin());

-- 27. gallery_items
CREATE POLICY "gallery_public_read" ON public.gallery_items
  FOR SELECT USING (is_published = TRUE OR public.is_admin());

CREATE POLICY "gallery_admin_manage" ON public.gallery_items
  FOR ALL USING (public.is_admin());

-- 28. contact_submissions (Anyone can insert; only admin can read)
CREATE POLICY "contact_insert_public" ON public.contact_submissions
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "contact_admin_read" ON public.contact_submissions
  FOR SELECT USING (public.is_admin());

-- STORAGE BUCKETS (private by default)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('public-assets', 'public-assets', TRUE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('customer-artwork', 'customer-artwork', FALSE, 26214400, ARRAY['application/pdf', 'image/svg+xml', 'image/png', 'image/jpeg', 'application/postscript', 'application/illustrator', 'text/csv']),
  ('proofs', 'proofs', FALSE, 26214400, ARRAY['application/pdf', 'image/png', 'image/jpeg']),
  ('production-files', 'production-files', FALSE, 104857600, ARRAY['application/pdf', 'image/png', 'application/zip'])
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
CREATE POLICY "public_assets_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'public-assets');

CREATE POLICY "public_assets_admin_write" ON storage.objects
  FOR ALL USING (bucket_id = 'public-assets' AND public.is_admin());

CREATE POLICY "customer_artwork_own_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'customer-artwork'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
  );

CREATE POLICY "customer_artwork_own_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'customer-artwork'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
  );

CREATE POLICY "proofs_own_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'proofs'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
  );

CREATE POLICY "proofs_admin_write" ON storage.objects
  FOR ALL USING (bucket_id = 'proofs' AND public.is_admin());

CREATE POLICY "production_files_admin_only" ON storage.objects
  FOR ALL USING (bucket_id = 'production-files' AND public.is_admin());
