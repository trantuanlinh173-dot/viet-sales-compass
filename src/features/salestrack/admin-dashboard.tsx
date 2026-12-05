import { Users, Building2, ShieldCheck, UserCheck, UserX, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AdminDepartment, AdminEmployee } from "./admin-api";

export function AdminDashboardView({
  employees,
  departments,
  onSwitchTab,
}: {
  employees: AdminEmployee[];
  departments: AdminDepartment[];
  onSwitchTab: (tab: "employees" | "departments") => void;
}) {
  const activeEmployees = employees.filter((e) => e.is_active);
  const inactiveEmployees = employees.filter((e) => !e.is_active);
  const activeDepts = departments.filter((d) => d.is_active);
  const activeAdmins = activeEmployees.filter((e) => e.roles.includes("admin"));
  const activeManagers = activeEmployees.filter((e) => e.roles.includes("manager"));
  const activeStaff = activeEmployees.filter((e) => e.roles.includes("employee"));

  const cards = [
    {
      label: "Tổng nhân sự",
      value: employees.length,
      sub: `${activeEmployees.length} đang hoạt động · ${inactiveEmployees.length} ngưng`,
      icon: Users,
    },
    {
      label: "Phòng ban hoạt động",
      value: activeDepts.length,
      sub: `Tổng ${departments.length} phòng ban`,
      icon: Building2,
    },
    {
      label: "Quản trị viên hoạt động",
      value: activeAdmins.length,
      sub: "Được bảo vệ tối thiểu 1 Admin",
      icon: ShieldCheck,
    },
    {
      label: "Quản lý / Chuyên viên",
      value: `${activeManagers.length} / ${activeStaff.length}`,
      sub: "Đang hoạt động theo vai trò",
      icon: UserCheck,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c) => (
          <section key={c.label} className="panel p-4">
            <div className="flex items-center justify-between gap-2 text-muted-foreground">
              <span className="text-xs font-medium">{c.label}</span>
              <c.icon size={16} className="text-primary shrink-0" />
            </div>
            <p className="text-2xl font-bold text-foreground mt-2">{c.value}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{c.sub}</p>
          </section>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="panel p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Quản lý nhân sự & vai trò</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Cấp tài khoản mới, phân quyền vai trò, kích hoạt/ngưng hoạt động và đặt lại mật khẩu.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onSwitchTab("employees")}>
              Mở <ArrowRight size={14} />
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-xs">
            <div>
              <span className="text-muted-foreground">Quản trị viên</span>
              <p className="font-semibold text-foreground mt-0.5">{activeAdmins.length}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Quản lý nhóm</span>
              <p className="font-semibold text-foreground mt-0.5">{activeManagers.length}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Chuyên viên KD</span>
              <p className="font-semibold text-foreground mt-0.5">{activeStaff.length}</p>
            </div>
          </div>
        </section>

        <section className="panel p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Cơ cấu phòng ban</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tạo mới, cập nhật và ngưng hoạt động phòng ban mà không làm mất dữ liệu lịch sử.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => onSwitchTab("departments")}>
              Mở <ArrowRight size={14} />
            </Button>
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
            <UserX size={14} className="shrink-0" />
            <span>
              Tài khoản ngưng hoạt động bị chặn truy cập ngay lập tức nhưng vẫn giữ nguyên lịch sử
              báo cáo.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}