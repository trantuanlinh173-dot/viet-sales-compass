import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  SquarePen,
  PhoneCall,
  GitBranch,
  Target,
  ChartNoAxesCombined,
  Users,
  ChevronRight,
  Ellipsis,
  ShieldCheck,
  Bell,
  LogOut,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSales } from "./store";
import { useAuth, roleLabel, type AppRole } from "./auth";
import { Avatar } from "./common";

const navItems: Array<{
  to: "/" | "/nhap-lieu" | "/hoat-dong" | "/co-hoi" | "/kpi" | "/bao-cao" | "/nhan-vien" | "/quan-tri";
  label: string;
  icon: typeof LayoutDashboard;
  roles?: AppRole[];
}> = [
  { to: "/", label: "Tổng quan", icon: LayoutDashboard },
  { to: "/nhap-lieu", label: "Nhập liệu kinh doanh", icon: SquarePen },
  { to: "/hoat-dong", label: "Hoạt động bán hàng", icon: PhoneCall },
  { to: "/co-hoi", label: "Cơ hội kinh doanh", icon: GitBranch },
  { to: "/kpi", label: "Quản lý KPI", icon: Target },
  { to: "/bao-cao", label: "Báo cáo", icon: ChartNoAxesCombined },
  { to: "/nhan-vien", label: "Nhân viên", icon: Users, roles: ["manager", "admin"] },
  { to: "/quan-tri", label: "Quản trị hệ thống", icon: Settings, roles: ["admin"] },
];

export function SalesShell({ children }: { children: ReactNode }) {
  const s = useSales();
  const auth = useAuth();
  const navigate = useNavigate();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const [more, setMore] = useState(false);
  const [notifications, setNotifications] = useState(false);

  useEffect(() => {
    if (!auth.loading && !auth.isAuthenticated) {
      void navigate({ to: "/auth", replace: true });
    }
  }, [auth.loading, auth.isAuthenticated, navigate]);

  if (auth.loading || !auth.isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-sm font-medium text-foreground">Đang xác thực phiên đăng nhập...</p>
          <p className="text-xs text-muted-foreground mt-1">Vui lòng chờ trong giây lát.</p>
        </div>
      </div>
    );
  }

  const nav = navItems.filter(
    (item) => !item.roles || item.roles.some((r) => auth.hasRole(r)),
  );
  const current = navItems.find((n) => n.to === path);
  const isForbidden = Boolean(
    current?.roles && !current.roles.some((r) => auth.hasRole(r)),
  );

  const displayName = auth.profile?.full_name ?? auth.user?.email ?? "Tài khoản";
  const displayDept = auth.profile?.department_name ?? "Chưa gán phòng ban";
  const displayRole = roleLabel(auth.primaryRole);
  const avatarEmployee = {
    id: auth.profile?.id ?? "u",
    name: displayName,
    initials: auth.profile?.initials ?? displayName.slice(0, 2).toUpperCase(),
    role: auth.primaryRole === "employee" ? ("employee" as const) : ("manager" as const),
    active: auth.isActive,
    color: auth.profile?.avatar_color ?? 1,
  };

  return (
    <>
      <aside className="app-sidebar">
        <Link to="/" className="brand text-sidebar-foreground no-underline">
          <span className="brand-mark">
            <ChartNoAxesCombined size={23} strokeWidth={2.5} />
          </span>
          SalesTrack<span className="text-primary">.</span>
        </Link>
        <p className="text-sidebar-muted text-[10px] mt-3 ml-1">
          Hiệu suất hôm nay. Thành công ngày mai.
        </p>
        <p className="side-label">Không gian làm việc</p>
        <nav className="side-nav">
          {nav.map((n) => (
            <Link key={n.to} to={n.to}>
              <n.icon size={18} />
              {n.label}
              {n.to === "/nhap-lieu" && (
                <span className="ml-auto text-[9px] text-sidebar-foreground bg-sidebar-active px-1.5 rounded">
                  Mới
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-8 mx-3 border-t border-sidebar-muted/20 pt-5">
          <div className="flex items-center gap-2 text-sidebar-muted text-[11px]">
            <ShieldCheck size={15} /> Không lưu dữ liệu khách hàng
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="flex items-center gap-3">
            <Avatar employee={avatarEmployee} />
            <div className="min-w-0">
              <p className="text-[11px] font-medium truncate">{displayName}</p>
              <p className="text-[10px] text-sidebar-muted mt-0.5 truncate">{displayDept}</p>
              <p className="text-[10px] text-sidebar-muted truncate">{displayRole}</p>
            </div>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="flex items-center gap-3 text-muted-foreground text-xs">
            <span className="desktop-only">Không gian làm việc</span>
            <ChevronRight size={13} className="desktop-only" />
            <span className="text-foreground font-medium">{current?.label ?? "SalesTrack"}</span>
          </div>
          <div className="topbar-right">
            <span className="desktop-only text-[11px] text-muted-foreground">
              {displayName} · {displayRole}
            </span>
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Thông báo"
                title="Thông báo"
                onClick={() => setNotifications(!notifications)}
              >
                <Bell size={18} />
              </Button>
              {notifications && (
                <div className="panel absolute right-0 top-11 z-50 w-64 p-4">
                  <strong className="text-xs">Nhắc báo cáo hôm nay</strong>
                  <p className="text-xs text-muted-foreground mt-2">
                    {s.employees
                      .filter(
                        (e) =>
                          e.active &&
                          !s.reports.some((r) => r.employeeId === e.id && r.date === "2026-11-24"),
                      )
                      .map((e) => e.name)
                      .join(", ") || "Tất cả nhân viên đã báo cáo."}
                  </p>
                </div>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void auth.signOut()}
              className="text-xs"
            >
              <LogOut size={14} />
              <span className="desktop-only">Đăng xuất</span>
            </Button>
            <span className="desktop-only">
              <Avatar employee={avatarEmployee} />
            </span>
          </div>
        </header>
        <main className="workspace">
          {!auth.isActive ? (
            <div role="alert" className="notice error mb-4 text-xs">
              Tài khoản của bạn chưa được kích hoạt hoặc chưa có hồ sơ nhân viên. Vui lòng liên hệ
              quản trị viên để cấp quyền truy cập.
            </div>
          ) : isForbidden ? (
            <div role="alert" className="panel p-6 text-center max-w-lg mx-auto mt-10">
              <ShieldCheck size={32} className="mx-auto text-destructive mb-3" />
              <h1 className="text-base font-semibold text-foreground">Không có quyền truy cập</h1>
              <p className="text-xs text-muted-foreground mt-2">
                Vai trò hiện tại ({displayRole}) không được phép truy cập khu vực này.
              </p>
            </div>
          ) : (
            children
          )}
          <footer className="footer-note">
            <span>© 2026 SalesTrack · Dữ liệu minh họa</span>
            <span>Đơn vị tiền tệ: triệu đồng</span>
          </footer>
        </main>
      </div>
      <nav className="bottom-nav">
        {nav.slice(0, 4).map(
          (n) =>
            n && (
              <Link key={n.to} to={n.to}>
                <n.icon size={20} />
                {n.to === "/nhap-lieu"
                  ? "Nhập liệu"
                  : n.to === "/hoat-dong"
                    ? "Hoạt động"
                    : n.label}
              </Link>
            ),
        )}
        <Button variant="ghost" onClick={() => setMore(!more)} aria-label="Mở thêm mục">
          <Ellipsis size={20} />
          Thêm
        </Button>
      </nav>
      {more && (
        <nav className="mobile-menu">
          {nav.slice(4).map(
            (n) =>
              n && (
                <Link key={n.to} to={n.to} onClick={() => setMore(false)}>
                  <n.icon size={18} />
                  {n.label}
                </Link>
              ),
          )}
        </nav>
      )}
    </>
  );
}
