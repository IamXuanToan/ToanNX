"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState, type FormEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { isApiError } from "@/shares/lib/api/api-error";
import { useActionLock } from "@/shares/hooks/use-action-lock";

import { useClassificationRuleOptions } from "../../../hooks/use-classification-rule-options";
import { useSaveClassificationRule } from "../../../hooks/use-save-classification-rule";
import { useDeleteClassificationRule } from "../../../hooks/use-delete-classification-rule";
import {
  platformRuleSchema,
  type PlatformRuleFormValues,
} from "../../../schemas/classification-rule.schema";
import type {
  ClassificationRule,
  DraftClassificationRule,
} from "../../../types/classification-rule.types";

const EMPTY_FORM: PlatformRuleFormValues = {
  name: "",
  pattern: "",
  priority: "100",
  isActive: true,
};

/**
 * Cấp ID nháp tiếp theo theo chỉ số còn trong danh sách, tránh trùng sau khi xóa dòng giữa.
 *
 * @param items - Các quy tắc nháp chưa lưu DB.
 * @returns ID local dạng draft-N, không phải UUID tài nguyên API.
 */
function nextDraftLocalId(items: DraftClassificationRule[]): string {
  const maxIndex = items.reduce((max, item) => {
    const matched = /^draft-(\d+)$/.exec(item.localId);
    const num = matched ? Number(matched[1]) : 0;
    return num > max ? num : max;
  }, 0);
  return `draft-${maxIndex + 1}`;
}

/** Dòng hiển thị chung cho quy tắc DB và nháp, giữ cờ nguồn để chọn đúng luồng lưu/xóa. */
export type PlatformRuleRow = {
  id: string;
  name: string;
  pattern: string;
  priority: number;
  isActive: boolean;
  isDraft: boolean;
};

/**
 * State cho Popup quản lý Quy tắc phân loại theo Nền tảng:
 * hỗ trợ thêm (`+`), sửa, bật/tắt, kiểm thử regex (`RuleTester`) và xóa
 * cả với Nền tảng đã lưu (gọi API) lẫn Nền tảng đang tạo mới (danh sách nháp đồng bộ khi submit).
 *
 * @param props - Trạng thái dialog, ID nền tảng (nếu đã lưu), danh sách nháp & cờ quyền.
 * @param props.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param props.platformId - Khóa chính nền tảng thu nhập liên quan.
 * @param props.draftRules - Các quy tắc phân loại đang soạn trước khi lưu nền tảng. Mặc định `[]`.
 * @param props.onDraftRulesChange - Callback cho tương tác `onDraftRulesChange`, do component cha cung cấp.
 * @param props.onSaved - Callback: đồng bộ dữ liệu và đóng trạng thái chỉnh sửa sau khi lưu thành công.
 * @returns Danh sách quy tắc, state editor, xác nhận xóa & mutation handlers.
 */
export function usePlatformRulesDialog({
  open,
  platformId,
  draftRules = [],
  onDraftRulesChange,
  onSaved,
}: {
  open: boolean;
  platformId?: string;
  draftRules?: DraftClassificationRule[];
  onDraftRulesChange?: (next: DraftClassificationRule[]) => void;
  onSaved?: () => void;
}) {
  const tValidation = useTranslations("finance.validation");
  const tRules = useTranslations("finance.rules");
  const errorMessage = useApiErrorMessage();
  const runAction = useActionLock();

  const isSavedPlatform = Boolean(platformId);
  const rulesQuery = useClassificationRuleOptions(platformId, open && isSavedPlatform);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlatformRuleRow | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const save = useSaveClassificationRule(editingId ?? undefined);
  const remove = useDeleteClassificationRule();

  const schema = useMemo(() => platformRuleSchema(tValidation), [tValidation]);
  const form = useForm<PlatformRuleFormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_FORM,
  });
  const watchedPattern = useWatch({ control: form.control, name: "pattern" });

  const rules: PlatformRuleRow[] = isSavedPlatform
    ? (rulesQuery.data ?? []).map((item: ClassificationRule) => ({
        id: item.id,
        name: item.name,
        pattern: item.pattern,
        priority: item.priority,
        isActive: item.isActive,
        isDraft: false,
      }))
    : draftRules.map((item) => ({
        id: item.localId,
        name: item.name,
        pattern: item.pattern,
        priority: item.priority,
        isActive: item.isActive,
        isDraft: true,
      }));

  /** Bỏ editor cũ và khởi tạo nháp thêm; giữ danh sách quy tắc của nền tảng. */
  function openCreate() {
    setEditingId(null);
    form.reset(EMPTY_FORM);
    form.clearErrors();
  }

  /**
   * Nạp đúng dòng quy tắc vào form sửa.
   *
   * @param row - Dòng DB hoặc nháp được chọn.
   */
  function openEdit(row: PlatformRuleRow) {
    setEditingId(row.id);
    form.reset({
      name: row.name,
      pattern: row.pattern,
      priority: String(row.priority),
      isActive: row.isActive,
    });
    form.clearErrors();
  }

  /** Bỏ nháp editor và lỗi field, giữ popup danh sách đang mở. */
  function closeEditor() {
    setEditingId(null);
    form.reset(EMPTY_FORM);
    form.clearErrors();
  }

  const onSubmit = form.handleSubmit(async (values) => {
    const priority = Number(values.priority);
    if (!isSavedPlatform) {
      if (editingId) {
        onDraftRulesChange?.(
          draftRules.map((item) =>
            item.localId === editingId
              ? {
                  ...item,
                  name: values.name.trim(),
                  pattern: values.pattern.trim(),
                  priority,
                  isActive: values.isActive,
                }
              : item,
          ),
        );
      } else {
        onDraftRulesChange?.([
          ...draftRules,
          {
            localId: nextDraftLocalId(draftRules),
            name: values.name.trim(),
            pattern: values.pattern.trim(),
            priority,
            isActive: values.isActive,
          },
        ]);
      }
      toast.success(tRules("draftCreatedHint"));
      closeEditor();
      onSaved?.();
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: values.name.trim(),
        platformId,
        pattern: values.pattern.trim(),
        priority,
        isActive: values.isActive,
      };
      await save.mutateAsync(payload);
      closeEditor();
      onSaved?.();
    } catch (error) {
      const PLATFORM_RULE_FIELDS: readonly (keyof PlatformRuleFormValues)[] = [
        "name",
        "pattern",
        "priority",
      ];
      const fields = isApiError(error) ? error.fieldErrors() : {};
      const matched = PLATFORM_RULE_FIELDS.filter((name) => Boolean(fields[name]));
      for (const name of matched) form.setError(name, { message: fields[name] });
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    } finally {
      setIsSaving(false);
    }
  });

  /**
   * Chốt đúng dòng để xác nhận xóa.
   *
   * @param row - Dòng quy tắc nguồn.
   */
  function requestDelete(row: PlatformRuleRow) {
    setDeleteTarget(row);
  }

  /**
   * Xóa nháp local hoặc bản ghi API; lỗi giữ xác nhận để người dùng thử lại.
   *
   * @returns Promise xử lý xong kết quả thao tác; mutation chịu toast của bản ghi DB.
   */
  async function confirmDelete() {
    await runAction(async () => {
      if (!deleteTarget) return;
      if (!isSavedPlatform) {
        try {
          onDraftRulesChange?.(draftRules.filter((item) => item.localId !== deleteTarget.id));
          if (editingId === deleteTarget.id) closeEditor();
          setDeleteTarget(null);
          toast.success(tRules("deletedNotice"));
        } catch (error) {
          toast.error(errorMessage(error));
        }
        return;
      }
      setIsDeleting(true);
      try {
        await remove.mutateAsync(deleteTarget.id);
        if (editingId === deleteTarget.id) closeEditor();
        setDeleteTarget(null);
      } catch {
        // Mutation đã báo lỗi; giữ mục đang xóa để người dùng thử lại.
      } finally {
        setIsDeleting(false);
      }
    });
  }

  return {
    isSavedPlatform,
    rulesQuery,
    rules,
    editingId,
    openCreate,
    openEdit,
    closeEditor,
    form,
    watchedPattern,
    /**
     * Gửi form con và chặn submit lan sang nền tảng đang thêm/sửa.
     *
     * @param event - Sự kiện submit từ form quy tắc.
     * @returns Promise validate và lưu nháp hoặc bản ghi API.
     */
    onSubmit: (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      event?.stopPropagation();
      return runAction(() => onSubmit(event));
    },
    isSaving,
    deleteTarget,
    setDeleteTarget,
    requestDelete,
    confirmDelete,
    isDeleting,
  };
}
