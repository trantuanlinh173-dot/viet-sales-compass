# Phase 05A — Bản SQL bảo mật đã chỉnh sửa

**Trạng thái: chỉ là đề xuất; chưa chạy SQL, chưa đổi giao diện và chưa xuất bản.** Hai lần gửi migration trước đều bị hủy trước khi thực thi.

## Những điểm đã sửa

1. **Giới hạn phòng ban:** Admin đang hoạt động đọc toàn bộ; Manager đang hoạt động chỉ đọc hồ sơ và vai trò trong phòng ban được gán; Employee chỉ đọc bản thân. Không tìm thấy hàm phân quyền phòng ban hiện hữu. Hàm mới dùng quyền đọc nội bộ an toàn để tránh RLS đệ quy. Phòng ban trống không cấp thêm quyền. Bản SQL hiểu phòng ban được phép là `profiles.department_id`; nếu cần một Manager phụ trách nhiều phòng ban, cần xác định cách cấp quyền đó trước khi duyệt.
2. **Admin cuối cùng:** giữ khóa giao dịch `706005`, bổ sung khóa trước từng câu lệnh thay đổi hồ sơ/vai trò và kiểm tra trước khi vô hiệu hóa, đổi ID hồ sơ, gỡ vai trò, chuyển vai trò hoặc chuyển vai trò sang người khác. Giữ nguyên chặn xóa hồ sơ hiện hữu. Xóa Auth user có hồ sơ sẽ bị chặn bởi đường cascade này và toàn bộ giao dịch được hủy; không sửa bảng hoặc trigger của Supabase Auth.
3. **Thao tác đồng thời:** khóa được lấy trước khi RPC đọc quyền hoặc khóa hàng. Các hàm trigger biến động đọc lại trạng thái sau khi chờ khóa. Chỉ chấp nhận `READ COMMITTED`, chế độ mặc định của Data API; các chế độ giữ ảnh chụp cũ bị từ chối để tránh mất Admin do hai thao tác đồng thời. Lỗi deadlock có thể hủy một giao dịch; không tự bỏ qua khóa hoặc bỏ qua kiểm tra. Đây là thiết kế đã rà soát, **chưa được kiểm thử đồng thời trên dữ liệu thực**.
4. **Đường ghi có kiểm soát:** tài khoản đăng nhập không còn quyền ghi trực tiếp `profiles` hoặc `user_roles`; chỉ gọi `admin_save_employee()`. Service role giữ quyền đọc/thêm cho cấp phát ban đầu tin cậy, nhưng mất quyền sửa/xóa trực tiếp hai bảng này. Quyền thêm bằng service role là ngoại lệ cấp phát nội bộ, không phải quyền của người dùng và không thay thế RPC quản lý nhân sự. Admin đầu tiên đang tồn tại; không thay đổi hồ sơ đó.
5. **Fail closed:** RPC từ chối `auth.uid()` trống, tài khoản không hoạt động hoặc không có vai trò Admin, kể cả khi hàm kiểm tra trả về NULL. Dùng `pg_catalog` làm search path và gọi đầy đủ tên bảng/hàm. Hàm kiểm tra phạm vi trả về false với phiên trống; trigger nội bộ không cho một thao tác thiếu ngữ cảnh người dùng gỡ Admin đang hoạt động. Các hàm nội bộ không có quyền gọi trực tiếp công khai.
6. **ID và lịch sử:** xác nhận ID Auth tồn tại, giữ khóa trên bản ghi Auth khi lưu, kiểm tra trường bắt buộc, vai trò và trạng thái. Sửa hồ sơ tại cùng UUID, không xóa hồ sơ hay dữ liệu kinh doanh; giữ thời điểm vô hiệu hóa và màu đại diện cũ. Hồ sơ/vai trò được lưu trong một giao dịch; lỗi ở bước phân quyền hủy cả sửa hồ sơ và nhật ký phát sinh trong giao dịch.
7. **Không trùng cấu hình:** đã đọc trigger, policy, ràng buộc và quyền hiện hữu. SQL tái sử dụng chặn xóa hồ sơ và nhật ký hiện có, thay đúng các policy cũ, và dừng nếu phát hiện policy chưa được rà soát. Chỉ thay các tên trigger mới thuộc bản đề xuất, không tạo lại bảng.

## Những gì đã kiểm tra

- Đọc cấu hình thực tế: có **1 Admin đang hoạt động**, 19 bảng được giữ nguyên; chưa có hàm phân quyền phòng ban hoặc trigger bảo vệ Admin cuối cùng.
- Policy hiện tại cho Manager đọc tất cả hồ sơ; quyền hiện tại cho tài khoản đăng nhập thêm/sửa hồ sơ trực tiếp. Bản SQL đề xuất đóng hai khoảng quyền này.
- Có `trg_profiles_no_delete` và hai khóa ngoại Auth `ON DELETE CASCADE`; chặn xóa hồ sơ sẽ hủy giao dịch xóa Auth có hồ sơ.
- Kiểm tra cú pháp cục bộ: **39 câu lệnh**, khối kiểm tra ban đầu và **4 thân hàm** được phân tích thành công. Bộ phân tích không có danh mục enum Supabase, nên chỉ thay enum bằng text trong đầu vào kiểm tra cú pháp, không thay SQL đề xuất.
- Trang đăng nhập đã mở không lỗi ở lần kiểm tra trước. Không thể tự tạo phiên đăng nhập cho Supabase bên ngoài; chưa xác nhận đăng nhập Admin hoặc các thao tác quản trị qua giao diện.

## Kiểm thử bắt buộc sau khi duyệt

Tất cả các kiểm thử hành vi dưới đây **chưa chạy**. Chỉ dùng tài khoản và dữ liệu hư cấu, không thao tác thử trên Admin thật duy nhất.

| Kiểm thử | Kết quả phải đạt |
|---|---|
| Manager A, nhân viên cùng phòng A và khác phòng B | Chỉ thấy bản thân/phòng A; không thấy hồ sơ hoặc vai trò phòng B; phòng ban trống không cho đọc đội ngũ |
| Employee gọi RPC phân quyền thành Admin | Bị từ chối; hồ sơ/vai trò không đổi |
| Admin không hoạt động gọi RPC | Bị từ chối kể cả với token còn hiệu lực |
| Phiên trống gọi RPC; ID Auth không tồn tại | Bị từ chối, không tạo hồ sơ rỗng |
| Ghi trực tiếp bằng authenticated/anon vào hai bảng | Thêm/sửa/xóa đều bị từ chối |
| Gọi trực tiếp hàm trigger hoặc gọi RPC bằng service role không có phiên người dùng | Bị từ chối |
| Vô hiệu hóa/gỡ/chuyển vai trò của Admin cuối cùng | Bị từ chối; Admin đang hoạt động vẫn còn |
| Xóa hồ sơ hoặc xóa Auth user và cascade của Admin | Giao dịch bị hủy; Auth, hồ sơ, vai trò và lịch sử còn nguyên |
| Hai kết nối đồng thời vô hiệu hóa hai Admin đang hoạt động | Một thao tác thành công, thao tác còn lại bị từ chối; còn ít nhất 1 Admin |
| Hai kết nối đồng thời gỡ vai trò hai Admin | Không thể gỡ cả hai; còn ít nhất 1 Admin |
| Giao dịch giữ ảnh chụp cũ | Thay đổi tổ chức bị từ chối theo quy tắc READ COMMITTED |
| Cập nhật hồ sơ rồi gỡ vai trò Admin cuối cùng | Cả hồ sơ/vai trò quay về trạng thái cũ; không có nhật ký ghi một phần |
| Cập nhật hợp lệ và đọc lại | Hồ sơ và toàn bộ vai trò mới đọc lại được, dữ liệu kinh doanh cũ không đổi |
| Bootstrap tin cậy trên môi trường thử nghiệm không có Admin | Service role thêm hồ sơ/vai trò đầu tiên; người dùng không có cùng quyền |

## SQL đầy đủ để phê duyệt

```sql
-- PHASE 05A: proposed only; DO NOT EXECUTE before explicit approval.
-- Keep the existing 19 tables. Normal employee writes use the authenticated RPC.
BEGIN;

-- Fail rather than silently leaving an unknown permissive policy in place.
DO $preflight$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_policies
    WHERE schemaname = 'public' AND tablename IN ('profiles', 'user_roles')
      AND policyname NOT IN (
        'Active users can view profiles', 'Admins can manage profiles',
        'Active users can view own roles', 'Organization scoped profile reads',
        'Organization scoped role reads'
      )
  ) THEN
    RAISE EXCEPTION 'UNREVIEWED_ORGANIZATION_POLICY';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_trigger t
    JOIN pg_catalog.pg_class c ON c.oid = t.tgrelid
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'profiles'
      AND t.tgname = 'trg_profiles_no_delete' AND t.tgenabled = 'O'
      AND t.tgfoid = 'public.prevent_hard_delete()'::pg_catalog.regprocedure
      AND (t.tgtype::integer & 11) = 11
  ) THEN
    RAISE EXCEPTION 'PROFILE_DELETE_GUARD_MISSING';
  END IF;
END
$preflight$;

-- Existing predicates already reference fully qualified application tables.
ALTER FUNCTION public.has_role(uuid, public.app_role) SET search_path = pg_catalog;
ALTER FUNCTION public.is_active_user(uuid) SET search_path = pg_catalog;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_active_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_user(uuid) TO authenticated, service_role;

-- No existing department-authorization helper was found.
-- Scope managers to their own assigned department; NULL departments never match.
CREATE OR REPLACE FUNCTION public.manager_can_read_profile(_profile_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT auth.uid() IS NOT NULL AND _profile_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.profiles AS manager_profile
    JOIN public.user_roles AS manager_role
      ON manager_role.user_id = manager_profile.id AND manager_role.role = 'manager'
    JOIN public.profiles AS target_profile
      ON target_profile.department_id = manager_profile.department_id
    WHERE manager_profile.id = auth.uid()
      AND manager_profile.is_active IS TRUE
      AND manager_profile.department_id IS NOT NULL
      AND target_profile.id = _profile_id
  )
$function$;
REVOKE ALL ON FUNCTION public.manager_can_read_profile(uuid) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.manager_can_read_profile(uuid) TO authenticated;

DROP POLICY IF EXISTS "Active users can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can manage profiles" ON public.profiles;
DROP POLICY IF EXISTS "Organization scoped profile reads" ON public.profiles;
CREATE POLICY "Organization scoped profile reads" ON public.profiles
FOR SELECT TO authenticated
USING (
  auth.uid() IS NOT NULL
  AND public.is_active_user(auth.uid()) IS TRUE
  AND (
    id = auth.uid()
    OR public.has_role(auth.uid(), 'admin') IS TRUE
    OR public.manager_can_read_profile(id) IS TRUE
  )
);

DROP POLICY IF EXISTS "Active users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Organization scoped role reads" ON public.user_roles;
CREATE POLICY "Organization scoped role reads" ON public.user_roles
FOR SELECT TO authenticated
USING (
  auth.uid() IS NOT NULL
  AND public.is_active_user(auth.uid()) IS TRUE
  AND (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin') IS TRUE
    OR public.manager_can_read_profile(user_id) IS TRUE
  )
);

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.profiles, public.user_roles FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON public.profiles, public.user_roles FROM PUBLIC, anon;
GRANT SELECT ON public.profiles, public.user_roles TO authenticated;
-- Preserve trusted server-only initial provisioning. Not an employee-edit API.
-- Service-role credentials must never reach the browser.
REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.profiles, public.user_roles FROM service_role;
GRANT SELECT, INSERT ON public.profiles, public.user_roles TO service_role;

-- Serialize before row locks, including privileged bootstrap INSERTs.
-- Invoker trigger: does not grant access or query private tables.
CREATE OR REPLACE FUNCTION public.serialize_organization_writes()
RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path = pg_catalog
AS $function$
BEGIN
  -- READ COMMITTED gives each volatile trigger/RPC query a fresh snapshot after
  -- the lock wait. Reject stale-snapshot isolation rather than risking write skew.
  IF pg_catalog.current_setting('transaction_isolation') <> 'read committed' THEN
    RAISE EXCEPTION 'ORGANIZATION_WRITES_REQUIRE_READ_COMMITTED';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(706005::bigint);
  RETURN NULL;
END
$function$;
REVOKE ALL ON FUNCTION public.serialize_organization_writes()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_last_active_admin()
RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  affected uuid;
  removes_admin boolean := false;
BEGIN
  IF pg_catalog.current_setting('transaction_isolation') <> 'read committed' THEN
    RAISE EXCEPTION 'ORGANIZATION_WRITES_REQUIRE_READ_COMMITTED';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(706005::bigint);

  IF TG_TABLE_NAME = 'profiles' THEN
    affected := OLD.id;
    IF TG_OP = 'DELETE' THEN
      removes_admin := OLD.is_active IS TRUE;
    ELSE
      removes_admin := OLD.is_active IS TRUE
        AND (NEW.is_active IS NOT TRUE OR NEW.id IS DISTINCT FROM OLD.id);
    END IF;
    removes_admin := removes_admin AND EXISTS (
      SELECT 1 FROM public.user_roles AS r
      WHERE r.user_id = affected AND r.role = 'admin'
    );
  ELSE
    affected := OLD.user_id;
    IF TG_OP = 'DELETE' THEN
      removes_admin := OLD.role = 'admin';
    ELSE
      removes_admin := OLD.role = 'admin'
        AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.user_id IS DISTINCT FROM OLD.user_id);
    END IF;
    removes_admin := removes_admin AND EXISTS (
      SELECT 1 FROM public.profiles AS p WHERE p.id = affected AND p.is_active IS TRUE
    );
  END IF;

  IF removes_admin IS TRUE THEN
    -- Internal trigger is not a provisioning endpoint. Bootstrap INSERTs are
    -- allowed, but a missing caller cannot remove an active administrator.
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'AUTH_CONTEXT_REQUIRED'; END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.profiles AS p
      JOIN public.user_roles AS r ON r.user_id = p.id
      WHERE p.is_active IS TRUE AND r.role = 'admin' AND p.id <> affected
    ) THEN
      RAISE EXCEPTION 'LAST_ACTIVE_ADMIN';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END
$function$;
REVOKE ALL ON FUNCTION public.guard_last_active_admin()
  FROM PUBLIC, anon, authenticated, service_role;

-- Replace only our own trigger names; reuse the existing profile-delete guard.
DROP TRIGGER IF EXISTS trg_organization_serialize_profiles ON public.profiles;
CREATE TRIGGER trg_organization_serialize_profiles
BEFORE INSERT OR UPDATE OR DELETE ON public.profiles
FOR EACH STATEMENT EXECUTE FUNCTION public.serialize_organization_writes();
DROP TRIGGER IF EXISTS trg_organization_serialize_roles ON public.user_roles;
CREATE TRIGGER trg_organization_serialize_roles
BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles
FOR EACH STATEMENT EXECUTE FUNCTION public.serialize_organization_writes();
DROP TRIGGER IF EXISTS trg_profiles_last_admin ON public.profiles;
CREATE TRIGGER trg_profiles_last_admin
BEFORE UPDATE OR DELETE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_last_active_admin();
DROP TRIGGER IF EXISTS trg_roles_last_admin ON public.user_roles;
CREATE TRIGGER trg_roles_last_admin
BEFORE UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.guard_last_active_admin();

-- A deletion of auth.users cascades into profiles; the existing BEFORE DELETE
-- prevent_hard_delete trigger aborts the entire transaction, including cascades.
-- Do not alter auth.users or add a trigger to a Supabase-managed schema.

CREATE OR REPLACE FUNCTION public.admin_save_employee(
  _employee_id uuid, _profile jsonb, _roles public.app_role[]
) RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  caller_id uuid := auth.uid();
  v_department_id uuid;
  employee_active boolean;
BEGIN
  IF caller_id IS NULL THEN RAISE EXCEPTION 'AUTH_CONTEXT_REQUIRED'; END IF;
  IF pg_catalog.current_setting('transaction_isolation') <> 'read committed' THEN
    RAISE EXCEPTION 'ORGANIZATION_WRITES_REQUIRE_READ_COMMITTED';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(706005::bigint);
  IF public.is_active_user(caller_id) IS NOT TRUE
     OR public.has_role(caller_id, 'admin') IS NOT TRUE THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  -- FK alone is insufficient for a clear, controlled validation boundary.
  -- Lock the Auth record against concurrent removal; never return Auth data.
  IF _employee_id IS NULL THEN RAISE EXCEPTION 'INVALID_AUTH_USER'; END IF;
  PERFORM u.id FROM auth.users AS u WHERE u.id = _employee_id FOR KEY SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'INVALID_AUTH_USER'; END IF;

  IF _profile IS NULL OR pg_catalog.jsonb_typeof(_profile) <> 'object' THEN
    RAISE EXCEPTION 'PROFILE_REQUIRED';
  END IF;
  IF COALESCE(pg_catalog.btrim(_profile->>'employee_code'), '') = ''
     OR COALESCE(pg_catalog.btrim(_profile->>'full_name'), '') = ''
     OR COALESCE(pg_catalog.btrim(_profile->>'initials'), '') = '' THEN
    RAISE EXCEPTION 'PROFILE_REQUIRED';
  END IF;
  IF _roles IS NULL OR pg_catalog.cardinality(_roles) < 1
     OR pg_catalog.cardinality(_roles) > 3
     OR EXISTS (SELECT 1 FROM pg_catalog.unnest(_roles) AS r(role) WHERE r.role IS NULL) THEN
    RAISE EXCEPTION 'ROLE_REQUIRED';
  END IF;
  IF NOT (_profile ? 'is_active')
     OR pg_catalog.jsonb_typeof(_profile->'is_active') IS DISTINCT FROM 'boolean' THEN
    RAISE EXCEPTION 'ACTIVE_STATUS_REQUIRED';
  END IF;
  employee_active := (_profile->>'is_active')::boolean;
  v_department_id := NULLIF(_profile->>'department_id', '')::uuid;
  IF v_department_id IS NOT NULL THEN
    -- Retain an existing historical department, but do not newly assign an
    -- employee to an inactive department.
    PERFORM d.id FROM public.departments AS d
    WHERE d.id = v_department_id
      AND (d.is_active IS TRUE OR EXISTS (
        SELECT 1 FROM public.profiles AS p
        WHERE p.id = _employee_id AND p.department_id = v_department_id
      )) FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'DEPARTMENT_INVALID_OR_INACTIVE'; END IF;
  END IF;

  INSERT INTO public.profiles AS existing_profile (
    id, employee_code, full_name, initials, department_id,
    job_title, is_active, deactivated_at
  ) VALUES (
    _employee_id, pg_catalog.btrim(_profile->>'employee_code'),
    pg_catalog.btrim(_profile->>'full_name'), pg_catalog.btrim(_profile->>'initials'),
    v_department_id, COALESCE(pg_catalog.btrim(_profile->>'job_title'), ''),
    employee_active, CASE WHEN employee_active THEN NULL ELSE pg_catalog.now() END
  ) ON CONFLICT (id) DO UPDATE SET
    employee_code = EXCLUDED.employee_code,
    full_name = EXCLUDED.full_name,
    initials = EXCLUDED.initials,
    department_id = EXCLUDED.department_id,
    job_title = EXCLUDED.job_title,
    is_active = EXCLUDED.is_active,
    deactivated_at = CASE WHEN EXCLUDED.is_active THEN NULL
      ELSE COALESCE(existing_profile.deactivated_at, pg_catalog.now()) END;

  INSERT INTO public.user_roles (user_id, role)
  SELECT _employee_id, r.role FROM pg_catalog.unnest(_roles) AS r(role)
  GROUP BY r.role ON CONFLICT (user_id, role) DO NOTHING;
  DELETE FROM public.user_roles AS r
  WHERE r.user_id = _employee_id AND NOT (r.role = ANY(_roles));
  RETURN _employee_id;
END
$function$;
REVOKE ALL ON FUNCTION public.admin_save_employee(uuid, jsonb, public.app_role[])
  FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.admin_save_employee(uuid, jsonb, public.app_role[])
  TO authenticated;
COMMIT;

```
