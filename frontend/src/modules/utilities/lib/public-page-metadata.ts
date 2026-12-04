import type { Metadata } from "next";

import { getPublicSeo } from "../services/public-seo.service";

/**
 * Chỉ sinh thẻ SEO; nội dung trang vẫn tải qua React Query ở Client.
 *
 * @param kind - Loại tài nguyên hoặc biến thể hiển thị.
 * @returns Hàm generateMetadata nhận params route để đọc metadata công khai và dựng tiêu đề, canonical
 * cùng preview.
 */
export function createPublicPageMetadata(kind: "pages" | "short-links") {
  return async ({
    params,
  }: {
    params: Promise<{ slug: string; segment?: string }>;
  }): Promise<Metadata> => {
    const { slug, segment } = await params;
    const data = await getPublicSeo(kind, slug, segment);
    if (!data) return { title: "ToanNX", robots: { index: false, follow: false } };
    const title = `${data.title.replace(/\s*[-·|]\s*ToanNX$/i, "").trim()} - ToanNX`;
    return {
      title: { absolute: title },
      description: data.description,
      alternates: { canonical: data.canonical_url },
      robots: { index: true, follow: true },
      openGraph: {
        type: "website",
        title,
        description: data.description,
        url: data.canonical_url,
      },
      twitter: { card: "summary", title, description: data.description },
    };
  };
}
