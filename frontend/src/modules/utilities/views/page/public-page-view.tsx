import { PublicPage } from "../../components/page/public-page";
import type { PublicPage as PublicPageData } from "../../types/page.types";

/**
 * Trang công khai `toannx.com/<segment>/<slug>`; bản nháp (chỉ người có quyền thấy) kèm toast nhắc.
 *
 * @param props - Dữ liệu đã tải hoặc segment + slug để tải phía client.
 * @param props.page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
 * @param props.segment - Đoạn đường dẫn giữa của trang tùy chỉnh.
 * @param props.slug - Slug công khai dùng để tra cứu tài nguyên.
 * @returns Trang.
 */
export function PublicPageView({
  page,
  segment,
  slug,
}: {
  page?: PublicPageData | null;
  segment?: string;
  slug?: string;
}) {
  return <PublicPage page={page} segment={segment} slug={slug} showPreviewNotice />;
}
