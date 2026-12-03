/**
 * Giao diện danh sách tiểu thuyết yêu thích của độc giả (`/novels/favorites` | `/truyen/yeu-thich`).
 *
 * Kiểm tra quyền hạn qua NovelGuard và hiển thị component NovelFavorites.
 */

"use client";

import { NovelFavorites } from "../../components/favorite/novel-favorites";
import { NovelGuard } from "../../components/novel/novel-guard";

/**
 * Giao diện tiểu thuyết yêu thích của người dùng.
 *
 * @returns Khối giao diện tiểu thuyết yêu thích được bọc NovelGuard.
 */
export function NovelFavoritesView() {
  return (
    <NovelGuard>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <NovelFavorites />
      </div>
    </NovelGuard>
  );
}
