"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { isApiError } from "@/shares/lib/api/api-error";
import { useActionLock } from "@/shares/hooks/use-action-lock";

import { useDeleteReminderTopic } from "../../../hooks/use-delete-reminder-topic";
import { useReminderTopicOptions } from "../../../hooks/use-reminder-topic-options";
import { useSaveReminderTopic } from "../../../hooks/use-save-reminder-topic";
import { REMINDER_TOPIC_PERMISSIONS } from "../../../permissions/reminder-topic-permission";
import type { ReminderTopic } from "../../../types/reminder-topic.types";
import { DEFAULT_TOPIC_COLOR } from "../../../constants/reminder-topic";

/**
 * State quản lý chọn nhanh & Dialog CRUD Chủ đề nhắc việc ngay trong form Nhắc việc.
 *
 * @param onSelectTopic - Callback gắn chủ đề vừa tạo/chọn vào form Nhắc việc.
 * @param selectedId - UUID chủ đề đang chọn, dùng để bỏ tham chiếu sau xóa.
 * @returns Danh sách chủ đề dùng chung, state dialog, refetch và CRUD có khóa gửi trùng.
 */
export function useReminderTopicManager(
  onSelectTopic?: (topicId: string) => void,
  selectedId?: string,
) {
  const t = useTranslations("workspace.reminders.topicManager");
  const errorMessage = useApiErrorMessage();
  const runAction = useActionLock();

  const canRead = usePermission(REMINDER_TOPIC_PERMISSIONS.read);
  const canCreate = usePermission(REMINDER_TOPIC_PERMISSIONS.create);
  const canUpdate = usePermission(REMINDER_TOPIC_PERMISSIONS.update);
  const canDelete = usePermission(REMINDER_TOPIC_PERMISSIONS.delete);

  const query = useReminderTopicOptions(canRead);
  const topics = useMemo(() => query.data ?? [], [query.data]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ReminderTopic | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(DEFAULT_TOPIC_COLOR);
  const [formError, setFormError] = useState<string | null>(null);

  const saveMutation = useSaveReminderTopic(editing?.id);
  const deleteMutation = useDeleteReminderTopic();

  /** Bỏ nháp sửa/thêm và lỗi, khôi phục màu mặc định; không gửi API. */
  const resetEditor = () => {
    setEditing(null);
    setName("");
    setColor(DEFAULT_TOPIC_COLOR);
    setFormError(null);
  };

  /** Mở popup tại form thêm sạch, giữ nguyên lựa chọn của form Nhắc việc. */
  const openDialog = () => {
    resetEditor();
    setDialogOpen(true);
  };

  /** Đóng popup và bỏ nháp chưa lưu. */
  const closeDialog = () => {
    setDialogOpen(false);
    resetEditor();
  };

  /**
   * Nạp nháp đúng dòng.
   *
   * @param topic - Chủ đề DB được chọn để sửa.
   */
  const startEdit = (topic: ReminderTopic) => {
    setEditing(topic);
    setName(topic.name);
    setColor(topic.color || DEFAULT_TOPIC_COLOR);
    setFormError(null);
  };

  /**
   * Lưu nháp hợp lệ một lần; lỗi giữ editor và mutation chung chịu toast thành công.
   *
   * @returns Promise hoàn tất xử lý; lỗi API được giữ ở form thay vì rò rejection.
   */
  const submitTopic = () =>
    runAction(async () => {
      if (saveMutation.isPending || (editing ? !canUpdate : !canCreate)) return;
      const trimmed = name.trim();
      if (!trimmed) {
        setFormError(t("nameRequired"));
        return;
      }
      setFormError(null);
      try {
        const saved = await saveMutation.mutateAsync({
          name: trimmed,
          color: /^#[0-9a-fA-F]{6}$/.test(color) ? color : DEFAULT_TOPIC_COLOR,
        });

        if (!editing && onSelectTopic) {
          onSelectTopic(saved.id);
        }
        resetEditor();
      } catch (error) {
        const fieldMsg = isApiError(error) ? error.fieldErrors().name : undefined;
        setFormError(fieldMsg || errorMessage(error));
      }
    });

  const [deletingTopic, setDeletingTopic] = useState<ReminderTopic | null>(null);
  const [deleteError, setDeleteError] = useState("");
  /**
   * Xóa một lần và bỏ đúng FK đang chọn; giữ xác nhận/lỗi để thử lại khi thất bại.
   *
   * @returns Promise xử lý kết quả API, không để rejection thoát sự kiện click.
   */
  const removeTopic = () =>
    runAction(async () => {
      if (deleteMutation.isPending || !deletingTopic || !canDelete) return;
      try {
        await deleteMutation.mutateAsync(deletingTopic.id);
        if (deletingTopic.id === selectedId) onSelectTopic?.("");
        if (editing?.id === deletingTopic.id) resetEditor();
        setDeletingTopic(null);
      } catch (failure) {
        setDeleteError(errorMessage(failure));
      }
    });

  return {
    topics,
    canRead,
    isError: query.isError,
    isLoading: canRead && query.isPending,
    /** Tải lại danh sách chủ đề tại chỗ, giữ nguyên nháp đang nhập. */
    refetch: () => void query.refetch(),
    canCreate,
    canUpdate,
    canDelete,
    dialogOpen,
    setDialogOpen,
    openDialog,
    closeDialog,
    editing,
    name,
    setName,
    color,
    setColor,
    formError,
    isSaving: saveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    resetEditor,
    startEdit,
    submitTopic,
    removeTopic,
    deletingTopic,
    deleteError,
    setDeletingTopic,
    /**
     * Mở xác nhận xóa đúng dòng và bỏ lỗi cũ.
     *
     * @param topic - Chủ đề cần xóa.
     */
    openDelete: (topic: ReminderTopic) => {
      setDeleteError("");
      setDeletingTopic(topic);
    },
  };
}
