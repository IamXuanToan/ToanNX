"use client";

import { useTableState } from "@/shares/hooks/use-table-state";

import { useBulkActions } from "@/shares/hooks/use-bulk-actions";
import { notificationKeys } from "../../../constants/query-keys";
import { announcementService } from "../../../services/announcement.service";
import { useAnnouncements } from "../../../hooks/use-announcements";
import { useDeleteAnnouncement } from "../../../hooks/use-delete-announcement";
import type { SystemAnnouncement } from "../../../types/notification.types";

/**
 * Ghép bộ lọc, dữ liệu, phân trang và các thao tác của bảng thông báo chung.
 *
 * @returns State bảng thông báo hệ thống + thu hồi.
 */
export function useAnnouncementTable() {
  const table = useTableState({ ordering: "-created_at" });
  const query = useAnnouncements(table.filters);
  const remove = useDeleteAnnouncement();
  const bulk = useBulkActions<SystemAnnouncement>({
    service: announcementService,
    invalidate: [notificationKeys.all],
  });
  return {
    bulkDelete: bulk.bulkDelete,
    table,
    query,
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    remove: (row: SystemAnnouncement) => remove.mutateAsync(row.id),
  };
}
