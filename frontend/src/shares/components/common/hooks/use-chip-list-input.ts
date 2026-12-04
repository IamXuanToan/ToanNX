"use client";

import { type ClipboardEvent, type KeyboardEvent, useState } from "react";

import { mergeTags, splitTags } from "@/shares/lib/tag-input";

/**
 * Kết quả kiểm tra và chuẩn hoá một phần tử sắp thêm vào danh sách chip.
 */
export interface ChipItemParseResult {
  /** Giá trị đã chuẩn hoá nếu hợp lệ. */
  value?: string;
  /** Thông báo lỗi hiển thị nếu không hợp lệ. */
  error?: string;
}

/**
 * Hook quản lý trạng thái nhập/thêm/xoá cho `ChipListInput` (khung giờ HH:MM, mốc ngày…).
 *
 * @param params - Danh sách hiện tại, callback cập nhật, hàm chuẩn hoá và sắp xếp tuỳ chọn.
 * @param params.values - Các giá trị trường hiện tại của biểu mẫu hoặc phần tử dữ liệu.
 * @param params.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param params.parseItem - Callback `parseItem` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @param params.sortItems - Callback `sortItems` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @returns State và handler cho input thêm chip.
 */
export function useChipListInput({
  values,
  onChange,
  parseItem,
  sortItems,
}: {
  values: readonly string[];
  onChange: (next: string[]) => void;
  parseItem?: (raw: string) => ChipItemParseResult;
  sortItems?: (items: string[]) => string[];
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  /**
   * Chốt giá trị nháp sau khi kiểm và chuẩn hóa đầu vào.
   *
   * @param raw - Giá trị thô trước khi chuẩn hóa.
   * @param remainder - Phần văn bản chưa chốt cần giữ lại trong ô nhập nháp. Mặc định `""`.
   */
  const commit = (raw: string, remainder = "") => {
    const valid: string[] = [];
    const invalid: string[] = [];
    let firstError = "";
    for (const item of splitTags(raw)) {
      const parsed = parseItem ? parseItem(item) : { value: item };
      if (parsed.error || !parsed.value) {
        invalid.push(item);
        firstError ||= parsed.error ?? "";
      } else {
        valid.push(parsed.value);
      }
    }
    const next = mergeTags(values, valid);
    if (next.length !== values.length) onChange(sortItems ? sortItems(next) : next);
    setDraft([...invalid, remainder].filter(Boolean).join(", "));
    setError(firstError);
  };

  /**
   * Thêm giá trị nháp cho `chip-list-input`.
   */
  const addDraft = () => commit(draft);

  /**
   * Xóa giá trị theo khóa khỏi storage được sử dụng.
   *
   * @param target - Phần tử hoặc đích nhận thao tác hiện tại.
   */
  const removeItem = (target: string) => {
    setError("");
    onChange(values.filter((item) => item !== target));
  };

  /**
   * Cập nhật chuỗi nhập nháp trước khi chốt giá trị.
   *
   * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
   * @param composing - Cờ đang nhập bằng IME, dùng để hoãn chốt hoặc chuẩn hóa dữ liệu. Mặc định `false`.
   */
  const handleDraftChange = (next: string, composing = false) => {
    if (!composing && /[,\n]/.test(next)) {
      const separator = Math.max(next.lastIndexOf(","), next.lastIndexOf("\n"));
      commit(next.slice(0, separator), next.slice(separator + 1));
      return;
    }
    setDraft(next);
    if (error) setError("");
  };

  /**
   * Xử lý phím bấm theo các thao tác bàn phím của control.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addDraft();
    } else if (event.key === "Backspace" && !draft && values.length) {
      removeItem(values[values.length - 1]);
    }
  };

  /**
   * Phân tích dữ liệu dán vào và thêm các mục hợp lệ theo contract control.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text");
    if (!/[,\n]/.test(text)) return;
    event.preventDefault();
    const input = event.currentTarget;
    const start = input.selectionStart ?? draft.length;
    const end = input.selectionEnd ?? draft.length;
    commit(draft.slice(0, start) + text + draft.slice(end));
  };

  return {
    draft,
    error,
    setDraft: handleDraftChange,
    addDraft,
    removeItem,
    handleKeyDown,
    handlePaste,
  };
}
