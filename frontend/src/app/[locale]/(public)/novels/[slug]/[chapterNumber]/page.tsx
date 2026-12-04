import { NovelReaderView } from "@/modules/novel/views/reader/novel-reader-view";

/**
 * Hợp đồng dữ liệu và callback cấu hình cho trang tùy chỉnh.
 */
type PageProps = {
  params: Promise<{ slug: string; chapterNumber: string }>;
};

/**
 * Ghép View `NovelReaderView` với tham số route của trang.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function NovelReaderPage({ params }: PageProps) {
  const { slug, chapterNumber } = await params;
  return <NovelReaderView novelSlug={slug} chapterNumber={chapterNumber} />;
}
