import { createPublicPageMetadata } from "@/modules/utilities/lib/public-page-metadata";

import { ShortLinkLandingView } from "@/modules/utilities/views/short-link/short-link-landing-view";

/**
 * Chế độ kết xuất động của route Next.js để không dùng bản trang tĩnh không phù hợp.
 */
export const dynamic = "force-dynamic";
/**
 * Hàm tạo metadata của trang theo tùy chọn đã khai báo.
 */
export const generateMetadata = createPublicPageMetadata("short-links");

/**
 * `/s/{slug}` hiển thị trang trung gian gọi API công khai phía client qua React Query.
 * Request API hiển thị trực tiếp trên tab Network của trình duyệt để dễ dàng debug.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function ShortLinkPage({ params }: PageProps<"/s/[slug]">) {
  const { slug } = await params;
  return <ShortLinkLandingView slug={slug} />;
}
