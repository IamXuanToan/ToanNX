"use client";

import { useContext } from "react";

import { FormIdContext } from "../form-id-context";

/**
 * Điều phối dữ liệu và các tương tác của giao diện biểu mẫu.
 *
 * @returns Id của `Form` gần nhất (cho nút submit đặt ngoài thẻ form).
 */
export function useFormId() {
  return useContext(FormIdContext);
}
