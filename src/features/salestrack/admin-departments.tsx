import { useState } from "react";
import { Plus, Pencil, Search, Power } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  createDepartmentAdmin,
  updateDepartmentAdmin,
  type AdminDepartment,
  type AdminEmployee,
} from "./admin-api";

export function AdminDepartmentsView({
  departments,
  employees,
  onRefresh,
}: {
  departments: AdminDepartment[];
  employees: AdminEmployee[];
  onRefresh: () => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [editing, setEditing] = useState<AdminDepartment | null>(null);
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const countByDept = new Map<string, number>();
  for (const e of employees) {
    if (e.department_id) {
      countByDept.set(e.department_id, (countByDept.get(e.department_id) ?? 0) + 1);
    }
  }

  const filtered = departments.filter((d) => {
    if (statusFilter === "active" && !d.is_active) return false;
    if (statusFilter === "inactive" && d.is_active) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return d.code.toLowerCase().includes(q) || d.name.toLowerCase().includes(q);
  });

  function openCreate() {
    setEditing(null);
    setCode("");
    setName("");
    setCreating(true);
  }

  function openEdit(dept: AdminDepartment) {
    setCreating(false);
    setEditing(dept);
    setCode(dept.code);
    setName(dept.name);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      toast.error("Vui lòng nhập đầy đủ mã và tên phòng ban.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateDepartmentAdmin(editing.id, { code, name });
        toast.success("Đã cập nhật phòng ban.");
        setEditing(null);
      } else {
        await createDepartmentAdmin(code, name);
        toast.success("Đã tạo phòng ban mới.");
        setCreating(false);
      }
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể lưu phòng ban.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(dept: AdminDepartment) {
    setSaving(true);
    try {
      await updateDepartmentAdmin(dept.id, { is_active: !dept.is_active });
      toast.success(
        dept.is_active ? `Đã ngưng hoạt động phòng ${dept.name}.` : `Đã kích hoạt phòng ${dept.name}.`,
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể đổi trạng thái phòng ban.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-2 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                aria-label="Tìm phòng ban"
                placeholder="Tìm theo mã hoặc tên phòng ban..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-input bg-background"
              />
            </div>
            <select
              aria-label="Lọc trạng thái phòng ban"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
              className="px-3 py-2 text-xs rounded-md border border-input bg-background"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Ngưng hoạt động</option>
            </select>
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus size={15} /> Thêm phòng ban
          </Button>
        </div>
      </section>

      {(creating || editing) && (
        <form onSubmit={handleSubmit} className="panel p-5 space-y-3">
          <h2 className="text-sm font-semibold text-foreground">
            {editing ? `Chỉnh sửa phòng ban: ${editing.name}` : "Tạo phòng ban mới"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="font-medium text-foreground">Mã phòng ban</span>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="VD: KHDN"
                className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-foreground">Tên phòng ban</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Khách hàng Doanh nghiệp"
                className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background"
              />
            </label>
          </div>
          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Đang lưu..." : "Lưu phòng ban"}
            </Button>
          </div>
        </form>
      )}

      <section className="panel overflow-hidden">
        <div className="table-wrap">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                <th className="py-2.5 px-4 font-medium">Mã</th>
                <th className="py-2.5 px-4 font-medium">Tên phòng ban</th>
                <th className="py-2.5 px-4 font-medium">Nhân sự</th>
                <th className="py-2.5 px-4 font-medium">Trạng thái</th>
                <th className="py-2.5 px-4 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((dept) => (
                <tr key={dept.id}>
                  <td className="py-3 px-4 font-mono font-semibold text-foreground">{dept.code}</td>
                  <td className="py-3 px-4 font-medium text-foreground">{dept.name}</td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {countByDept.get(dept.id) ?? 0} nhân viên
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        dept.is_active
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {dept.is_active ? "Đang hoạt động" : "Ngưng hoạt động"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(dept)}
                        disabled={saving}
                      >
                        <Pencil size={13} /> Sửa
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void toggleStatus(dept)}
                        disabled={saving}
                      >
                        <Power size={13} /> {dept.is_active ? "Ngưng" : "Kích hoạt"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground">
                    Không tìm thấy phòng ban phù hợp.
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