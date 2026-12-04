# SalesTrack frontend prototype
- [x] Vietnamese responsive shell and manager dashboard
- [x] Daily sales entry and activity counters with validation
- [x] Snapshot pipeline and configurable weighted monthly KPI
- [x] Reports, filters, Excel and CSV exports
- [x] Employee management and simulated role scopes
- [x] Business-rule tests and end-to-end desktop/mobile verification

# Phase 2A — Dynamic Supabase Database & Auth
- [x] 19-table schema, triggers, RLS, grants, and initial config seed
- [x] Minimal security correction: revoke audit_trigger_fn execute, revoke INSERT/UPDATE/DELETE on pipeline_snapshots, verify SELECT and atomic RPC
- [x] Phase 4: Vietnamese auth (/auth, /reset-password), protected routes, role-based navigation, and /quan-tri Admin foundation
- [ ] Connect 6 modules to live Supabase tables
- [ ] Vietnamese Admin Control Center (/quan-tri)

# Phase 05A — Organization and user management
- [x] Final conditional approval recorded; both approved scripts preserved and exercised in isolated PostgreSQL, not live Supabase
- [x] Final verification reproduced three blockers: authenticated TRUNCATE/TRIGGER privileges, unrestricted report transitions/reviewer identity, cross-department predicate RPC disclosure
- [x] Drafted separate minimal correction SQL (`docs/phase05a-security-corrections.sql`) and verified all 3 scripts together in isolated PostgreSQL; original 288-line and supplement scripts unchanged
- [ ] Approve `docs/phase05a-security-corrections.sql` before executing the 3-script sequence against live Supabase (waiting for user approval)
- [x] User requested supplemental SQL review only: separate draft prepared and syntax checked; no execution or UI implementation authorized by this reply
- [x] Conditional approval preflight: found missing department delete/audit triggers and cross-department manager business access; existing writes, ownership/grants and trigger configuration reviewed
- [x] Supplemental correction approved conditionally for test environment; final verification found further blockers
- [x] Prepare corrected SQL and Vietnamese review notes; syntax checked, no SQL executed
- [ ] Apply both approved SQL scripts after final verification blockers are corrected and approved
- [ ] Verify live department isolation, fail-closed authorization, controlled writes and concurrency protections (blocked on final verification corrections and fictional authenticated test accounts)
- [x] Review both uploaded Phase 05A specifications (identical scope)
- [x] Verify initial active administrator exists and signed-out login renders
- [ ] Database guards, scoped profile reads and atomic employee/role saves (conditional approval held on final verification blockers)
- [ ] Live employee, department and role administration with secure account provisioning
- [ ] Security tests and desktop/mobile validation (signed-in checks require an available session)
