import { AssistantModelView } from "@/modules/workspace/views/assistant/assistant-model-view";
import { createPageMetadata } from "@/shares/lib/seo";

/** Metadata màn cấu hình model AI, không gọi API dữ liệu từ server. */
export const generateMetadata = createPageMetadata({ title: "workspace.assistantModels.title" });

/**
 * Render View cấu hình model trên Admin.
 * @returns Trang tải danh mục hoàn toàn ở Client.
 */
export default function AssistantModelsPage() {
  return <AssistantModelView />;
}
