-- 1. Revoke direct execution on audit_trigger_fn() from PUBLIC, anon, authenticated
REVOKE EXECUTE ON FUNCTION public.audit_trigger_fn() FROM PUBLIC, anon, authenticated;

-- 2. Revoke direct INSERT, UPDATE, DELETE on pipeline_snapshots from PUBLIC, anon, authenticated
REVOKE INSERT, UPDATE, DELETE ON public.pipeline_snapshots FROM PUBLIC, anon, authenticated;

-- 3. Remove direct write RLS policies on pipeline_snapshots (SELECT policy remains intact)
DROP POLICY IF EXISTS "Employees and admins can insert pipeline snapshots" ON public.pipeline_snapshots;
DROP POLICY IF EXISTS "Employees and admins can update pipeline snapshots" ON public.pipeline_snapshots;

-- 4. Ensure authorized SELECT on pipeline_snapshots and EXECUTE on save_pipeline_snapshot remain in place
GRANT SELECT ON public.pipeline_snapshots TO authenticated;
REVOKE EXECUTE ON FUNCTION public.save_pipeline_snapshot(UUID, DATE, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_pipeline_snapshot(UUID, DATE, JSONB) TO authenticated, service_role;
