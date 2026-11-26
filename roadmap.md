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
- [x] Vietnamese authentication (/auth, /reset-password) and database-backed role context
- [ ] Connect 6 modules to live Supabase tables
- [ ] Vietnamese Admin Control Center (/quan-tri)
