import { NovelDetailView } from "@/modules/novel/views/novel/novel-detail-view";

/**
 * Hợp đồng dữ liệu và callback cấu hình cho trang tùy chỉnh.
 */
type PageProps = {
  params: Promise<{ slug: string }>;
};

/**
 * Ghép View `NovelDetailView` với tham số route của trang.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function NovelDetailPage({ params }: PageProps) {
  const { slug } = await params;
  return <NovelDetailView slug={slug} />;
}
