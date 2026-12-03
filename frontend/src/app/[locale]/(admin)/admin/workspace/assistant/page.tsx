import { AssistantAdminView } from "@/modules/workspace/views/assistant/assistant-admin-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.nav.assistantConfig`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.nav.assistantConfig",
});

/**
 * Trang Admin quản trị Chatbot AI dùng chung toàn hệ thống.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminWorkspaceAssistantPage() {
  return <AssistantAdminView />;
}
