import { createFileRoute } from "@tanstack/react-router";
import { KPIView } from "@/features/salestrack/kpi";
import { pageHead } from "@/features/salestrack/common";
export const Route = createFileRoute("/kpi")({
  head: () =>
    pageHead("Quản lý KPI", "Quản lý chỉ tiêu tháng, trọng số và kết quả KPI của nhân viên."),
  component: KPIView,
});
