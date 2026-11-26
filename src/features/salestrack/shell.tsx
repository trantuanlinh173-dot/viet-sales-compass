import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  SquarePen,
  PhoneCall,
  GitBranch,
  Target,
  ChartNoAxesCombined,
  Users,
  ChevronRight,
  ChevronsUpDown,
  FlaskConical,
  Ellipsis,
  ShieldCheck,
  Bell,
  LogIn,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSales } from "./store";
import { useAuth, roleLabel } from "./auth";
import { Avatar } from "./common";
const nav = [
  { to: "/" as const, label: "Tổng quan", icon: LayoutDashboard },
  { to: "/nhap-lieu" as const, label: "Nhập liệu kinh doanh", icon: SquarePen },
  { to: "/hoat-dong" as const, label: "Hoạt động bán hàng", icon: PhoneCall },
  { to: "/co-hoi" as const, label: "Cơ hội kinh doanh", icon: GitBranch },
  { to: "/kpi" as const, label: "Quản lý KPI", icon: Target },
  { to: "/bao-cao" as const, label: "Báo cáo", icon: ChartNoAxesCombined },
  { to: "/nhan-vien" as const, label: "Nhân viên", icon: Users },
];
export function SalesShell({ children }: { children: ReactNode }) {
  const s = useSales();
  const auth = useAuth();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const current = nav.find((n) => n.to === path);
  const [more, setMore] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const user = s.employees.find((e) => e.id === (s.role === "manager" ? "e1" : s.identity));
  const displayName = auth.isAuthenticated
    ? (auth.profile?.full_name ?? auth.user?.email ?? "Tài khoản")
    : (user?.name ?? "Nguyễn Minh Anh");
  const displayRole = auth.isAuthenticated
    ? roleLabel(auth.primaryRole)
    : s.role === "manager"
      ? "Quản lý nhóm"
      : "Chuyên viên kinh doanh";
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
            {user && <Avatar employee={user} />}
            <div className="min-w-0">
              <p className="text-[11px] font-medium truncate">{displayName}</p>
              <p className="text-[10px] text-sidebar-muted mt-1">{displayRole}</p>
            </div>
            <ChevronsUpDown size={14} className="ml-auto shrink-0 text-sidebar-muted" />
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
            <span className="desktop-only text-[11px] text-muted-foreground">24/11/2026</span>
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
            <select
              className="text-[11px]"
              aria-label="Vai trò giả lập"
              value={s.role}
              onChange={(e) => {
                s.setRole(e.target.value === "manager" ? "manager" : "employee");
                s.setEmployeeFilter("all");
              }}
            >
              <option value="manager">Quản lý · giả lập</option>
              <option value="employee">Nhân viên · giả lập</option>
            </select>
            {auth.isAuthenticated ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void auth.signOut()}
                className="text-xs"
              >
                <LogOut size={14} />
                <span className="desktop-only">Đăng xuất</span>
              </Button>
            ) : (
              <Link to="/auth">
                <Button variant="outline" size="sm" className="text-xs">
                  <LogIn size={14} />
                  <span>Đăng nhập</span>
                </Button>
              </Link>
            )}
            {user && (
              <span className="desktop-only">
                <Avatar employee={user} />
              </span>
            )}
          </div>
        </header>
        <div className="demo-banner">
          <FlaskConical size={14} className="shrink-0" />
          <span>
            <strong>BẢN TRẢI NGHIỆM</strong>
            <span className="mx-2">·</span>Dữ liệu hư cấu, vai trò giả lập. Thay đổi chỉ giữ trong
            phiên, tải lại sẽ khôi phục dữ liệu mẫu.
          </span>
        </div>
        <main className="workspace">
          {auth.isAuthenticated && !auth.loading && !auth.isActive && (
            <div role="alert" className="notice error mb-4 text-xs">
              Tài khoản của bạn chưa được kích hoạt hoặc chưa có hồ sơ nhân viên. Vui lòng liên hệ
              quản trị viên để cấp quyền truy cập.
            </div>
          )}
          {s.role === "employee" && (
            <div className="notice flex items-center justify-between gap-3">
              <span>Đang xem với vai trò nhân viên</span>
              <select
                aria-label="Tài khoản nhân viên giả lập"
                value={s.identity}
                onChange={(e) => s.setIdentity(e.target.value)}
              >
                {s.employees
                  .filter((e) => e.active && e.role === "employee")
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
              </select>
            </div>
          )}
          {children}
          <footer className="footer-note">
            <span>© 2026 SalesTrack · Dữ liệu minh họa</span>
            <span>Đơn vị tiền tệ: triệu đồng</span>
          </footer>
        </main>
      </div>
      <nav className="bottom-nav">
        {[nav[0], nav[1], nav[2], nav[5]].map(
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
          {[nav[3], nav[4], nav[6]].map(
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
