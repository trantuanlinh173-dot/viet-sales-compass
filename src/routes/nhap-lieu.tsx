import { createFileRoute } from "@tanstack/react-router";
import { SalesEntry } from "@/features/salestrack/entry";
import { pageHead } from "@/features/salestrack/common";
export const Route = createFileRoute("/nhap-lieu")({
  head: () =>
    pageHead("Nhập liệu kinh doanh", "Ghi nhận kết quả bán hàng hằng ngày của đội ngũ ngân hàng."),
  component: SalesEntry,
});
