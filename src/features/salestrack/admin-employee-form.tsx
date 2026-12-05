import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { adminProvisionEmployee } from "./admin.functions";
import {
  saveEmployeeAdmin,
  type AdminDepartment,
  type AdminEmployee,
  type AppRole,
} from "./admin-api";
import { roleLabel } from "./auth";

const ALL_ROLES: AppRole[] = ["admin", "manager", "employee"];

export function AdminEmployeeForm({
  employee,
  departments,
  isLastActiveAdmin,
  onClose,
  onSaved,
}: {
  employee: AdminEmployee | null;
  departments: AdminDepartment[];
  isLastActiveAdmin: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const provisionFn = useServerFn(adminProvisionEmployee);
  const [email, setEmail] = useState(employee?.email ?? "");
  const [code, setCode] = useState(employee?.employee_code ?? "");
  const [fullName, setFullName] = useState(employee?.full_name ?? "");
  const [initials, setInitials] = useState(employee?.initials ?? "");
  const [deptId, setDeptId] = useState<string>(employee?.department_id ?? "");
  const [jobTitle, setJobTitle] = useState(employee?.job_title ?? "Chuyên viên QHKH");
  const [avatarColor, setAvatarColor] = useState<number>(employee?.avatar_color ?? 1);
  const [isActive, setIsActive] = useState<boolean>(employee?.is_active ?? true);
  const [roles, setRoles] = useState<AppRole[]>(employee?.roles.length ? employee.roles : ["employee"]);
  const [saving, setSaving] = useState(false);
  const [recoveryLink, setRecoveryLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectableDepts = departments.filter(
    (d) => d.is_active || (employee && d.id === employee.department_id),
  );

  function toggleRole(role: AppRole) {
    setRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (roles.length === 0) {
      toast.error("Phải chọn ít nhất một vai trò cho nhân viên.");
      return;
    }
    if (isLastActiveAdmin && (!isActive || !roles.includes("admin"))) {
      toast.error("Không thể ngưng hoạt động hoặc gỡ vai trò Admin của Quản trị viên hoạt động cuối cùng.");
      return;
    }
    setSaving(true);
    try {
      const cleanInitials =
        initials.trim().toUpperCase() ||
        fullName
          .trim()
          .split(/\s+/)
          .slice(-2)
          .map((w) => w[0] ?? "")
          .join("")
          .toUpperCase();

      if (employee) {
        await saveEmployeeAdmin(
          employee.id,
          {
            employee_code: code.trim().toUpperCase(),
            full_name: fullName.trim(),
            initials: cleanInitials,
            department_id: deptId || null,
            job_title: jobTitle.trim(),
            avatar_color: avatarColor,
            is_active: isActive,
          },
          roles,
        );
        toast.success(`Đã cập nhật hồ sơ và vai trò của ${fullName.trim()}.`);
        await onSaved();
        onClose();
      } else {
        const redirectTo = `${window.location.origin}/reset-password`;
        const res = await provisionFn({
          data: {
            email: email.trim(),
            employee_code: code.trim().toUpperCase(),
            full_name: fullName.trim(),
            initials: cleanInitials,
            department_id: deptId || null,
            job_title: jobTitle.trim(),
            avatar_color: avatarColor,
            roles,
            redirectTo,
          },
        });
        toast.success(`Đã cấp tài khoản cho ${fullName.trim()}.`);
        await onSaved();
        if (res.recoveryLink) {
          setRecoveryLink(res.recoveryLink);
        } else {
          onClose();
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể lưu nhân viên.");
    } finally {
      setSaving(false);
    }
  }

  if (recoveryLink) {
    return (
      <section className="panel p-5 space-y-3">
        <h2 className="text-sm font-semibold text-foreground">
          Đã cấp tài khoản thành công cho {fullName}
        </h2>
        <p className="text-xs text-muted-foreground">
          Sao chép liên kết thiết lập mật khẩu dùng một lần bên dưới và gửi an toàn cho nhân viên
          ({email}). Liên kết dẫn trực tiếp tới trang đặt mật khẩu mới.
        </p>
        <div className="flex gap-2 items-center">
          <input
            readOnly
            value={recoveryLink}
            className="flex-1 px-3 py-2 text-xs font-mono rounded-md border border-input bg-muted/40"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(recoveryLink);
              setCopied(true);
              toast.success("Đã sao chép liên kết thiết lập mật khẩu.");
            }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Đã chép" : "Sao chép"}
          </Button>
        </div>
        <div className="flex justify-end">
          <Button size="sm" onClick={onClose}>
            Hoàn tất
          </Button>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="panel p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">
          {employee ? `Chỉnh sửa nhân sự: ${employee.full_name}` : "Cấp tài khoản nhân sự mới"}
        </h2>
        {isLastActiveAdmin && (
          <span className="text-[11px] text-primary font-medium">
            Quản trị viên hoạt động cuối cùng (được bảo vệ)
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {!employee && (
          <label className="block">
            <span className="font-medium text-foreground">Email đăng nhập *</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten.nv@nganhang.vn"
              className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background"
            />
          </label>
        )}
        <label className="block">
          <span className="font-medium text-foreground">Mã nhân viên *</span>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="VD: NV009"
            className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background"
          />
        </label>
        <label className="block">
          <span className="font-medium text-foreground">Họ và tên *</span>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="VD: Nguyễn Minh Anh"
            className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background"
          />
        </label>
        <label className="block">
          <span className="font-medium text-foreground">Ký hiệu viết tắt</span>
          <input
            value={initials}
            maxLength={4}
            onChange={(e) => setInitials(e.target.value)}
            placeholder="VD: MA"
            className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background"
          />
        </label>
        <label className="block">
          <span className="font-medium text-foreground">Phòng ban</span>
          <select
            value={deptId}
            onChange={(e) => setDeptId(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background"
          >
            <option value="">— Chưa gán phòng ban —</option>
            {selectableDepts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} · {d.name}
                {!d.is_active ? " (Ngưng hoạt động)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-medium text-foreground">Chức danh *</span>
          <input
            required
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background"
          />
        </label>
        <label className="block">
          <span className="font-medium text-foreground">Màu đại diện (1–6)</span>
          <select
            value={avatarColor}
            onChange={(e) => setAvatarColor(Number(e.target.value))}
            className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                Màu {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border text-xs">
        <div>
          <span className="font-medium text-foreground block mb-1.5">Vai trò phân quyền *</span>
          <div className="flex flex-wrap gap-3">
            {ALL_ROLES.map((r) => (
              <label key={r} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={roles.includes(r)}
                  disabled={isLastActiveAdmin && r === "admin"}
                  onChange={() => toggleRole(r)}
                />
                <span>{roleLabel(r)}</span>
              </label>
            ))}
          </div>
        </div>

        {employee && (
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              disabled={isLastActiveAdmin}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <span className="font-medium text-foreground">Tài khoản đang hoạt động</span>
          </label>
        )}
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? "Đang lưu..." : employee ? "Lưu thay đổi" : "Cấp tài khoản"}
        </Button>
      </div>
    </form>
  );
}