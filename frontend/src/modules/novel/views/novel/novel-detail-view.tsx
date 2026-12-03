/**
 * Giao diện chi tiết tiểu thuyết dành cho độc giả (`/novels/[slug]` | `/truyen/[slug]`).
 *
 * Kiểm tra quyền hạn tiểu thuyết qua NovelGuard và hiển thị component NovelDetail.
 */

"use client";

import { NovelDetail } from "../../components/novel/novel-detail";
import { NovelGuard } from "../../components/novel/novel-guard";

/**
 * Giao diện hiển thị chi tiết tiểu thuyết và danh sách chương.
 *
 * @param props - Đối tượng chứa `slug` định danh tiểu thuyết.
 * @param props.slug - Slug công khai dùng để tra cứu tài nguyên.
 * @returns Khối giao diện chi tiết tiểu thuyết được bọc NovelGuard.
 */
export function NovelDetailView({ slug }: { slug: string }) {
  return (
    <NovelGuard>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <NovelDetail slug={slug} />
      </div>
    </NovelGuard>
  );
}
