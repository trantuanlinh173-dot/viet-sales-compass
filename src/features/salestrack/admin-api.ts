import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];

export interface AdminDepartment {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminEmployee {
  id: string;
  employee_code: string;
  full_name: string;
  initials: string;
  department_id: string | null;
  department_name: string | null;
  job_title: string;
  avatar_color: number;
  is_active: boolean;
  deactivated_at: string | null;
  roles: AppRole[];
  email: string | null;
}

export function mapAdminError(message: string): string {
  if (message.includes("LAST_ACTIVE_ADMIN_PROTECTED") || message.includes("last active admin")) {
    return "Không thể thực hiện: Hệ thống phải luôn có ít nhất 1 Quản trị viên đang hoạt động.";
  }
  if (message.includes("duplicate key") || message.includes("profiles_employee_code_key")) {
    return "Mã nhân viên hoặc mã phòng ban đã tồn tại. Vui lòng chọn mã khác.";
  }
  if (message.includes("INACTIVE_DEPARTMENT") || message.includes("inactive department")) {
    return "Không thể gán nhân viên vào phòng ban đang ngưng hoạt động.";
  }
  if (message.includes("FORBIDDEN") || message.includes("permission denied")) {
    return "Bạn không có quyền thực hiện thao tác quản trị này.";
  }
  return message;
}

export async function fetchAdminOrganization(
  emailsById: Record<string, string> = {},
): Promise<{ departments: AdminDepartment[]; employees: AdminEmployee[] }> {
  const [deptRes, profRes, rolesRes] = await Promise.all([
    supabase
      .from("departments")
      .select("id, code, name, is_active, created_at, updated_at")
      .order("code"),
    supabase
      .from("profiles")
      .select(
        "id, employee_code, full_name, initials, department_id, job_title, avatar_color, is_active, deactivated_at",
      )
      .order("employee_code"),
    supabase.from("user_roles").select("user_id, role"),
  ]);

  if (deptRes.error) throw new Error(mapAdminError(deptRes.error.message));
  if (profRes.error) throw new Error(mapAdminError(profRes.error.message));
  if (rolesRes.error) throw new Error(mapAdminError(rolesRes.error.message));

  const departments = deptRes.data ?? [];
  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const rolesMap = new Map<string, AppRole[]>();

  for (const r of rolesRes.data ?? []) {
    const list = rolesMap.get(r.user_id) ?? [];
    list.push(r.role);
    rolesMap.set(r.user_id, list);
  }

  const employees: AdminEmployee[] = (profRes.data ?? []).map((p) => ({
    ...p,
    department_name: p.department_id ? (deptMap.get(p.department_id) ?? null) : null,
    roles: rolesMap.get(p.id) ?? [],
    email: emailsById[p.id] ?? null,
  }));

  return { departments, employees };
}

export async function saveEmployeeAdmin(
  employeeId: string,
  profile: {
    employee_code: string;
    full_name: string;
    initials: string;
    department_id: string | null;
    job_title: string;
    avatar_color: number;
    is_active: boolean;
  },
  roles: AppRole[],
): Promise<void> {
  const { error } = await supabase.rpc("admin_save_employee", {
    _employee_id: employeeId,
    _profile: profile as unknown as Json,
    _roles: roles,
  });
  if (error) throw new Error(mapAdminError(error.message));
}

export async function createDepartmentAdmin(code: string, name: string): Promise<void> {
  const { error } = await supabase
    .from("departments")
    .insert({ code: code.trim().toUpperCase(), name: name.trim(), is_active: true });
  if (error) throw new Error(mapAdminError(error.message));
}

export async function updateDepartmentAdmin(
  id: string,
  patch: { code?: string; name?: string; is_active?: boolean },
): Promise<void> {
  const payload: { code?: string; name?: string; is_active?: boolean } = {};
  if (patch.code !== undefined) payload.code = patch.code.trim().toUpperCase();
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.is_active !== undefined) payload.is_active = patch.is_active;
  const { error } = await supabase.from("departments").update(payload).eq("id", id);
  if (error) throw new Error(mapAdminError(error.message));
}