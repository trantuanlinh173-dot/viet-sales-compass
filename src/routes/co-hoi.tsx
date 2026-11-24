import { createFileRoute } from "@tanstack/react-router";
import { PipelineView } from "@/features/salestrack/pipeline";
import { pageHead } from "@/features/salestrack/common";
export const Route = createFileRoute("/co-hoi")({
  head: () =>
    pageHead(
      "Cơ hội kinh doanh",
      "Theo dõi ảnh chụp cơ hội kinh doanh theo sản phẩm và giai đoạn.",
    ),
  component: PipelineView,
});
