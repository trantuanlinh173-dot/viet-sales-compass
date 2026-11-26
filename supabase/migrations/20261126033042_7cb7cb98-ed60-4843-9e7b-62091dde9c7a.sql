-- ============================================================================
-- PHASE 2A: SALESTRACK DYNAMIC DATABASE SCHEMA (19 TABLES)
-- ============================================================================

-- 1. ENUMS
CREATE TYPE public.app_role AS ENUM ('admin', 'manager', 'employee');
CREATE TYPE public.metric_category AS ENUM ('sales_result', 'activity');
CREATE TYPE public.metric_value_type AS ENUM ('currency_vnd', 'integer', 'decimal');
CREATE TYPE public.metric_input_mode AS ENUM ('daily_increment', 'closing_balance', 'period_to_date');
CREATE TYPE public.metric_aggregation AS ENUM ('sum', 'balance_delta', 'latest_in_period', 'average');
CREATE TYPE public.submission_status AS ENUM ('draft', 'submitted', 'returned');
CREATE TYPE public.target_period_type AS ENUM ('daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'campaign');
CREATE TYPE public.kpi_template_status AS ENUM ('draft', 'active', 'archived');
CREATE TYPE public.period_status AS ENUM ('open', 'locked');

-- 2. UTILITY FUNCTIONS
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_hard_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'Hard deletion is not permitted on %. Deactivate or archive the record instead.', TG_TABLE_NAME;
END;
$$;

-- ============================================================================
-- GROUP A: ORGANIZATION & AUTHORIZATION (3 TABLES)
-- ============================================================================

-- 1. departments
CREATE TABLE public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.departments FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

-- 2. profiles
CREATE TABLE public.profiles (
  id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  employee_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  initials TEXT NOT NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE RESTRICT,
  job_title TEXT NOT NULL DEFAULT 'Chuyên viên QHKH',
  avatar_color INT NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  deactivated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.profiles FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. user_roles
CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
REVOKE ALL ON public.user_roles FROM anon, PUBLIC;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer helper functions (enforce active account)
CREATE OR REPLACE FUNCTION public.is_active_user(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = _user_id
      AND is_active = true
  )
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = _user_id
      AND ur.role = _role
      AND p.is_active = true
  )
$$;

REVOKE EXECUTE ON FUNCTION public.is_active_user(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_user(UUID) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;

-- Policies for Group A
CREATE POLICY "Active users can view departments"
  ON public.departments FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage departments"
  ON public.departments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Active users can view profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage profiles"
  ON public.profiles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Active users can view own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()) AND (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager')));

-- ============================================================================
-- GROUP B: DYNAMIC METRICS, PRODUCTS & DAILY REPORTING (6 TABLES)
-- ============================================================================

-- 4. metrics
CREATE TABLE public.metrics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_key TEXT NOT NULL,
  version INT NOT NULL DEFAULT 1,
  business_code TEXT NOT NULL,
  name TEXT NOT NULL,
  category public.metric_category NOT NULL,
  unit TEXT NOT NULL,
  value_type public.metric_value_type NOT NULL,
  input_mode public.metric_input_mode NOT NULL DEFAULT 'daily_increment',
  aggregation_method public.metric_aggregation NOT NULL DEFAULT 'sum',
  allow_negative BOOLEAN NOT NULL DEFAULT false,
  integer_only BOOLEAN NOT NULL DEFAULT false,
  is_required BOOLEAN NOT NULL DEFAULT true,
  scope_type TEXT NOT NULL DEFAULT 'all' CHECK (scope_type IN ('all', 'department', 'employee')),
  scope_value TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  effective_from DATE NOT NULL DEFAULT DATE '2026-01-01',
  effective_to DATE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (metric_key, version),
  CHECK (effective_to IS NULL OR effective_to >= effective_from)
);
REVOKE ALL ON public.metrics FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.metrics TO authenticated;
GRANT ALL ON public.metrics TO service_role;
ALTER TABLE public.metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active users can view metrics"
  ON public.metrics FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage metrics"
  ON public.metrics FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. opening_balances
CREATE TABLE public.opening_balances (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  metric_id UUID NOT NULL REFERENCES public.metrics(id) ON DELETE RESTRICT,
  period_start DATE NOT NULL,
  opening_value NUMERIC(18,2) NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, metric_id, period_start)
);
REVOKE ALL ON public.opening_balances FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.opening_balances TO authenticated;
GRANT ALL ON public.opening_balances TO service_role;
ALTER TABLE public.opening_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view relevant opening balances"
  ON public.opening_balances FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'manager') OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Admins and managers can manage opening balances"
  ON public.opening_balances FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'));

-- 6. daily_submissions
CREATE TABLE public.daily_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  report_date DATE NOT NULL,
  status public.submission_status NOT NULL DEFAULT 'draft',
  submitted_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reviewed_at TIMESTAMPTZ,
  correction_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, report_date)
);
REVOKE ALL ON public.daily_submissions FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.daily_submissions TO authenticated;
GRANT ALL ON public.daily_submissions TO service_role;
ALTER TABLE public.daily_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view relevant daily submissions"
  ON public.daily_submissions FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'manager') OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Employees can insert own daily submissions"
  ON public.daily_submissions FOR INSERT TO authenticated
  WITH CHECK (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Employees managers admins can update daily submissions"
  ON public.daily_submissions FOR UPDATE TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'manager') OR public.has_role(auth.uid(), 'admin')))
  WITH CHECK (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'manager') OR public.has_role(auth.uid(), 'admin')));

-- 7. daily_sales
CREATE TABLE public.daily_sales (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  metric_id UUID NOT NULL REFERENCES public.metrics(id) ON DELETE RESTRICT,
  report_date DATE NOT NULL,
  value NUMERIC(18,2) NOT NULL,
  correction_reason TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, report_date, metric_id)
);
REVOKE ALL ON public.daily_sales FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.daily_sales TO authenticated;
GRANT ALL ON public.daily_sales TO service_role;
ALTER TABLE public.daily_sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view relevant daily sales"
  ON public.daily_sales FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'manager') OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Employees and admins can insert daily sales"
  ON public.daily_sales FOR INSERT TO authenticated
  WITH CHECK (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Employees and admins can update daily sales"
  ON public.daily_sales FOR UPDATE TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')))
  WITH CHECK (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')));

-- 8. daily_activities
CREATE TABLE public.daily_activities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  metric_id UUID NOT NULL REFERENCES public.metrics(id) ON DELETE RESTRICT,
  report_date DATE NOT NULL,
  value NUMERIC(18,2) NOT NULL,
  correction_reason TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, report_date, metric_id)
);
REVOKE ALL ON public.daily_activities FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.daily_activities TO authenticated;
GRANT ALL ON public.daily_activities TO service_role;
ALTER TABLE public.daily_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view relevant daily activities"
  ON public.daily_activities FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'manager') OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Employees and admins can insert daily activities"
  ON public.daily_activities FOR INSERT TO authenticated
  WITH CHECK (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Employees and admins can update daily activities"
  ON public.daily_activities FOR UPDATE TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')))
  WITH CHECK (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')));

-- 9. products
CREATE TABLE public.products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.products FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active users can view products"
  ON public.products FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- GROUP C: FLEXIBLE KPI TEMPLATES & MULTI-PERIOD TARGETS (5 TABLES)
-- ============================================================================

-- 10. kpi_templates
CREATE TABLE public.kpi_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  status public.kpi_template_status NOT NULL DEFAULT 'draft',
  effective_from DATE NOT NULL DEFAULT DATE '2026-01-01',
  effective_to DATE,
  zero_target_policy TEXT NOT NULL DEFAULT 'exclude_and_reweight' CHECK (zero_target_policy IN ('exclude_and_reweight', 'zero_score')),
  negative_actual_policy TEXT NOT NULL DEFAULT 'floor_zero' CHECK (negative_actual_policy IN ('floor_zero', 'allow_negative')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (effective_to IS NULL OR effective_to >= effective_from)
);
REVOKE ALL ON public.kpi_templates FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.kpi_templates TO authenticated;
GRANT ALL ON public.kpi_templates TO service_role;
ALTER TABLE public.kpi_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active users can view kpi templates"
  ON public.kpi_templates FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage kpi templates"
  ON public.kpi_templates FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 11. kpi_template_items
CREATE TABLE public.kpi_template_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID NOT NULL REFERENCES public.kpi_templates(id) ON DELETE RESTRICT,
  metric_id UUID NOT NULL REFERENCES public.metrics(id) ON DELETE RESTRICT,
  weight_percent NUMERIC(5,2) NOT NULL CHECK (weight_percent > 0 AND weight_percent <= 100),
  achievement_cap_percent NUMERIC(6,2) CHECK (achievement_cap_percent IS NULL OR achievement_cap_percent > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (template_id, metric_id)
);
REVOKE ALL ON public.kpi_template_items FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kpi_template_items TO authenticated;
GRANT ALL ON public.kpi_template_items TO service_role;
ALTER TABLE public.kpi_template_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active users can view kpi template items"
  ON public.kpi_template_items FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage kpi template items"
  ON public.kpi_template_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 12. kpi_template_assignments
CREATE TABLE public.kpi_template_assignments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID NOT NULL REFERENCES public.kpi_templates(id) ON DELETE RESTRICT,
  assignment_scope TEXT NOT NULL CHECK (assignment_scope IN ('all', 'department', 'job_title', 'employee')),
  department_id UUID REFERENCES public.departments(id) ON DELETE RESTRICT,
  job_title TEXT,
  employee_id UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  priority INT NOT NULL DEFAULT 100,
  effective_from DATE NOT NULL DEFAULT DATE '2026-01-01',
  effective_to DATE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (effective_to IS NULL OR effective_to >= effective_from)
);
REVOKE ALL ON public.kpi_template_assignments FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.kpi_template_assignments TO authenticated;
GRANT ALL ON public.kpi_template_assignments TO service_role;
ALTER TABLE public.kpi_template_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active users can view kpi template assignments"
  ON public.kpi_template_assignments FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage kpi template assignments"
  ON public.kpi_template_assignments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 13. kpi_weight_overrides
CREATE TABLE public.kpi_weight_overrides (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  period_month DATE NOT NULL,
  metric_id UUID NOT NULL REFERENCES public.metrics(id) ON DELETE RESTRICT,
  weight_percent NUMERIC(5,2) NOT NULL CHECK (weight_percent >= 0 AND weight_percent <= 100),
  achievement_cap_percent NUMERIC(6,2) CHECK (achievement_cap_percent IS NULL OR achievement_cap_percent > 0),
  reason TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, period_month, metric_id)
);
REVOKE ALL ON public.kpi_weight_overrides FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kpi_weight_overrides TO authenticated;
GRANT ALL ON public.kpi_weight_overrides TO service_role;
ALTER TABLE public.kpi_weight_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view relevant kpi weight overrides"
  ON public.kpi_weight_overrides FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'manager') OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Admins can manage kpi weight overrides"
  ON public.kpi_weight_overrides FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 14. targets
CREATE TABLE public.targets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  metric_id UUID NOT NULL REFERENCES public.metrics(id) ON DELETE RESTRICT,
  period_type public.target_period_type NOT NULL DEFAULT 'monthly',
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  campaign_name TEXT,
  target_value NUMERIC(18,2) NOT NULL CHECK (target_value >= 0),
  created_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (period_end >= period_start)
);
REVOKE ALL ON public.targets FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.targets TO authenticated;
GRANT ALL ON public.targets TO service_role;
ALTER TABLE public.targets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view relevant targets"
  ON public.targets FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'manager') OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Admins and managers can manage targets"
  ON public.targets FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'manager'));

-- ============================================================================
-- GROUP D: PIPELINE (2 TABLES)
-- ============================================================================

-- 15. pipeline_stages
CREATE TABLE public.pipeline_stages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  probability_percent NUMERIC(5,2) NOT NULL CHECK (probability_percent >= 0 AND probability_percent <= 100),
  display_order INT NOT NULL DEFAULT 0,
  is_closed_won BOOLEAN NOT NULL DEFAULT false,
  is_closed_lost BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (NOT (is_closed_won AND is_closed_lost))
);
REVOKE ALL ON public.pipeline_stages FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.pipeline_stages TO authenticated;
GRANT ALL ON public.pipeline_stages TO service_role;
ALTER TABLE public.pipeline_stages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active users can view pipeline stages"
  ON public.pipeline_stages FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage pipeline stages"
  ON public.pipeline_stages FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 16. pipeline_snapshots
CREATE TABLE public.pipeline_snapshots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  snapshot_date DATE NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  stage_id UUID NOT NULL REFERENCES public.pipeline_stages(id) ON DELETE RESTRICT,
  expected_close_month DATE NOT NULL,
  deal_count INT NOT NULL DEFAULT 0 CHECK (deal_count >= 0),
  total_value_vnd NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (total_value_vnd >= 0),
  probability_percent NUMERIC(5,2) NOT NULL CHECK (probability_percent >= 0 AND probability_percent <= 100),
  is_closed_won BOOLEAN NOT NULL DEFAULT false,
  is_closed_lost BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, snapshot_date, product_id, stage_id, expected_close_month)
);
REVOKE ALL ON public.pipeline_snapshots FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.pipeline_snapshots TO authenticated;
GRANT ALL ON public.pipeline_snapshots TO service_role;
ALTER TABLE public.pipeline_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view relevant pipeline snapshots"
  ON public.pipeline_snapshots FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'manager') OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Employees and admins can insert pipeline snapshots"
  ON public.pipeline_snapshots FOR INSERT TO authenticated
  WITH CHECK (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Employees and admins can update pipeline snapshots"
  ON public.pipeline_snapshots FOR UPDATE TO authenticated
  USING (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')))
  WITH CHECK (public.is_active_user(auth.uid()) AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin')));

-- ============================================================================
-- GROUP E: PERIOD LOCKING, AUDIT & SETTINGS (3 TABLES)
-- ============================================================================

-- 17. reporting_periods
CREATE TABLE public.reporting_periods (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  period_month DATE NOT NULL UNIQUE,
  status public.period_status NOT NULL DEFAULT 'open',
  locked_at TIMESTAMPTZ,
  locked_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  unlocked_at TIMESTAMPTZ,
  unlocked_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  last_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.reporting_periods FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.reporting_periods TO authenticated;
GRANT ALL ON public.reporting_periods TO service_role;
ALTER TABLE public.reporting_periods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active users can view reporting periods"
  ON public.reporting_periods FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage reporting periods"
  ON public.reporting_periods FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 18. audit_logs (immutable: SELECT only for admins, writes via SECURITY DEFINER triggers)
CREATE TABLE public.audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  actor_id UUID,
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  old_data JSONB,
  new_data JSONB,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.audit_logs FROM anon, PUBLIC;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view audit logs"
  ON public.audit_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 19. app_settings
CREATE TABLE public.app_settings (
  key TEXT NOT NULL PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.app_settings FROM anon, PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.app_settings TO authenticated;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active users can view app settings"
  ON public.app_settings FOR SELECT TO authenticated
  USING (public.is_active_user(auth.uid()));
CREATE POLICY "Admins can manage app settings"
  ON public.app_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX idx_profiles_department ON public.profiles(department_id);
CREATE INDEX idx_daily_sales_emp_date ON public.daily_sales(employee_id, report_date DESC);
CREATE INDEX idx_daily_sales_metric_date ON public.daily_sales(metric_id, report_date DESC);
CREATE INDEX idx_daily_activities_emp_date ON public.daily_activities(employee_id, report_date DESC);
CREATE INDEX idx_daily_submissions_emp_date ON public.daily_submissions(employee_id, report_date DESC);
CREATE INDEX idx_targets_emp_period ON public.targets(employee_id, period_type, period_start, period_end);
CREATE INDEX idx_pipeline_snapshots_emp_date ON public.pipeline_snapshots(employee_id, snapshot_date DESC);
CREATE INDEX idx_audit_logs_table_created ON public.audit_logs(table_name, created_at DESC);

-- ============================================================================
-- VALIDATION, PERIOD-LOCK & AUDIT TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_period_locked(_date DATE)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.reporting_periods
    WHERE period_month = date_trunc('month', _date)::date
      AND status = 'locked'
  )
$$;

REVOKE EXECUTE ON FUNCTION public.is_period_locked(DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_period_locked(DATE) TO authenticated, service_role;

-- Period lock enforcement (checks BOTH OLD and NEW dates)
CREATE OR REPLACE FUNCTION public.enforce_period_lock()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_old_date DATE;
  v_new_date DATE;
BEGIN
  IF TG_TABLE_NAME IN ('daily_sales', 'daily_activities', 'daily_submissions') THEN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN v_old_date := OLD.report_date; END IF;
    IF TG_OP IN ('INSERT', 'UPDATE') THEN v_new_date := NEW.report_date; END IF;
  ELSIF TG_TABLE_NAME = 'pipeline_snapshots' THEN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN v_old_date := OLD.snapshot_date; END IF;
    IF TG_OP IN ('INSERT', 'UPDATE') THEN v_new_date := NEW.snapshot_date; END IF;
  ELSIF TG_TABLE_NAME = 'kpi_weight_overrides' THEN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN v_old_date := OLD.period_month; END IF;
    IF TG_OP IN ('INSERT', 'UPDATE') THEN v_new_date := NEW.period_month; END IF;
  ELSIF TG_TABLE_NAME IN ('targets', 'opening_balances') THEN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN v_old_date := OLD.period_start; END IF;
    IF TG_OP IN ('INSERT', 'UPDATE') THEN v_new_date := NEW.period_start; END IF;
  END IF;

  IF v_old_date IS NOT NULL AND public.is_period_locked(v_old_date) THEN
    RAISE EXCEPTION 'Kỳ báo cáo của ngày % đang bị khóa. Không thể chỉnh sửa.', v_old_date;
  END IF;
  IF v_new_date IS NOT NULL AND public.is_period_locked(v_new_date) THEN
    RAISE EXCEPTION 'Kỳ báo cáo của ngày % đang bị khóa. Không thể ghi dữ liệu.', v_new_date;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

-- Metric version overlap & immutability guard
CREATE OR REPLACE FUNCTION public.validate_metric_version()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_has_data BOOLEAN;
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.metrics m
    WHERE m.metric_key = NEW.metric_key
      AND m.id <> NEW.id
      AND daterange(m.effective_from, COALESCE(m.effective_to, DATE '9999-12-31'), '[]')
          && daterange(NEW.effective_from, COALESCE(NEW.effective_to, DATE '9999-12-31'), '[]')
  ) THEN
    RAISE EXCEPTION 'Khoảng thời gian hiệu lực của chỉ tiêu % bị chồng lấn với phiên bản khác.', NEW.metric_key;
  END IF;

  IF TG_OP = 'UPDATE' AND (
    OLD.input_mode IS DISTINCT FROM NEW.input_mode OR
    OLD.unit IS DISTINCT FROM NEW.unit OR
    OLD.value_type IS DISTINCT FROM NEW.value_type OR
    OLD.aggregation_method IS DISTINCT FROM NEW.aggregation_method
  ) THEN
    SELECT EXISTS (SELECT 1 FROM public.daily_sales WHERE metric_id = OLD.id)
        OR EXISTS (SELECT 1 FROM public.daily_activities WHERE metric_id = OLD.id)
      INTO v_has_data;
    IF v_has_data THEN
      RAISE EXCEPTION 'Chỉ tiêu đã phát sinh dữ liệu lịch sử. Hãy tạo phiên bản mới thay vì sửa công thức hoặc đơn vị.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Target overlap guard
CREATE OR REPLACE FUNCTION public.validate_target_overlap()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.targets t
    WHERE t.employee_id = NEW.employee_id
      AND t.metric_id = NEW.metric_id
      AND t.period_type = NEW.period_type
      AND t.id <> NEW.id
      AND daterange(t.period_start, t.period_end, '[]') && daterange(NEW.period_start, NEW.period_end, '[]')
  ) THEN
    RAISE EXCEPTION 'Chỉ tiêu cùng loại kỳ bị chồng lấn thời gian cho nhân viên này.';
  END IF;
  RETURN NEW;
END;
$$;

-- Daily sales & activities validation
CREATE OR REPLACE FUNCTION public.validate_daily_metric_value()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_metric RECORD;
  v_today DATE;
  v_emp_active BOOLEAN;
  v_sub_status public.submission_status;
BEGIN
  v_today := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  IF NEW.report_date > v_today THEN
    RAISE EXCEPTION 'Không thể nhập báo cáo cho ngày tương lai (%).', NEW.report_date;
  END IF;

  SELECT is_active INTO v_emp_active FROM public.profiles WHERE id = NEW.employee_id;
  IF NOT COALESCE(v_emp_active, false) THEN
    RAISE EXCEPTION 'Tài khoản nhân viên đang tạm ngưng hoạt động.';
  END IF;

  SELECT * INTO v_metric FROM public.metrics WHERE id = NEW.metric_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy định nghĩa chỉ tiêu.';
  END IF;

  IF (TG_TABLE_NAME = 'daily_sales' AND v_metric.category <> 'sales_result')
     OR (TG_TABLE_NAME = 'daily_activities' AND v_metric.category <> 'activity') THEN
    RAISE EXCEPTION 'Loại chỉ tiêu không khớp với bảng dữ liệu.';
  END IF;

  IF NEW.report_date < v_metric.effective_from
     OR (v_metric.effective_to IS NOT NULL AND NEW.report_date > v_metric.effective_to) THEN
    RAISE EXCEPTION 'Ngày báo cáo nằm ngoài thời gian hiệu lực của chỉ tiêu %.', v_metric.name;
  END IF;

  IF NOT v_metric.allow_negative AND NEW.value < 0 THEN
    RAISE EXCEPTION 'Chỉ tiêu % không được nhập số âm.', v_metric.name;
  END IF;

  IF v_metric.integer_only AND NEW.value <> trunc(NEW.value) THEN
    RAISE EXCEPTION 'Chỉ tiêu % phải là số nguyên.', v_metric.name;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    SELECT status INTO v_sub_status
    FROM public.daily_submissions
    WHERE employee_id = NEW.employee_id AND report_date = NEW.report_date;

    IF v_sub_status = 'submitted' AND COALESCE(btrim(NEW.correction_reason), '') = '' THEN
      RAISE EXCEPTION 'Báo cáo đã nộp bắt buộc phải nhập lý do chỉnh sửa.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Immutable audit trigger function
CREATE OR REPLACE FUNCTION public.audit_trigger_fn()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_record_id UUID;
  v_reason TEXT;
  v_old JSONB;
  v_new JSONB;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_new := to_jsonb(NEW);
    v_record_id := NULLIF(v_new->>'id', '')::uuid;
    v_reason := COALESCE(v_new->>'correction_reason', v_new->>'last_reason', v_new->>'reason');
  ELSIF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    v_record_id := NULLIF(v_new->>'id', '')::uuid;
    v_reason := COALESCE(v_new->>'correction_reason', v_new->>'last_reason', v_new->>'reason');
  ELSIF TG_OP = 'DELETE' THEN
    v_old := to_jsonb(OLD);
    v_record_id := NULLIF(v_old->>'id', '')::uuid;
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data, reason)
  VALUES (auth.uid(), TG_OP, TG_TABLE_NAME, v_record_id, v_old, v_new, v_reason);

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

-- Privileged RPC: Activate KPI Template (validates total weight = 100%)
CREATE OR REPLACE FUNCTION public.activate_kpi_template(_template_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total NUMERIC(8,2);
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Chỉ quản trị viên mới có quyền kích hoạt mẫu KPI.';
  END IF;

  SELECT COALESCE(SUM(weight_percent), 0) INTO v_total
  FROM public.kpi_template_items
  WHERE template_id = _template_id;

  IF v_total <> 100.00 THEN
    RAISE EXCEPTION 'Tổng trọng số mẫu KPI phải bằng 100%% (hiện tại: %%%).', v_total;
  END IF;

  UPDATE public.kpi_templates
  SET status = 'active', updated_at = now()
  WHERE id = _template_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.activate_kpi_template(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_kpi_template(UUID) TO authenticated, service_role;

-- Privileged RPC: Atomic Pipeline Snapshot Save
CREATE OR REPLACE FUNCTION public.save_pipeline_snapshot(
  _employee_id UUID,
  _snapshot_date DATE,
  _items JSONB
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item JSONB;
  v_stage RECORD;
  v_count INT := 0;
BEGIN
  IF NOT public.is_active_user(auth.uid()) THEN
    RAISE EXCEPTION 'Tài khoản không hoạt động.';
  END IF;
  IF auth.uid() <> _employee_id AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Không có quyền cập nhật cơ hội cho nhân viên này.';
  END IF;
  IF public.is_period_locked(_snapshot_date) THEN
    RAISE EXCEPTION 'Kỳ báo cáo đang bị khóa.';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(_items)
  LOOP
    SELECT probability_percent, is_closed_won, is_closed_lost
    INTO v_stage
    FROM public.pipeline_stages
    WHERE id = (v_item->>'stage_id')::uuid;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Giai đoạn pipeline không tồn tại.';
    END IF;

    INSERT INTO public.pipeline_snapshots (
      employee_id, snapshot_date, product_id, stage_id, expected_close_month,
      deal_count, total_value_vnd, probability_percent, is_closed_won, is_closed_lost,
      created_by, updated_by
    )
    VALUES (
      _employee_id,
      _snapshot_date,
      (v_item->>'product_id')::uuid,
      (v_item->>'stage_id')::uuid,
      (v_item->>'expected_close_month')::date,
      COALESCE((v_item->>'deal_count')::int, 0),
      COALESCE((v_item->>'total_value_vnd')::numeric, 0),
      v_stage.probability_percent,
      v_stage.is_closed_won,
      v_stage.is_closed_lost,
      auth.uid(),
      auth.uid()
    )
    ON CONFLICT (employee_id, snapshot_date, product_id, stage_id, expected_close_month)
    DO UPDATE SET
      deal_count = EXCLUDED.deal_count,
      total_value_vnd = EXCLUDED.total_value_vnd,
      probability_percent = EXCLUDED.probability_percent,
      is_closed_won = EXCLUDED.is_closed_won,
      is_closed_lost = EXCLUDED.is_closed_lost,
      updated_by = auth.uid(),
      updated_at = now();

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.save_pipeline_snapshot(UUID, DATE, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_pipeline_snapshot(UUID, DATE, JSONB) TO authenticated, service_role;

-- Attach updated_at triggers
CREATE TRIGGER trg_departments_updated BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_metrics_updated BEFORE UPDATE ON public.metrics FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_opening_balances_updated BEFORE UPDATE ON public.opening_balances FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_daily_submissions_updated BEFORE UPDATE ON public.daily_submissions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_daily_sales_updated BEFORE UPDATE ON public.daily_sales FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_daily_activities_updated BEFORE UPDATE ON public.daily_activities FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_kpi_templates_updated BEFORE UPDATE ON public.kpi_templates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_kpi_template_items_updated BEFORE UPDATE ON public.kpi_template_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_kpi_template_assignments_updated BEFORE UPDATE ON public.kpi_template_assignments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_kpi_weight_overrides_updated BEFORE UPDATE ON public.kpi_weight_overrides FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_targets_updated BEFORE UPDATE ON public.targets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_pipeline_stages_updated BEFORE UPDATE ON public.pipeline_stages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_pipeline_snapshots_updated BEFORE UPDATE ON public.pipeline_snapshots FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_reporting_periods_updated BEFORE UPDATE ON public.reporting_periods FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Attach hard-delete prevention triggers
CREATE TRIGGER trg_profiles_no_delete BEFORE DELETE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER trg_daily_sales_no_delete BEFORE DELETE ON public.daily_sales FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER trg_daily_activities_no_delete BEFORE DELETE ON public.daily_activities FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER trg_daily_submissions_no_delete BEFORE DELETE ON public.daily_submissions FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER trg_pipeline_snapshots_no_delete BEFORE DELETE ON public.pipeline_snapshots FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER trg_audit_logs_no_delete BEFORE DELETE ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();

-- Attach business validation triggers
CREATE TRIGGER trg_metrics_validate BEFORE INSERT OR UPDATE ON public.metrics FOR EACH ROW EXECUTE FUNCTION public.validate_metric_version();
CREATE TRIGGER trg_targets_validate BEFORE INSERT OR UPDATE ON public.targets FOR EACH ROW EXECUTE FUNCTION public.validate_target_overlap();
CREATE TRIGGER trg_daily_sales_validate BEFORE INSERT OR UPDATE ON public.daily_sales FOR EACH ROW EXECUTE FUNCTION public.validate_daily_metric_value();
CREATE TRIGGER trg_daily_activities_validate BEFORE INSERT OR UPDATE ON public.daily_activities FOR EACH ROW EXECUTE FUNCTION public.validate_daily_metric_value();

-- Attach period-lock triggers
CREATE TRIGGER trg_daily_sales_lock BEFORE INSERT OR UPDATE OR DELETE ON public.daily_sales FOR EACH ROW EXECUTE FUNCTION public.enforce_period_lock();
CREATE TRIGGER trg_daily_activities_lock BEFORE INSERT OR UPDATE OR DELETE ON public.daily_activities FOR EACH ROW EXECUTE FUNCTION public.enforce_period_lock();
CREATE TRIGGER trg_daily_submissions_lock BEFORE INSERT OR UPDATE OR DELETE ON public.daily_submissions FOR EACH ROW EXECUTE FUNCTION public.enforce_period_lock();
CREATE TRIGGER trg_pipeline_snapshots_lock BEFORE INSERT OR UPDATE OR DELETE ON public.pipeline_snapshots FOR EACH ROW EXECUTE FUNCTION public.enforce_period_lock();
CREATE TRIGGER trg_targets_lock BEFORE INSERT OR UPDATE OR DELETE ON public.targets FOR EACH ROW EXECUTE FUNCTION public.enforce_period_lock();
CREATE TRIGGER trg_kpi_overrides_lock BEFORE INSERT OR UPDATE OR DELETE ON public.kpi_weight_overrides FOR EACH ROW EXECUTE FUNCTION public.enforce_period_lock();
CREATE TRIGGER trg_opening_balances_lock BEFORE INSERT OR UPDATE OR DELETE ON public.opening_balances FOR EACH ROW EXECUTE FUNCTION public.enforce_period_lock();

-- Attach audit triggers
CREATE TRIGGER trg_audit_daily_sales AFTER INSERT OR UPDATE ON public.daily_sales FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_daily_activities AFTER INSERT OR UPDATE ON public.daily_activities FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_daily_submissions AFTER INSERT OR UPDATE ON public.daily_submissions FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_pipeline_snapshots AFTER INSERT OR UPDATE ON public.pipeline_snapshots FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_metrics AFTER INSERT OR UPDATE ON public.metrics FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_products AFTER INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_pipeline_stages AFTER INSERT OR UPDATE ON public.pipeline_stages FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_kpi_templates AFTER INSERT OR UPDATE ON public.kpi_templates FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_kpi_template_items AFTER INSERT OR UPDATE OR DELETE ON public.kpi_template_items FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_kpi_template_assignments AFTER INSERT OR UPDATE ON public.kpi_template_assignments FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_kpi_weight_overrides AFTER INSERT OR UPDATE OR DELETE ON public.kpi_weight_overrides FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_targets AFTER INSERT OR UPDATE ON public.targets FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_reporting_periods AFTER INSERT OR UPDATE ON public.reporting_periods FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_profiles AFTER INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_user_roles AFTER INSERT OR UPDATE OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
CREATE TRIGGER trg_audit_app_settings AFTER INSERT OR UPDATE ON public.app_settings FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();

-- ============================================================================
-- INITIAL CONFIGURATION SEED DATA (FICTIONAL / STANDARD CONFIG ONLY)
-- ============================================================================

INSERT INTO public.departments (code, name)
VALUES ('PB-KHCN', 'Phòng Khách hàng Cá nhân')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.metrics (metric_key, version, business_code, name, category, unit, value_type, input_mode, aggregation_method, allow_negative, integer_only, is_required, display_order)
VALUES
  ('loan_growth', 1, 'DU_NO', 'Tăng trưởng dư nợ', 'sales_result', 'triệu đồng', 'currency_vnd', 'daily_increment', 'sum', true, false, true, 1),
  ('deposit_growth', 1, 'HUY_DONG', 'Tăng trưởng huy động', 'sales_result', 'triệu đồng', 'currency_vnd', 'daily_increment', 'sum', true, false, true, 2),
  ('new_customers', 1, 'KH_MOI', 'Khách hàng mới', 'sales_result', 'khách hàng', 'integer', 'daily_increment', 'sum', false, true, true, 3),
  ('disbursement', 1, 'GIAI_NGAN', 'Doanh số giải ngân', 'sales_result', 'triệu đồng', 'currency_vnd', 'daily_increment', 'sum', false, false, true, 4),
  ('cards_issued', 1, 'THE_PHAT_HANH', 'Thẻ phát hành', 'sales_result', 'thẻ', 'integer', 'daily_increment', 'sum', false, true, true, 5),
  ('new_accounts', 1, 'TK_MOI', 'Tài khoản mới', 'sales_result', 'tài khoản', 'integer', 'daily_increment', 'sum', false, true, true, 6),
  ('service_fees', 1, 'THU_PHI', 'Thu phí dịch vụ', 'sales_result', 'triệu đồng', 'currency_vnd', 'daily_increment', 'sum', false, false, true, 7),
  ('calls', 1, 'CUOC_GOI', 'Cuộc gọi', 'activity', 'cuộc gọi', 'integer', 'daily_increment', 'sum', false, true, false, 11),
  ('meetings', 1, 'CUOC_GAP', 'Cuộc gặp', 'activity', 'cuộc gặp', 'integer', 'daily_increment', 'sum', false, true, false, 12),
  ('consultations', 1, 'TU_VAN', 'Tư vấn', 'activity', 'lượt tư vấn', 'integer', 'daily_increment', 'sum', false, true, false, 13),
  ('customer_care', 1, 'CHAM_SOC_KH', 'Chăm sóc khách hàng', 'activity', 'lượt chăm sóc', 'integer', 'daily_increment', 'sum', false, true, false, 14),
  ('prospecting', 1, 'TIM_KIEM_KH', 'Tìm kiếm khách hàng', 'activity', 'khách hàng', 'integer', 'daily_increment', 'sum', false, true, false, 15),
  ('applications', 1, 'HO_SO_TIEP_NHAN', 'Hồ sơ tiếp nhận', 'activity', 'hồ sơ', 'integer', 'daily_increment', 'sum', false, true, false, 16)
ON CONFLICT (metric_key, version) DO NOTHING;

INSERT INTO public.products (code, name, display_order)
VALUES
  ('VAY_CA_NHAN', 'Vay cá nhân', 1),
  ('VAY_KINH_DOANH', 'Vay kinh doanh', 2),
  ('TIEN_GUI', 'Tiền gửi', 3),
  ('THE_TIN_DUNG', 'Thẻ tín dụng', 4)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.pipeline_stages (code, name, probability_percent, display_order, is_closed_won, is_closed_lost)
VALUES
  ('TIEP_CAN', 'Tiếp cận', 10, 1, false, false),
  ('TU_VAN', 'Tư vấn', 25, 2, false, false),
  ('HOAN_THIEN_HO_SO', 'Hoàn thiện hồ sơ', 50, 3, false, false),
  ('CHO_PHE_DUYET', 'Chờ phê duyệt', 75, 4, false, false),
  ('CHO_GIAI_NGAN', 'Chờ giải ngân', 90, 5, false, false),
  ('THANH_CONG', 'Thành công', 100, 6, true, false),
  ('KHONG_THANH_CONG', 'Không thành công', 0, 7, false, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.kpi_templates (code, name, description, status, effective_from, zero_target_policy, negative_actual_policy)
VALUES (
  'KPI_CHUAN_2026',
  'Mẫu KPI chuẩn đội ngũ QHKH 2026',
  'Trọng số mặc định cho 7 chỉ tiêu kinh doanh ngân hàng (tổng 100%)',
  'active',
  DATE '2026-01-01',
  'exclude_and_reweight',
  'floor_zero'
)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.kpi_template_items (template_id, metric_id, weight_percent, achievement_cap_percent)
SELECT
  t.id,
  m.id,
  CASE m.metric_key
    WHEN 'loan_growth' THEN 30
    WHEN 'deposit_growth' THEN 25
    WHEN 'disbursement' THEN 15
    WHEN 'new_customers' THEN 10
    WHEN 'cards_issued' THEN 10
    WHEN 'new_accounts' THEN 5
    WHEN 'service_fees' THEN 5
  END,
  150
FROM public.kpi_templates t
JOIN public.metrics m ON m.category = 'sales_result' AND m.version = 1
WHERE t.code = 'KPI_CHUAN_2026'
ON CONFLICT (template_id, metric_id) DO NOTHING;

INSERT INTO public.kpi_template_assignments (template_id, assignment_scope, priority, effective_from)
SELECT id, 'all', 100, DATE '2026-01-01'
FROM public.kpi_templates
WHERE code = 'KPI_CHUAN_2026';

INSERT INTO public.app_settings (key, value, description)
VALUES
  ('reporting_timezone', '"Asia/Ho_Chi_Minh"'::jsonb, 'Múi giờ chuẩn cho ngày báo cáo'),
  ('currency_display_unit', '{"label": "triệu đồng", "divisor": 1000000}'::jsonb, 'Đơn vị hiển thị tiền tệ trên giao diện'),
  ('default_kpi_cap_percent', '150'::jsonb, 'Trần hoàn thành KPI mặc định (%)')
ON CONFLICT (key) DO NOTHING;
