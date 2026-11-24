import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/features/salestrack/dashboard";
import { pageHead } from "@/features/salestrack/common";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Tổng quan kinh doanh",
      "Theo dõi hiệu suất kinh doanh, tiến độ KPI và xếp hạng đội ngũ SalesTrack.",
    ),
  component: Dashboard,
});
