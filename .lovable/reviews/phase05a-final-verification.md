# Phase 05A — Final conditional verification

## Decision: execution paused

Neither approved script was executed against Supabase. Both remain byte-for-byte unchanged. The application, its 19-table design, GitHub integration and existing Vietnamese interface are unchanged; no publishing, Lovable Cloud, Phase 05B or real test-account provisioning occurred.

Read-only inspection of the connected database and execution of the unchanged scripts in a disposable PostgreSQL/PGlite database found **three remaining blockers**. Approval of the scripts was conditional on these checks passing, so no live migration was submitted.

## Blockers and minimum correction scope

### 1. Destructive effective privileges

Live `has_table_privilege()` results show `authenticated` has **TRUNCATE and TRIGGER on all 19 public tables**, despite narrow ordinary INSERT/UPDATE/DELETE grants. None currently has a TRUNCATE trigger. TRUNCATE is not filtered by RLS and does not fire row-level DELETE, validation, audit or period-lock triggers.

The original script revokes these privileges only on profiles/roles; the supplement revokes TRUNCATE only on departments. After both scripts, a fictional employee in the isolated database successfully truncated `audit_logs`, which went from a nonzero count to zero. This bypass persists on other business/configuration tables.

**Minimum correction:** separately revoke effective TRUNCATE and TRIGGER privileges from PUBLIC, anon and authenticated on every protected public table; inspect role inheritance and default privileges to prevent reintroduction. Preserve ordinary permitted reads/writes and trusted server provisioning. Do not silently revoke service-role operational privileges beyond approved scope; separately confirm the desired server-only retention policy.

### 2. Unenforced report-status transitions and reviewer identity

Live `daily_submissions` has only timestamp, audit, delete-protection and period-lock triggers. Its enum restricts status vocabulary but not transitions. Existing and supplemented write policies check the employee/department scope, not who may return a report or set review metadata.

In the isolated database, a fictional employee successfully changed their report to `returned`, supplied another user's ID as `reviewed_by`, and then reset it to `draft` without a reason. A locked period correctly rejected the same row update, but an unlocked period permitted the bypass.

**Minimum correction:** a separate validation trigger on INSERT/UPDATE that validates the allowed transition matrix, limits return/review operations to active administrators or authorized same-department managers, controls reviewer identity/time, and prevents resetting status to evade submitted-report correction requirements. Preserve existing metric validation and period locks. Define and review the transition matrix before applying it; no new workflow is implemented in this verification.

### 3. SECURITY DEFINER helper disclosure across departments

`has_role(uuid, app_role)` and `is_active_user(uuid)` are callable by authenticated users, bypass table RLS as their owner, and accept any supplied user UUID without checking caller visibility. The original migration changes their search paths/grants but does not restrict their target arguments.

After both approved scripts, a fictional manager could not SELECT another department's profile/roles, yet could query that employee's role and activity through these helper calls. Restricted table policies alone therefore do not fully isolate role/profile metadata.

**Minimum correction:** separately constrain these helpers' target arguments (self-only is sufficient for current policy/RPC callers, subject to reviewing callers), or authorize cross-user queries through a nonrecursive visibility check. Keep caller role verification executable for authenticated users; never replace it with client-side role checks or expose service credentials.

## Checks that passed

| Check | Actual evidence |
| --- | --- |
| Approved SQL preservation | Both files unchanged in Git; original has 288 newline-terminated lines, supplement 229 newline characters / 230 logical lines. |
| Initial migration preflight | Passed and executed in disposable PostgreSQL with existing migrations applied. Live profile guard and allowed policy names present. |
| Supplement dependency/preflight | Passed after the original script in disposable PostgreSQL. In live Supabase its required helpers are absent, as expected before the original migration. |
| TRUNCATE function compatibility | Existing `prevent_hard_delete()` raised its intended exception for owner-issued `TRUNCATE departments CASCADE`; it uses `TG_TABLE_NAME`, never OLD/NEW. Plain TRUNCATE first encounters the foreign-key dependency; CASCADE proved the trigger itself rejects the operation. |
| Department TRUNCATE grant | Supplement denied authenticated TRUNCATE on departments in isolated PostgreSQL. |
| Ownership and schema access | Public functions/tables owned by postgres; anon/authenticated have no RLS bypass and cannot CREATE in public; service_role bypasses RLS and remains server-only. |
| Audit compatibility | Existing audit function callable directly only by its owner; department/profile/role writes in isolated PostgreSQL still produced audit rows. |
| Manager profile isolation | Same-department profiles visible; other-department profile absent after both scripts. |
| Employee/role management RPC | Manager call to `admin_save_employee()` rejected with FORBIDDEN, before target lookup. |
| Existing privileged business RPCs | Manager KPI activation rejected; pipeline write for another department rejected. Pipeline permits self or active admin, not general manager writes. |
| Last administrator | Deactivating the only fictional active administrator through the approved RPC rejected with LAST_ACTIVE_ADMIN. |
| Period lock | Employee report update in locked period rejected by the existing lock trigger. |
| Live state | Exactly 19 public tables and 1 active administrator; `admin_save_employee()` and `manager_can_read_profile()` absent. |

The isolated tests use the two existing repository migrations and mirror the effective authenticated TRUNCATE/TRIGGER privileges observed in the live catalog. They do not reproduce Supabase Auth, PostgREST, live default privileges, or all managed platform behavior.

## Remaining limitations

- Live signed-in security tests, concurrent administrative transactions, Auth cascades and complete business-validation regression tests have not run; no such results are claimed.
- Single-session PGlite cannot validate real concurrent transaction behavior.
- Admin employee/department/role interface implementation remains paused behind the failed security conditions.
- Existing value-validation and period-lock functions/triggers remain present; inspection and the report-lock test do not establish every business rule end-to-end.
- The broader initial Phase 2A pipeline/history requirements are not redesigned here.

## Next approval

Prepare and review a **separate minimal correction** for these three blockers, leaving the 288-line script and 230-logical-line supplement intact, before executing any live migration.