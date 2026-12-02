-- PHASE 05A SUPPLEMENT: REVIEW ONLY. NOT APPROVED; DO NOT EXECUTE.
-- Separate from docs/phase05a-security-proposal.sql (288 lines, unchanged).
-- Proposed dependency order: approved 288-line migration, then this supplement.
-- Do not reopen application access until BOTH migrations and checks succeed.
-- This draft deliberately aborts if the original helper is not yet installed.
-- No new table, seed account, Auth trigger, KPI calculation or Phase 05B change.
BEGIN;

DO $preflight$
BEGIN
  IF (SELECT count(*) FROM pg_catalog.pg_tables WHERE schemaname = 'public') <> 19 THEN
    RAISE EXCEPTION 'UNREVIEWED_TABLE_COUNT';
  END IF;
  IF pg_catalog.to_regprocedure('public.manager_can_read_profile(uuid)') IS NULL
     OR pg_catalog.to_regprocedure('public.admin_save_employee(uuid,jsonb,public.app_role[])') IS NULL THEN
    RAISE EXCEPTION 'APPROVED_288_LINE_MIGRATION_REQUIRED';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_proc AS p
    JOIN pg_catalog.pg_namespace AS n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('prevent_hard_delete', 'audit_trigger_fn',
                       'manager_can_read_profile', 'is_active_user', 'has_role')
      AND pg_catalog.pg_get_userbyid(p.proowner) <> 'postgres'
  ) THEN
    RAISE EXCEPTION 'UNREVIEWED_FUNCTION_OWNER';
  END IF;
  IF NOT pg_catalog.has_function_privilege('authenticated', 'public.manager_can_read_profile(uuid)', 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', 'public.manager_can_read_profile(uuid)', 'EXECUTE')
     OR pg_catalog.has_function_privilege('authenticated', 'public.audit_trigger_fn()', 'EXECUTE')
     OR pg_catalog.has_function_privilege('anon', 'public.audit_trigger_fn()', 'EXECUTE') THEN
    RAISE EXCEPTION 'UNREVIEWED_FUNCTION_PRIVILEGES';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_class AS c
    JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname IN ('departments', 'daily_sales', 'daily_activities',
        'daily_submissions', 'pipeline_snapshots', 'opening_balances',
        'kpi_weight_overrides', 'targets', 'kpi_template_assignments')
      AND c.relrowsecurity IS NOT TRUE
  ) THEN
    RAISE EXCEPTION 'ROW_SECURITY_REQUIRED';
  END IF;
  -- Unknown permissive policies could bypass a narrowed policy. Stop on drift.
  IF EXISTS (
    WITH expected(tablename, policyname) AS (VALUES
      ('departments', 'Active users can view departments'),
      ('departments', 'Admins can manage departments'),
      ('daily_sales', 'Users can view relevant daily sales'),
      ('daily_sales', 'Employees and admins can insert daily sales'),
      ('daily_sales', 'Employees and admins can update daily sales'),
      ('daily_activities', 'Users can view relevant daily activities'),
      ('daily_activities', 'Employees and admins can insert daily activities'),
      ('daily_activities', 'Employees and admins can update daily activities'),
      ('daily_submissions', 'Users can view relevant daily submissions'),
      ('daily_submissions', 'Employees can insert own daily submissions'),
      ('daily_submissions', 'Employees managers admins can update daily submissions'),
      ('pipeline_snapshots', 'Users can view relevant pipeline snapshots'),
      ('opening_balances', 'Users can view relevant opening balances'),
      ('opening_balances', 'Admins and managers can manage opening balances'),
      ('kpi_weight_overrides', 'Users can view relevant kpi weight overrides'),
      ('kpi_weight_overrides', 'Admins can manage kpi weight overrides'),
      ('targets', 'Users can view relevant targets'),
      ('targets', 'Admins and managers can manage targets'),
      ('kpi_template_assignments', 'Active users can view kpi template assignments'),
      ('kpi_template_assignments', 'Admins can manage kpi template assignments')
    ), actual AS (
      SELECT p.tablename, p.policyname FROM pg_catalog.pg_policies AS p
      WHERE p.schemaname = 'public'
        AND p.tablename IN (SELECT e.tablename FROM expected AS e)
    )
    SELECT * FROM (
      (SELECT * FROM actual EXCEPT SELECT * FROM expected)
      UNION ALL
      (SELECT * FROM expected EXCEPT SELECT * FROM actual)
    ) AS differences
  ) THEN
    RAISE EXCEPTION 'UNREVIEWED_BUSINESS_POLICY';
  END IF;
  -- Reuse installed trigger functions; do not modify auth.users or existing audit code.
  IF pg_catalog.to_regprocedure('public.prevent_hard_delete()') IS NULL
     OR pg_catalog.to_regprocedure('public.audit_trigger_fn()') IS NULL THEN
    RAISE EXCEPTION 'EXISTING_TRIGGER_FUNCTION_REQUIRED';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_trigger AS t
    WHERE t.tgrelid = 'public.departments'::pg_catalog.regclass
      AND t.tgname IN ('trg_departments_no_delete', 'trg_departments_no_truncate', 'trg_audit_departments')
  ) THEN
    RAISE EXCEPTION 'SUPPLEMENT_TRIGGER_ALREADY_EXISTS_REVIEW_REQUIRED';
  END IF;
END
$preflight$;

-- 1. Department history: no DELETE/TRUNCATE, including service_role.
-- Database owner/superuser can still alter/disable triggers: outside app trust boundary.
REVOKE DELETE, TRUNCATE ON public.departments FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER trg_departments_no_delete
  BEFORE DELETE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER trg_departments_no_truncate
  BEFORE TRUNCATE ON public.departments
  FOR EACH STATEMENT EXECUTE FUNCTION public.prevent_hard_delete();
CREATE TRIGGER trg_audit_departments
  AFTER INSERT OR UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();

-- Keep department reads and existing SELECT/INSERT/UPDATE grants unchanged.
-- Remove ALL policy; explicitly retain only active-Admin INSERT and UPDATE.
DROP POLICY "Admins can manage departments" ON public.departments;
CREATE POLICY "Active admins can insert departments" ON public.departments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
              AND public.has_role(auth.uid(), 'admin') IS TRUE);
CREATE POLICY "Active admins can update departments" ON public.departments
  FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
         AND public.has_role(auth.uid(), 'admin') IS TRUE)
  WITH CHECK (auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
              AND public.has_role(auth.uid(), 'admin') IS TRUE);

-- 2. Employee-specific business reads. Self + active Admin + same-department Manager.
-- NULL departments do not match; the approved helper validates Manager activity.
ALTER POLICY "Users can view relevant daily sales" ON public.daily_sales
  TO authenticated USING (
    auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE)
  );

ALTER POLICY "Users can view relevant daily activities" ON public.daily_activities
  TO authenticated USING (
    auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE)
  );

ALTER POLICY "Users can view relevant daily submissions" ON public.daily_submissions
  TO authenticated USING (
    auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE)
  );

ALTER POLICY "Users can view relevant pipeline snapshots" ON public.pipeline_snapshots
  TO authenticated USING (
    auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE)
  );

ALTER POLICY "Users can view relevant opening balances" ON public.opening_balances
  TO authenticated USING (
    auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE)
  );

ALTER POLICY "Users can view relevant kpi weight overrides" ON public.kpi_weight_overrides
  TO authenticated USING (
    auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE)
  );

ALTER POLICY "Users can view relevant targets" ON public.targets
  TO authenticated USING (
    auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE)
  );

-- 3. Both OLD row (USING) and NEW row (WITH CHECK) must remain authorized.
ALTER POLICY "Employees managers admins can update daily submissions" ON public.daily_submissions
  TO authenticated
  USING (auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE))
  WITH CHECK (auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (employee_id = auth.uid() OR public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE));

ALTER POLICY "Admins and managers can manage opening balances" ON public.opening_balances
  TO authenticated
  USING (auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE))
  WITH CHECK (auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE));

ALTER POLICY "Admins and managers can manage targets" ON public.targets
  TO authenticated
  USING (auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE))
  WITH CHECK (auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (public.has_role(auth.uid(), 'admin') IS TRUE
         OR public.manager_can_read_profile(employee_id) IS TRUE));

-- Other write policies and grants are unchanged. In particular:
-- no new Manager write access to daily_sales, daily_activities, pipeline_snapshots,
-- KPI templates, assignments or overrides; pipeline still uses its existing RPC.

-- 4. Assignment reads: retain genuinely shared all/job_title configuration,
-- but do not allow inconsistent scope fields to leak a private assignment.
ALTER POLICY "Active users can view kpi template assignments" ON public.kpi_template_assignments
  TO authenticated USING (
    auth.uid() IS NOT NULL AND public.is_active_user(auth.uid()) IS TRUE
    AND (
      public.has_role(auth.uid(), 'admin') IS TRUE
      OR (assignment_scope IN ('all', 'job_title')
          AND employee_id IS NULL AND department_id IS NULL)
      OR (assignment_scope = 'employee' AND department_id IS NULL
          AND (employee_id = auth.uid()
               OR public.manager_can_read_profile(employee_id) IS TRUE))
      OR (assignment_scope = 'department' AND employee_id IS NULL
          AND department_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.profiles AS caller
            WHERE caller.id = auth.uid() AND caller.is_active IS TRUE
              AND caller.department_id = kpi_template_assignments.department_id
          ))
    )
  );

-- No change to existing audit, timestamp, period-lock, validation or Auth triggers.
-- No business rows are rewritten; no historical KPI result is recalculated.
COMMIT;
