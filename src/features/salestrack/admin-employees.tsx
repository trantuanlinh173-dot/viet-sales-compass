import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Search, Pencil, Power, KeyRound, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { adminTriggerPasswordReset } from "./admin.functions";
import {
  saveEmployeeAdmin,
  type AdminDepartment,
  type AdminEmployee,
  type AppRole,
} from "./admin-api";
import { AdminEmployeeForm } from "./admin-employee-form";
import { roleLabel } from "./auth";

export function AdminEmployeesView({
  employees,
  departments,
  onRefresh,
}: {
  employees: AdminEmployee[];
  departments: AdminDepartment[];
  onRefresh: () => Promise<void>;
}) {
  const resetFn = useServerFn(adminTriggerPasswordReset);
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState<"all" | AppRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [editing, setEditing] = useState<AdminEmployee | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<{ name: string; email: string; link: string } | null>(
    null,
  );
  const [copiedReset, setCopiedReset] = useState(false);

  const activeAdminIds = employees
    .filter((e) => e.is_active && e.roles.includes("admin"))
    .map((e) => e.id);

  const isLastActiveAdmin = (emp: AdminEmployee) =>
    activeAdminIds.length === 1 && activeAdminIds[0] === emp.id;

  const filtered = employees.filter((e) => {
    if (deptFilter !== "all" && (e.department_id ?? "") !== deptFilter) return false;
    if (roleFilter !== "all" && !e.roles.includes(roleFilter)) return false;
    if (statusFilter === "active" && !e.is_active) return false;
    if (statusFilter === "inactive" && e.is_active) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      e.full_name.toLowerCase().includes(q) ||
      e.employee_code.toLowerCase().includes(q) ||
      e.job_title.toLowerCase().includes(q) ||
      (e.email ?? "").toLowerCase().includes(q)
    );
  });

  async function handleToggleActive(emp: AdminEmployee) {
    if (isLastActiveAdmin(emp)) {
      toast.error("Không thể ngưng hoạt động Quản trị viên hoạt động cuối cùng.");
      return;
    }
    setBusyId(emp.id);
    try {
      await saveEmployeeAdmin(
        emp.id,
        {
          employee_code: emp.employee_code,
          full_name: emp.full_name,
          initials: emp.initials,
          department_id: emp.department_id,
          job_title: emp.job_title,
          avatar_color: emp.avatar_color,
          is_active: !emp.is_active,
        },
        emp.roles.length ? emp.roles : ["employee"],
      );
      toast.success(
        emp.is_active ? `Đã ngưng hoạt động tài khoản ${emp.full_name}.` : `Đã kích hoạt lại ${emp.full_name}.`,
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể cập nhật trạng thái nhân sự.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePasswordReset(emp: AdminEmployee) {
    setBusyId(emp.id);
    try {
      const res = await resetFn({
        data: { userId: emp.id, redirectTo: `${window.location.origin}/reset-password` },
      });
      if (res.recoveryLink) {
        setResetResult({ name: emp.full_name, email: res.email, link: res.recoveryLink });
        setCopiedReset(false);
        toast.success(`Đã tạo liên kết đặt lại mật khẩu cho ${emp.full_name}.`);
      } else {
        toast.success(`Đã gửi yêu cầu đặt lại mật khẩu cho ${res.email}.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể tạo liên kết đặt lại mật khẩu.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 flex-1">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                aria-label="Tìm nhân viên"
                placeholder="Tìm tên, mã NV, email..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-input bg-background"
              />
            </div>
            <select
              aria-label="Lọc theo phòng ban"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-md border border-input bg-background"
            >
              <option value="all">Tất cả phòng ban</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} · {d.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Lọc theo vai trò"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as "all" | AppRole)}
              className="px-3 py-2 text-xs rounded-md border border-input bg-background"
            >
              <option value="all">Tất cả vai trò</option>
              <option value="admin">Quản trị viên</option>
              <option value="manager">Quản lý nhóm</option>
              <option value="employee">Chuyên viên kinh doanh</option>
            </select>
            <select
              aria-label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
              className="px-3 py-2 text-xs rounded-md border border-input bg-background"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Ngưng hoạt động</option>
            </select>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setCreating(true);
            }}
          >
            <Plus size={15} /> Cấp tài khoản mới
          </Button>
        </div>
      </section>

      {resetResult && (
        <section className="panel p-4 space-y-2 border-primary/40">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-foreground">
              Liên kết đặt lại mật khẩu: {resetResult.name} ({resetResult.email})
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setResetResult(null)}>
              Đóng
            </Button>
          </div>
          <div className="flex gap-2 items-center">
            <input
              readOnly
              value={resetResult.link}
              className="flex-1 px-3 py-1.5 text-xs font-mono rounded-md border border-input bg-muted/40"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(resetResult.link);
                setCopiedReset(true);
                toast.success("Đã sao chép liên kết đặt lại mật khẩu.");
              }}
            >
              {copiedReset ? <Check size={14} /> : <Copy size={14} />}
              {copiedReset ? "Đã chép" : "Sao chép"}
            </Button>
          </div>
        </section>
      )}

      {(creating || editing) && (
        <AdminEmployeeForm
          employee={editing}
          departments={departments}
          isLastActiveAdmin={editing ? isLastActiveAdmin(editing) : false}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={onRefresh}
        />
      )}

      <section className="panel overflow-hidden">
        <div className="table-wrap">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                <th className="py-2.5 px-4 font-medium">Nhân viên</th>
                <th className="py-2.5 px-4 font-medium">Phòng ban & Chức danh</th>
                <th className="py-2.5 px-4 font-medium">Vai trò</th>
                <th className="py-2.5 px-4 font-medium">Trạng thái</th>
                <th className="py-2.5 px-4 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((emp) => {
                const protectedAdmin = isLastActiveAdmin(emp);
                return (
                  <tr key={emp.id}>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className={`avatar avatar-${emp.avatar_color}`}>{emp.initials}</span>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">{emp.full_name}</p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {emp.employee_code}
                            {emp.email ? ` · ${emp.email}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-foreground">{emp.department_name ?? "Chưa gán"}</p>
                      <p className="text-[11px] text-muted-foreground">{emp.job_title}</p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {emp.roles.map((r) => (
                          <span
                            key={r}
                            className="inline-flex px-2 py-0.5 rounded bg-secondary text-secondary-foreground text-[11px] font-medium"
                          >
                            {roleLabel(r)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          emp.is_active
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {emp.is_active ? "Đang hoạt động" : "Ngưng hoạt động"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === emp.id}
                          onClick={() => {
                            setCreating(false);
                            setEditing(emp);
                          }}
                        >
                          <Pencil size={13} /> Sửa
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === emp.id || protectedAdmin}
                          title={
                            protectedAdmin
                              ? "Không thể ngưng Quản trị viên hoạt động cuối cùng"
                              : undefined
                          }
                          onClick={() => void handleToggleActive(emp)}
                        >
                          <Power size={13} /> {emp.is_active ? "Ngưng" : "Kích hoạt"}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === emp.id}
                          onClick={() => void handlePasswordReset(emp)}
                        >
                          <KeyRound size={13} /> Mật khẩu
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground">
                    Không tìm thấy nhân viên phù hợp với bộ lọc.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}