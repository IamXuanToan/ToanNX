"use client";

import { useEffect, useRef, useState } from "react";

import { sanitizeCodeInput, sanitizeSlugInput } from "@/shares/lib/code-slug-input";
import { toSafeHttpUrl, toSafeImageSrc } from "@/shares/lib/safe-url";

import { isValidPlatformRegex } from "../../../constants/affiliate-platforms";
import type { AffiliatePlatformConfig, AffiliatePlatformDraft } from "../../../types/page.types";

const empty: AffiliatePlatformDraft = {
  name: "",
  code: "",
  urlPattern: "",
  color: "#3D812E",
  websiteUrl: "",
  iconUrl: "",
};

/**
 * Giữ toàn bộ nháp ở dòng, chỉ cập nhật form trang khi xác nhận; Hủy phục hồi đủ mọi trường.
 *
 * @param options - Các tham số của thao tác, gồm `platforms`, `onAdd`, `onUpdate`, `disabled`.
 * @param options.platforms - Các nền tảng cần biểu diễn hoặc dùng làm lựa chọn.
 * @param options.onAdd - Callback cho tương tác `onAdd`, do component cha cung cấp.
 * @param options.onUpdate - Callback: đồng bộ nội dung hoặc thống kê khi tài liệu editor thay đổi.
 * @param options.disabled - Cờ khóa tương tác của control.
 * @returns Trạng thái và các thao tác trang tùy chỉnh, gồm `adding`, `editingId`, `draft`, `error`,
 * `patch`, `save`, `cancel`, `start`, `deleting`, `setDeleting`, `testUrl`, `setTestUrl`, `formRef`,
 * `editButtons`, `addButtonRef`.
 */
export function usePageAffiliatePlatformsEditor({
  platforms,
  onAdd,
  onUpdate,
  disabled,
}: {
  platforms: AffiliatePlatformConfig[];
  onAdd: (value: AffiliatePlatformDraft) => void;
  onUpdate: (id: string, value: AffiliatePlatformDraft) => void;
  disabled: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AffiliatePlatformDraft>({ ...empty });
  const [error, setError] = useState<
    | ""
    | "requiredError"
    | "duplicateCodeError"
    | "invalidRegexError"
    | "invalidWebsiteError"
    | "invalidIconError"
    | "invalidColorError"
  >("");
  const [codeTouched, setCodeTouched] = useState(false);
  const [deleting, setDeleting] = useState<AffiliatePlatformConfig | null>(null);
  const [testUrl, setTestUrl] = useState("");
  const formRef = useRef<HTMLDivElement>(null);
  const editButtons = useRef(new Map<string, HTMLButtonElement>());
  const returnId = useRef<string | null>(null);
  const returnToAdd = useRef(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (adding || editingId) formRef.current?.querySelector("input")?.focus();
    else if (returnId.current) {
      editButtons.current.get(returnId.current)?.focus();
      returnId.current = null;
    } else if (returnToAdd.current) {
      addButtonRef.current?.focus();
      returnToAdd.current = false;
    }
  }, [adding, editingId]);
  /**
   * Hợp nhất các trường mới vào trạng thái hoặc bản ghi hiện tại.
   *
   * @param key - Khóa dữ liệu hoặc cấu hình cần đọc.
   * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
   */
  const patch = (key: keyof AffiliatePlatformDraft, value: string) => {
    setDraft((current) => ({
      ...current,
      [key]: value,
      ...(key === "name" && !codeTouched
        ? { code: sanitizeSlugInput(value).replaceAll("-", "_").slice(0, 64) }
        : {}),
    }));
    if (key === "code") setCodeTouched(true);
    setError("");
  };
  /**
   * Kiểm điều kiện `cancel` trước khi dùng giá trị hoặc cho phép thao tác trang tùy chỉnh.
   */
  const cancel = () => {
    if (disabled) return;
    returnId.current = editingId;
    returnToAdd.current = !editingId;
    setAdding(false);
    setEditingId(null);
    setError("");
    setDraft({ ...empty });
  };
  /**
   * Lưu dữ liệu hiện tại qua luồng cập nhật được cấu hình.
   */
  const save = () => {
    if (disabled) return;
    const value = {
      ...draft,
      name: draft.name.trim(),
      code: sanitizeCodeInput(draft.code.trim().toLowerCase()),
      urlPattern: draft.urlPattern.trim(),
      websiteUrl: draft.websiteUrl?.trim() ?? "",
      iconUrl: draft.iconUrl?.trim() ?? "",
    };
    if (!value.name || !value.code) return setError("requiredError");
    if (
      value.code === "custom" ||
      platforms.some((p) => p.id !== editingId && p.code.toLowerCase() === value.code)
    )
      return setError("duplicateCodeError");
    if (!isValidPlatformRegex(value.urlPattern)) return setError("invalidRegexError");
    if (value.websiteUrl && !toSafeHttpUrl(value.websiteUrl, { allowRelative: false }))
      return setError("invalidWebsiteError");
    if (value.iconUrl && !toSafeImageSrc(value.iconUrl)) return setError("invalidIconError");
    if (value.color && !/^#[\da-f]{6}$/i.test(value.color)) return setError("invalidColorError");
    if (editingId) onUpdate(editingId, value);
    else onAdd(value);
    cancel();
  };
  /**
   * Khởi tạo luồng liên kết hoặc xác minh cho cấu hình hiện tại.
   *
   * @param platform - Nền tảng hiện tại cần chọn hoặc chỉnh sửa.
   */
  const start = (platform?: AffiliatePlatformConfig) => {
    if (disabled) return;
    setError("");
    setAdding(!platform);
    setEditingId(platform?.id ?? null);
    setCodeTouched(Boolean(platform));
    setDraft(platform ? { ...empty, ...platform } : { ...empty });
  };
  return {
    adding,
    editingId,
    draft,
    error,
    patch,
    save,
    cancel,
    start,
    deleting,
    setDeleting,
    testUrl,
    setTestUrl,
    formRef,
    editButtons,
    addButtonRef,
  };
}
