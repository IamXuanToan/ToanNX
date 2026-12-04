"use client";

import { useEffect, useRef } from "react";
import { useForm, type DefaultValues, type FieldValues, type UseFormProps } from "react-hook-form";

/**
 * Đồng bộ dữ liệu tải lại của cùng bản ghi nhưng giữ các trường người dùng đang sửa.
 * Khi đổi UUID hoặc trở về tạo mới, nháp cũ được bỏ để tránh ghi sang bản ghi khác.
 *
 * @param options - UUID bản ghi, defaultValues đồng bộ và cấu hình RHF/resolver/values.
 * @param options.recordId - Khóa chính bản ghi chi tiết hoặc lịch sử cần đọc.
 * @returns Form RHF; cùng UUID giữ dirty và nhận field sạch mới. Sau lưu, caller reset snapshot
 * server với keepDirtyValues/keepDirty=false để xác nhận dữ liệu đã ghi.
 */
export function useRecordForm<T extends FieldValues>({
  recordId,
  ...options
}: Omit<UseFormProps<T>, "defaultValues" | "resetOptions"> & {
  recordId?: string;
  defaultValues: DefaultValues<T>;
}) {
  const previousId = useRef(recordId);
  const form = useForm<T>({ ...options, resetOptions: { keepDirtyValues: true } });

  useEffect(() => {
    if (previousId.current === recordId) return;
    previousId.current = recordId;
    // RHF giữ dirty khi values đổi; ranh giới UUID phải reset cả giá trị và dirty của bản ghi cũ.
    form.reset(options.values ?? options.defaultValues, {
      keepDirtyValues: false,
      keepDirty: false,
    });
  }, [form, recordId, options.values, options.defaultValues]);

  return form;
}
