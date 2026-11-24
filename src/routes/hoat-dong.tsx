import { createFileRoute } from "@tanstack/react-router";
import { Activities } from "@/features/salestrack/activities";
import { pageHead } from "@/features/salestrack/common";
export const Route = createFileRoute("/hoat-dong")({
  head: () =>
    pageHead(
      "Hoạt động bán hàng",
      "Theo dõi cuộc gọi, tư vấn và các hoạt động chăm sóc khách hàng.",
    ),
  component: Activities,
});
