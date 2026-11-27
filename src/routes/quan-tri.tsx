import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, Users, Sliders, CalendarClock, FileClock } from "lucide-react";
import { useAuth } from "@/features/salestrack/auth";
import { PageHeading, pageHead } from "@/features/salestrack/common";

export const Route = createFileRoute("/quan-tri")({
  head: () =>
    pageHead(
      "Quản trị hệ thống",
      "Trung tâm quản trị cấu hình chỉ tiêu, phân quyền, mẫu KPI và nhật ký kiểm toán SalesTrack.",
    ),
  component: AdminFoundationPage,
});

function AdminFoundationPage() {
  const auth = useAuth();

  if (!auth.hasRole("admin")) {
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

  const modules = [
    { icon: Users, title: "Phòng ban & Nhân sự", desc: "Quản lý phòng ban, hồ sơ nhân viên và phân quyền vai trò." },
    { icon: Sliders, title: "Chỉ tiêu động & Mẫu KPI", desc: "Cấu hình phiên bản chỉ tiêu, chế độ nhập liệu và trọng số KPI 100%." },
    { icon: CalendarClock, title: "Kỳ báo cáo & Chỉ tiêu", desc: "Giao chỉ tiêu đa kỳ và khóa/mở khóa kỳ báo cáo tháng." },
    { icon: FileClock, title: "Nhật ký kiểm toán", desc: "Tra cứu lịch sử thay đổi dữ liệu và cấu hình bất biến." },
  ];

  return (
    <>
      <PageHeading
        title="Trung tâm quản trị hệ thống"
        subtitle="Nền tảng phân quyền Admin đã sẵn sàng · Các phân hệ cấu hình sẽ được kích hoạt ở giai đoạn tiếp theo"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {modules.map((m) => (
          <section key={m.title} className="panel p-5">
            <div className="flex items-center gap-3 mb-2">
              <m.icon size={18} className="text-primary shrink-0" />
              <h2 className="text-sm font-semibold text-foreground">{m.title}</h2>
            </div>
            <p className="text-xs text-muted-foreground">{m.desc}</p>
          </section>
        ))}
      </div>
    </>
  );
}