/**
 * Giao diện danh mục tiểu thuyết công khai (`/novels` | `/truyen`).
 *
 * Kiểm tra quyền hạn người dùng qua NovelGuard và hiển thị component NovelCatalog.
 */

"use client";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";

import { NovelCatalog } from "../../components/novel/novel-catalog";
import { NovelGuard } from "../../components/novel/novel-guard";
import { NOVEL_PERMISSIONS } from "../../permissions/novel-permission";

/**
 * Giao diện danh mục tiểu thuyết công khai dành cho độc giả.
 *
 * @returns Khối giao diện danh mục được bọc NovelGuard.
 */
export function NovelListView() {
  const canRead = usePermission(NOVEL_PERMISSIONS.read);
  return (
    <NovelGuard>
      {canRead ? (
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
          <NovelCatalog />
        </div>
      ) : (
        <ForbiddenView />
      )}
    </NovelGuard>
  );
}
