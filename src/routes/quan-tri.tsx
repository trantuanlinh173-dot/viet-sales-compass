import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, Users, Building2, LayoutDashboard, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/salestrack/auth";
import { PageHeading, pageHead } from "@/features/salestrack/common";
import {
  fetchAdminOrganization,
  type AdminDepartment,
  type AdminEmployee,
} from "@/features/salestrack/admin-api";
import { adminListAuthEmails } from "@/features/salestrack/admin.functions";
import { AdminDashboardView } from "@/features/salestrack/admin-dashboard";
import { AdminEmployeesView } from "@/features/salestrack/admin-employees";
import { AdminDepartmentsView } from "@/features/salestrack/admin-departments";

export const Route = createFileRoute("/quan-tri")({
  head: () =>
    pageHead(
      "Quản trị hệ thống",
      "Trung tâm quản trị nhân sự, phòng ban, phân quyền vai trò và cấp tài khoản SalesTrack.",
    ),
  component: AdminControlCenterPage,
});

type AdminTab = "dashboard" | "employees" | "departments";

function AdminControlCenterPage() {
  const auth = useAuth();
  const listEmailsFn = useServerFn(adminListAuthEmails);
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [departments, setDepartments] = useState<AdminDepartment[]>([]);
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [loading, setLoading] = useState(true);

  const isAdmin = auth.hasRole("admin");

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const emails = await listEmailsFn().catch(() => ({}) as Record<string, string>);
      const org = await fetchAdminOrganization(emails);
      setDepartments(org.departments);
      setEmployees(org.employees);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể tải dữ liệu quản trị.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, listEmailsFn]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!isAdmin) {
    return (
      <div className="panel p-6 text-center max-w-lg mx-auto mt-10">
        <ShieldCheck size={32} className="mx-auto text-destructive mb-3" />
        <h1 className="text-base font-semibold text-foreground">Không có quyền truy cập</h1>
        <p className="text-xs text-muted-foreground mt-2">
          Khu vực Quản trị hệ thống chỉ dành cho tài khoản có vai trò Quản trị viên (Admin).
        </p>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Tổng quan", icon: LayoutDashboard },
    { id: "employees", label: `Nhân sự & Vai trò (${employees.length})`, icon: Users },
    { id: "departments", label: `Phòng ban (${departments.length})`, icon: Building2 },
  ];

  return (
    <>
      <PageHeading
        title="Trung tâm quản trị hệ thống"
        subtitle="Quản lý nhân sự, phòng ban, phân quyền vai trò và cấp tài khoản trực tiếp trên cơ sở dữ liệu"
      >
        <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Làm mới
        </Button>
      </PageHeading>

      <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Phân hệ quản trị">
        {tabs.map((t) => (
          <Button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            variant={tab === t.id ? "default" : "outline"}
            size="sm"
            onClick={() => setTab(t.id)}
          >
            <t.icon size={15} /> {t.label}
          </Button>
        ))}
      </div>

      {loading && employees.length === 0 ? (
        <div className="panel p-8 text-center text-xs text-muted-foreground">
          Đang tải dữ liệu tổ chức từ hệ thống...
        </div>
      ) : tab === "dashboard" ? (
        <AdminDashboardView
          employees={employees}
          departments={departments}
          onSwitchTab={(next) => setTab(next)}
        />
      ) : tab === "employees" ? (
        <AdminEmployeesView
          employees={employees}
          departments={departments}
          onRefresh={loadData}
        />
      ) : (
        <AdminDepartmentsView
          departments={departments}
          employees={employees}
          onRefresh={loadData}
        />
      )}
    </>
  );
}