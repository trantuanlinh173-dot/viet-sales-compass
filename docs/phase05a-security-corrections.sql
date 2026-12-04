-- PHASE 05A FINAL VERIFICATION CORRECTIONS: REVIEW ONLY. NOT APPROVED; DO NOT EXECUTE.
-- Separate from docs/phase05a-security-proposal.sql (288 lines, unchanged)
-- and docs/phase05a-security-supplement.sql (230 logical lines, unchanged).
-- Proposed dependency order:
--   1. docs/phase05a-security-proposal.sql
--   2. docs/phase05a-security-supplement.sql
--   3. docs/phase05a-security-corrections.sql
-- Addresses only the 3 blockers reproduced during final conditional verification:
--   1. Revoke effective TRUNCATE and TRIGGER privileges from PUBLIC/anon/authenticated on all 19 public tables.
--   2. Enforce daily_submissions status transitions and reviewer identity.
--   3. Constrain has_role() and is_active_user() to prevent cross-department disclosure.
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
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_trigger AS t
    WHERE t.tgrelid = 'public.departments'::pg_catalog.regclass
      AND t.tgname = 'trg_departments_no_truncate'
      AND t.tgenabled = 'O'
  ) THEN
    RAISE EXCEPTION 'APPROVED_SUPPLEMENT_MIGRATION_REQUIRED';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_trigger AS t
    WHERE t.tgrelid = 'public.daily_submissions'::pg_catalog.regclass
      AND t.tgname = 'trg_daily_submissions_validate_status'
  ) THEN
    RAISE EXCEPTION 'CORRECTION_TRIGGER_ALREADY_EXISTS_REVIEW_REQUIRED';
  END IF;
END
$preflight$;

-- 1. Revoke destructive TRUNCATE and TRIGGER privileges on all 19 public tables.
-- Preserves existing SELECT/INSERT/UPDATE/DELETE grants and service_role operational privileges.
REVOKE TRUNCATE, TRIGGER ON TABLE
  public.app_settings,
  public.audit_logs,
  public.daily_activities,
  public.daily_sales,
  public.daily_submissions,
  public.departments,
  public.kpi_template_assignments,
  public.kpi_template_items,
  public.kpi_templates,
  public.kpi_weight_overrides,
  public.metrics,
  public.opening_balances,
  public.pipeline_snapshots,
  public.pipeline_stages,
  public.products,
  public.profiles,
  public.reporting_periods,
  public.targets,
  public.user_roles
FROM PUBLIC, anon, authenticated;

-- 2. Enforce daily_submissions status transitions and reviewer identity.
CREATE OR REPLACE FUNCTION public.validate_daily_submission_transition()
RETURNS trigger
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_caller_id uuid := auth.uid();
  v_is_admin boolean;
  v_is_manager boolean;
  v_is_owner boolean;
  v_can_review boolean;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'AUTH_CONTEXT_REQUIRED';
  END IF;
  IF public.is_active_user(v_caller_id) IS NOT TRUE THEN
    RAISE EXCEPTION 'INACTIVE_USER_FORBIDDEN';
  END IF;

  v_is_admin := public.has_role(v_caller_id, 'admin') IS TRUE;
  v_is_manager := public.manager_can_read_profile(NEW.employee_id) IS TRUE;
  v_is_owner := (v_caller_id = NEW.employee_id);
  v_can_review := v_is_admin OR (v_is_manager AND NOT v_is_owner);

  IF TG_OP = 'INSERT' THEN
    IF NEW.status NOT IN ('draft', 'submitted') THEN
      RAISE EXCEPTION 'INVALID_SUBMISSION_STATUS_TRANSITION';
    END IF;
    IF NEW.reviewed_by IS NOT NULL OR NEW.reviewed_at IS NOT NULL THEN
      RAISE EXCEPTION 'REVIEW_METADATA_FORBIDDEN_ON_INSERT';
    END IF;
    IF NEW.status = 'draft' THEN
      IF NEW.submitted_at IS NOT NULL THEN
        RAISE EXCEPTION 'SUBMITTED_AT_FORBIDDEN_FOR_DRAFT';
      END IF;
    ELSE
      NEW.submitted_at := pg_catalog.now();
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE path: identity columns are immutable.
  IF NEW.employee_id IS DISTINCT FROM OLD.employee_id
     OR NEW.report_date IS DISTINCT FROM OLD.report_date THEN
    RAISE EXCEPTION 'SUBMISSION_IDENTITY_IMMUTABLE';
  END IF;

  IF OLD.status = 'draft' AND NEW.status = 'draft' THEN
    IF NOT (v_is_owner OR v_is_admin) THEN
      RAISE EXCEPTION 'FORBIDDEN_SUBMISSION_UPDATE';
    END IF;
    IF NEW.reviewed_by IS NOT NULL OR NEW.reviewed_at IS NOT NULL OR NEW.submitted_at IS NOT NULL THEN
      RAISE EXCEPTION 'REVIEW_OR_SUBMIT_METADATA_FORBIDDEN_FOR_DRAFT';
    END IF;

  ELSIF OLD.status = 'draft' AND NEW.status = 'submitted' THEN
    IF NOT (v_is_owner OR v_is_admin) THEN
      RAISE EXCEPTION 'FORBIDDEN_SUBMISSION_UPDATE';
    END IF;
    IF NEW.reviewed_by IS NOT NULL OR NEW.reviewed_at IS NOT NULL THEN
      RAISE EXCEPTION 'REVIEW_METADATA_FORBIDDEN_ON_SUBMIT';
    END IF;
    NEW.submitted_at := pg_catalog.now();

  ELSIF OLD.status = 'submitted' AND NEW.status = 'submitted' THEN
    IF NOT (v_is_owner OR v_is_admin) THEN
      RAISE EXCEPTION 'FORBIDDEN_SUBMISSION_UPDATE';
    END IF;
    IF COALESCE(pg_catalog.btrim(NEW.correction_reason), '') = '' THEN
      RAISE EXCEPTION 'CORRECTION_REASON_REQUIRED';
    END IF;
    IF NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at THEN
      RAISE EXCEPTION 'REVIEW_METADATA_IMMUTABLE_FOR_OWNER';
    END IF;

  ELSIF OLD.status = 'submitted' AND NEW.status = 'returned' THEN
    IF NOT v_can_review THEN
      RAISE EXCEPTION 'ONLY_AUTHORIZED_REVIEWER_MAY_RETURN';
    END IF;
    IF NEW.reviewed_by IS DISTINCT FROM v_caller_id THEN
      RAISE EXCEPTION 'REVIEWER_IDENTITY_MISMATCH';
    END IF;
    IF COALESCE(pg_catalog.btrim(NEW.correction_reason), '') = '' THEN
      RAISE EXCEPTION 'RETURN_REASON_REQUIRED';
    END IF;
    NEW.reviewed_at := pg_catalog.now();
    NEW.submitted_at := OLD.submitted_at;

  ELSIF OLD.status = 'returned' AND NEW.status = 'submitted' THEN
    IF NOT (v_is_owner OR v_is_admin) THEN
      RAISE EXCEPTION 'FORBIDDEN_SUBMISSION_UPDATE';
    END IF;
    IF NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at THEN
      RAISE EXCEPTION 'REVIEW_METADATA_IMMUTABLE_ON_RESUBMIT';
    END IF;
    NEW.submitted_at := pg_catalog.now();

  ELSIF OLD.status = 'returned' AND NEW.status = 'returned' THEN
    IF NOT v_can_review THEN
      RAISE EXCEPTION 'ONLY_AUTHORIZED_REVIEWER_MAY_RETURN';
    END IF;
    IF NEW.reviewed_by IS DISTINCT FROM v_caller_id THEN
      RAISE EXCEPTION 'REVIEWER_IDENTITY_MISMATCH';
    END IF;
    IF COALESCE(pg_catalog.btrim(NEW.correction_reason), '') = '' THEN
      RAISE EXCEPTION 'RETURN_REASON_REQUIRED';
    END IF;
    NEW.reviewed_at := pg_catalog.now();
    NEW.submitted_at := OLD.submitted_at;

  ELSE
    RAISE EXCEPTION 'INVALID_SUBMISSION_STATUS_TRANSITION';
  END IF;

  RETURN NEW;
END
$function$;

REVOKE ALL ON FUNCTION public.validate_daily_submission_transition()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER trg_daily_submissions_validate_status
  BEFORE INSERT OR UPDATE ON public.daily_submissions
  FOR EACH ROW EXECUTE FUNCTION public.validate_daily_submission_transition();

-- 3. Constrain SECURITY DEFINER predicates against cross-department disclosure.
-- Authenticated callers may only query their own active status / roles.
-- service_role retains unrestricted lookup when auth.uid() is NULL.
CREATE OR REPLACE FUNCTION public.is_active_user(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT _user_id IS NOT NULL
    AND (
      _user_id = auth.uid()
      OR (auth.uid() IS NULL AND pg_catalog.current_setting('role', true) = 'service_role')
    )
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = _user_id
        AND p.is_active IS TRUE
    )
$function$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT _user_id IS NOT NULL
    AND _role IS NOT NULL
    AND (
      _user_id = auth.uid()
      OR (auth.uid() IS NULL AND pg_catalog.current_setting('role', true) = 'service_role')
    )
    AND EXISTS (
      SELECT 1
      FROM public.user_roles AS ur
      JOIN public.profiles AS p ON p.id = ur.user_id
      WHERE ur.user_id = _user_id
        AND ur.role = _role
        AND p.is_active IS TRUE
    )
$function$;

REVOKE ALL ON FUNCTION public.is_active_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_user(uuid) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

COMMIT;