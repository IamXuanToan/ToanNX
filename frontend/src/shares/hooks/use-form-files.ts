"use client";

import { useMemo, useState } from "react";

/**
 * Đồng bộ metadata tệp theo UUID bản ghi và danh sách ID của form.
 *
 * @param options - UUID bản ghi, ID đang chọn, snapshot API và callback ghi ID dirty/validate.
 * @param options.recordId - Khóa chính bản ghi chi tiết hoặc lịch sử cần đọc.
 * @param options.selectedIds - Các định danh bản ghi đang được chọn.
 * @param options.sourceFiles - Các file nguồn hiện có để khởi tạo hoặc đối chiếu phần chọn file.
 * @param options.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @returns Tệp theo đúng thứ tự form cùng thao tác thêm/gỡ, không đọc nội dung hay gọi storage.
 */
export function useFormFiles<T extends { id: string }>({
  recordId,
  selectedIds,
  sourceFiles,
  onChange,
}: {
  recordId?: string;
  selectedIds: readonly string[];
  sourceFiles?: readonly T[];
  onChange: (ids: string[]) => void;
}) {
  const [draft, setDraft] = useState<{ recordId?: string; files: T[] }>({ recordId, files: [] });
  // Metadata nháp thuộc đúng bản ghi; đổi UUID bỏ ngay dữ liệu cũ trước khi render bản ghi mới.
  if (draft.recordId !== recordId) setDraft({ recordId, files: [] });
  const files = useMemo(() => {
    const draftFiles = draft.recordId === recordId ? draft.files : [];
    const byId = new Map([...draftFiles, ...(sourceFiles ?? [])].map((file) => [file.id, file]));
    return selectedIds.flatMap((id) => {
      const file = byId.get(id);
      return file ? [file] : [];
    });
  }, [draft, recordId, selectedIds, sourceFiles]);

  /**
   * Gộp tệp người dùng chọn theo UUID, giữ thứ tự cũ và không nhân bản cùng ID.
   *
   * @param selected - Metadata từ thư viện tệp đã được phân quyền.
   */
  const addFiles = (selected: readonly T[]) => {
    const merged = [...new Map([...files, ...selected].map((file) => [file.id, file])).values()];
    setDraft({ recordId, files: merged });
    onChange(merged.map((file) => file.id));
  };
  /**
   * Gỡ tệp khỏi nháp form, không xóa tệp lưu trữ.
   *
   * @param id - UUID tệp cần bỏ liên kết.
   */
  const removeFile = (id: string) => {
    const next = files.filter((file) => file.id !== id);
    setDraft({ recordId, files: next });
    onChange(next.map((file) => file.id));
  };
  return { files, addFiles, removeFile };
}
