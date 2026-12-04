"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";

import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { isApiError } from "@/shares/lib/api/api-error";
import { keysToCamel } from "@/shares/lib/api/case-conversion";
import { useActionLock } from "@/shares/hooks/use-action-lock";

import type { InlineLookupEntry, InlineLookupSelectProps } from "../inline-lookup-select.types";

/**
 * Quản lý nháp và lỗi CRUD danh mục, dùng callback dữ liệu do module cung cấp.
 *
 * @param props - Danh mục, quyền CRUD, lựa chọn hiện tại và callback lưu/xóa/chọn.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.placeholder - Nội dung gợi ý khi control chưa có giá trị.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.options - Cấu hình tùy chọn cho thao tác hoặc hook.
 * @param props.selected - Tập giá trị hoặc bản ghi đang được chọn.
 * @param props.onValueChange - Chọn giá trị DB hiện có, không gửi form cha.
 * @param props.onSave - Lưu nháp; id có giá trị khi sửa và chỉ resolve sau khi API lưu thành công.
 * @param props.onDelete - Xóa đúng UUID nguồn, reject để giữ xác nhận và cho phép thử lại.
 * @param props.onSaved - Đồng bộ lựa chọn sau lưu; editedId phân biệt thêm mới với sửa một dòng khác.
 * @param props.onDeleted - Bỏ lựa chọn nếu dòng đang chọn vừa bị API xóa.
 * @param props.onReplace - Thay thế tham chiếu rồi xóa nguồn trong transaction API.
 * @param props.onReplaced - Đồng bộ form sau khi API xác nhận thay thế thành công.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.isLoading - Cờ truy vấn dữ liệu đang tải.
 * @param props.onRetry - Tải lại danh mục sau lỗi; không reset nháp hoặc gửi form cha.
 * @param props.can - Các quyền cập nhật/xóa dùng để khóa nút thao tác theo bản ghi.
 * @param props.entries - Các mục danh mục hoặc bản ghi cần hiển thị trong danh sách hiện tại.
 * @param props.replacementOptions - Các mục được phép chọn làm đích thay thế tham chiếu.
 * @param props.semanticOptions - Các lựa chọn theo mã nghiệp vụ để đối chiếu giá trị danh mục.
 * @param props.defaultSemanticCode - Mã nghiệp vụ mặc định khi nơi sử dụng chưa cung cấp lựa chọn riêng.
 * @param props.showManageUrl - Cờ hiển thị liên kết tới trang quản lý danh mục.
 * @param props.nameMaxLength - Số ký tự tối đa của tên mục danh mục khi tạo hoặc chỉnh sửa inline.
 * @param props.loadError - Cờ tải dữ liệu danh mục thất bại để hiển thị trạng thái lỗi.
 * @returns Trạng thái popup, nháp, lỗi và handler có khóa chống gửi trùng.
 */
export function useInlineLookupSelect(props: InlineLookupSelectProps) {
  const runAction = useActionLock();
  const nameElement = useRef<HTMLInputElement | null>(null);
  /**
   * Giữ node ô tên để trả focus sau thao tác.
   *
   * @param node - Input đang mount hoặc null khi gỡ.
   */
  const nameInputRef = useCallback((node: HTMLInputElement | null) => {
    nameElement.current = node;
  }, []);
  /** Đợi form cập nhật DOM rồi trả focus về ô tên đang hiển thị. */
  const focusName = () => {
    queueMicrotask(() => nameElement.current?.focus());
  };
  const t = useTranslations("common.inlineLookup");
  const errorMessage = useApiErrorMessage();
  const [mode, setMode] = useState<"create" | "view" | "edit" | null>(null);
  const [editingEntry, setEditingEntry] = useState<InlineLookupEntry | null>(null);
  const [deleteEntry, setDeleteEntry] = useState<InlineLookupEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [replacementId, setReplacementId] = useState("");
  const [replacementAvailable, setReplacementAvailable] = useState(false);
  const [pending, setPending] = useState(false);
  const [name, setName] = useState("");
  const [semanticCode, setSemanticCode] = useState("");
  const [defaultManageUrl, setDefaultManageUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  /**
   * Khởi tạo nháp theo chế độ, xóa lỗi cũ và giữ riêng lựa chọn của form cha.
   *
   * @param next - Chế độ tạo, xem hoặc sửa của popup.
   * @param target - Dòng cần xem/sửa; bỏ trống dùng lựa chọn hiện tại ở form cha.
   */
  const open = (next: NonNullable<typeof mode>, target?: InlineLookupEntry) => {
    const entry = next === "create" ? null : (target ?? props.selected);
    setEditingEntry(entry ?? null);
    setName(entry?.name ?? "");
    setSemanticCode(
      entry?.semanticCode ?? props.defaultSemanticCode ?? props.semanticOptions?.[0]?.value ?? "",
    );
    setDefaultManageUrl(entry?.defaultManageUrl ?? "");
    setIsActive(entry?.isActive ?? true);
    setError("");
    setFieldErrors({});
    setMode(next);
    if (!editingEntry) focusName();
  };
  /**
   * Lưu danh mục hợp lệ; lỗi giữ nguyên nháp và được ánh xạ về trường tương ứng.
   *
   * @param event - Sự kiện gửi form con, luôn chặn lan sang form cha.
   */
  const submit = (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    return runAction(async () => {
      if (
        mode === "view" ||
        (mode === "edit"
          ? !props.can.update || editingEntry?.canUpdate === false
          : !props.can.create)
      )
        return;
      if (!name.trim()) {
        setFieldErrors({ name: t("nameRequired") });
        return;
      }
      setPending(true);
      setError("");
      setFieldErrors({});
      try {
        const entry = await props.onSave(
          { name: name.trim(), isActive, semanticCode, defaultManageUrl },
          mode === "edit" ? editingEntry?.id : undefined,
        );
        props.onSaved(entry, mode === "edit" ? editingEntry?.id : undefined);
        open("create");
      } catch (failure) {
        const fields = isApiError(failure)
          ? keysToCamel<Record<string, string>>(failure.fieldErrors())
          : {};
        setFieldErrors(fields);
        if (!fields.name && !fields.defaultManageUrl) setError(errorMessage(failure));
      } finally {
        setPending(false);
      }
    });
  };
  /** Xóa hoặc thay thế dòng đang xác nhận; lỗi giữ dialog và mở lựa chọn thay thế khi 409. */
  const remove = () =>
    runAction(async () => {
      if (!deleteEntry || !props.can.delete || deleteEntry.canDelete === false) return;
      setPending(true);
      setError("");
      try {
        if (replacementId && props.onReplace) {
          await props.onReplace(deleteEntry.id, replacementId);
          props.onReplaced?.(deleteEntry.id, replacementId);
        } else {
          await props.onDelete(deleteEntry.id);
          props.onDeleted(deleteEntry.id);
        }
        setDeleting(false);
      } catch (failure) {
        setReplacementAvailable(isApiError(failure) && failure.status === 409);
        setError(errorMessage(failure));
      } finally {
        setPending(false);
      }
    });
  return {
    editingEntry,
    nameInputRef,
    replacementId,
    setReplacementId,
    replacementAvailable,
    deleteEntry,
    /**
     * Mở xác nhận xóa và xóa lỗi/thay thế còn lại từ lần trước.
     *
     * @param entry - Dòng cần xóa; bỏ trống dùng lựa chọn hiện tại ở form cha.
     */
    openDelete: (entry?: InlineLookupEntry) => {
      setDeleteEntry(entry ?? props.selected ?? null);
      setDeleting(true);
      setError("");
      setReplacementId("");
      setReplacementAvailable(false);
    },
    mode,
    setMode,
    deleting,
    setDeleting,
    pending,
    name,
    setName,
    semanticCode,
    setSemanticCode,
    defaultManageUrl,
    setDefaultManageUrl,
    isActive,
    setIsActive,
    error,
    fieldErrors,
    open,
    submit,
    remove,
  };
}
