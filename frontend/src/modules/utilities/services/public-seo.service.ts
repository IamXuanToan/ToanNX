import { env } from "@/shares/config/env";

/**
 * Dữ liệu gồm `title`, `description`, `canonical_url`, `indexable`, dùng trong phần xử lý tương ứng của module.
 */
type PublicSeo = {
  title: string;
  description: string;
  canonical_url: string;
  indexable: boolean;
};

/**
 * Ngoại lệ SSR chỉ dành cho metadata public, không chuyển tiếp cookie hoặc gọi resolve.
 *
 * @param kind - Loại tài nguyên hoặc biến thể hiển thị.
 * @param slug - Slug công khai dùng để tra cứu tài nguyên.
 * @param segment - Đoạn đường dẫn giữa của trang tùy chỉnh.
 * @returns Dữ liệu PublicSeo đã đọc từ API metadata công khai, hoặc null khi request không thành công.
 */
export async function getPublicSeo(
  kind: "pages" | "short-links",
  slug: string,
  segment?: string,
): Promise<PublicSeo | null> {
  try {
    const path =
      kind === "pages"
        ? `pages/${encodeURIComponent(segment ?? "")}/${encodeURIComponent(slug)}`
        : `short-links/${encodeURIComponent(slug)}`;
    const response = await fetch(`${env.apiBaseUrl}/utilities/public/seo/${path}`, {
      cache: "no-store",
      credentials: "omit",
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const payload: unknown = await response.json();
    if (typeof payload !== "object" || !payload || !("data" in payload)) return null;
    const data = payload.data as Partial<PublicSeo> | null;
    if (
      !data ||
      typeof data.title !== "string" ||
      typeof data.canonical_url !== "string" ||
      typeof data.description !== "string" ||
      data.indexable !== true
    )
      return null;
    if (new URL(data.canonical_url).origin !== new URL(env.siteUrl).origin) return null;
    return data as PublicSeo;
  } catch {
    // Metadata dự phòng không làm gián đoạn tải nội dung ở Client.
    return null;
  }
}
