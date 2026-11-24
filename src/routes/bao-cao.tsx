import { createFileRoute } from "@tanstack/react-router";
import { ReportsView } from "@/features/salestrack/reports";
import { pageHead } from "@/features/salestrack/common";
export const Route = createFileRoute("/bao-cao")({
  head: () =>
    pageHead(
      "Báo cáo kinh doanh",
      "Tổng hợp kết quả kinh doanh theo ngày, tuần, tháng và xuất Excel.",
    ),
  component: ReportsView,
});
