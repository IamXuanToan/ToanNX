"use client";

import { useEffect } from "react";

import { useRouter } from "@/i18n/navigation";

import { SYSTEM_ROUTES } from "../../../constants/routes";
import { useAttachmentAccess } from "../../../hooks/use-attachment-access";
import type { FileAccessStatus } from "../../../types/attachment.types";

/**
 * Hỏi API nội dung file (không theo redirect) để biết có quyền mở không.
 *
 * - 204 (hoặc 200/redirect từ backend cũ): chuyển trình duyệt tới API để đọc nội dung.
 * - 401: làm mới phiên một lần; vẫn 401 thì sang trang đăng nhập với `next` là trang này.
 * - 403/404: báo không có quyền; lỗi mạng/máy chủ giữ riêng để thử lại.
 *
 * @param id - Id file.
 * @returns Trạng thái kiểm quyền, lỗi truy vấn và thao tác thử lại.
 */
export function useFileAccess(id: string) {
  const router = useRouter();
  const access = useAttachmentAccess(id);

  useEffect(() => {
    if (access.data?.status === "opening") {
      window.location.replace(access.data.contentUrl);
    } else if (access.data?.status === "unauthenticated") {
      router.replace({
        pathname: SYSTEM_ROUTES.login,
        query: { next: window.location.pathname + window.location.search },
      });
    }
  }, [access.data, router]);

  const status: FileAccessStatus =
    access.isPending || access.data?.status === "unauthenticated"
      ? "checking"
      : access.isError
        ? "error"
        : access.data?.status === "opening"
          ? "opening"
          : "forbidden";

  return { status, error: access.error, onRetry: access.refetch };
}
