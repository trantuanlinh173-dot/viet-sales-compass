import { createFileRoute } from "@tanstack/react-router";
import { EmployeesView } from "@/features/salestrack/employees";
import { pageHead } from "@/features/salestrack/common";
export const Route = createFileRoute("/nhan-vien")({
  head: () =>
    pageHead(
      "Quản lý nhân viên",
      "Quản lý trạng thái, vai trò và chỉ tiêu của đội ngũ SalesTrack.",
    ),
  component: EmployeesView,
});
