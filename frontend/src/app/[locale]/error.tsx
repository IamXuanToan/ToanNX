"use client";

import { AppErrorView } from "@/modules/home/views/errors/app-error-view";

/**
 * Error boundary theo ngôn ngữ.
 *
 * @param props - Lỗi và hàm thử lại do Next.js cung cấp.
 * @param props.error - Lỗi nhận được từ request hoặc bước xử lý trước.
 * @param props.retry - Callback `retry` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @returns AppErrorView.
 */
export default function LocaleError({ error, retry }: { error: unknown; retry: () => void }) {
  return <AppErrorView error={error} retry={retry} />;
}
