"use client";

import { useRouter } from "@/i18n/navigation";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { useBulkActions } from "@/shares/hooks/use-bulk-actions";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { workspaceKeys } from "../../../constants/query-keys";
import { WORKSPACE_ROUTES } from "../../../constants/routes";
import { useDeleteReminder } from "../../../hooks/use-delete-reminder";
import { useReminderTopicOptions } from "../../../hooks/use-reminder-topic-options";
import { useReminders } from "../../../hooks/use-reminders";
import { useWorkspaceOwnerOptions } from "../../../hooks/use-workspace-owner-options";
import { REMINDER_PERMISSIONS } from "../../../permissions/reminder-permission";
import { REMINDER_TOPIC_PERMISSIONS } from "../../../permissions/reminder-topic-permission";
import { reminderService } from "../../../services/reminder.service";
import type { Reminder, ReminderPriority, ReminderRecurrence } from "../../../types/reminder.types";

const FILTER_KEYS = ["priority", "isCompleted", "recurrence", "topic", "owner"] as const;

/**
 * Quản lý thao tác ghi nhắc việc, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns State bảng Nhắc việc cá nhân đồng bộ URL.
 */
export function useReminderTable() {
  const router = useRouter();
  const ownerFilter = useWorkspaceOwnerOptions(REMINDER_PERMISSIONS.manageAll);
  const canReadTopics = usePermission(REMINDER_TOPIC_PERMISSIONS.read);
  const topicsQuery = useReminderTopicOptions(canReadTopics);
  const table = useTableState({ ordering: "due_date", filterKeys: FILTER_KEYS });
  const isCompletedRaw = table.extraFilters.isCompleted;
  const query = useReminders({
    ...table.filters,
    priority: table.getFilterValues("priority") as ReminderPriority[],
    isCompleted: isCompletedRaw === "true" ? true : isCompletedRaw === "false" ? false : undefined,
    recurrence: table.getFilterValues("recurrence") as ReminderRecurrence[],
    topic: table.getFilterValues("topic"),
    owner: ownerFilter.canFilterOwner ? table.extraFilters.owner : undefined,
  });
  const remove = useDeleteReminder();
  const toggleCompleted = useResourceMutation<{ id: string; isCompleted: boolean }, Reminder>({
    /**
     * Thực hiện `reminderService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `isCompleted`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.isCompleted - Trạng thái hoàn thành mới của nhắc việc.
     * @returns Dữ liệu phản hồi của `reminderService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: ({ id, isCompleted }) => reminderService.update(id, { isCompleted }),
    invalidate: [workspaceKeys.all],
  });
  const bulk = useBulkActions<Reminder>({
    service: reminderService,
    invalidate: [workspaceKeys.all],
  });

  return {
    table,
    query,
    topicOptions: (topicsQuery.data ?? []).map((topic) => ({
      value: topic.id,
      label: topic.name,
    })),
    ...ownerFilter,
    /**
     * Đổi trạng thái hoàn thành của nhắc việc được chọn.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     * @param isCompleted - Trạng thái hoàn thành mới của nhắc việc.
     */
    toggleCompleted: (item: Reminder, isCompleted: boolean) =>
      toggleCompleted.mutate({ id: item.id, isCompleted }),
    /**
     * Áp dụng trạng thái hoàn thành cho các nhắc việc được chọn.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param isCompleted - Trạng thái hoàn thành mới của nhắc việc.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetCompleted: (rows: Reminder[], isCompleted: boolean) =>
      bulk.bulkUpdate(rows, { isCompleted }),
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    view: (item: Reminder) => router.push(WORKSPACE_ROUTES.reminderDetail(item.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    edit: (item: Reminder) => router.push(withEditMode(WORKSPACE_ROUTES.reminderDetail(item.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    remove: (item: Reminder) => remove.mutateAsync(item.id),
    bulkDelete: bulk.bulkDelete,
  };
}
