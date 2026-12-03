"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

import { useDeleteSepayConnection } from "../../../hooks/use-delete-sepay-connection";
import { useRotateSepaySecret } from "../../../hooks/use-rotate-sepay-secret";
import { useSaveSepayConnection } from "../../../hooks/use-save-sepay-connection";
import { useSepayStatus } from "../../../hooks/use-sepay-status";
import { useTestSepayConnection } from "../../../hooks/use-test-sepay-connection";

/**
 * State kết nối SePay của chính mình: token (chỉ ghi), URL webhook + secret riêng, kiểm tra, bật/tắt, xóa.
 *
 * @returns Truy vấn + handler.
 */
export function useSepayConnection() {
  const t = useTranslations("finance.sepay");
  const status = useSepayStatus();
  const save = useSaveSepayConnection();
  const remove = useDeleteSepayConnection();
  const rotate = useRotateSepaySecret();
  const test = useTestSepayConnection();
  const [token, setToken] = useState("");
  return {
    status,
    token,
    setToken,
    /**
     * Lưu token kết nối cho kết nối SePay.
     */
    saveToken: async () => {
      await save.mutateAsync({ token });
      setToken("");
    },
    /**
     * Cập nhật trạng thái kích hoạt của bản ghi.
     *
     * @param isActive - Trạng thái kích hoạt mới cần áp dụng.
     */
    setActive: (isActive: boolean) => save.mutate({ isActive }),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     */
    remove: () => remove.mutate(),
    /**
     * Yêu cầu đổi bí mật hoặc khóa tích hợp của kết nối hiện tại.
     */
    rotate: () => rotate.mutate(),
    /**
     * Kiểm dữ liệu hoặc trạng thái kết nối và cập nhật kết quả hiển thị.
     */
    test: async () => {
      const count = await test.mutateAsync();
      toast.success(t("testOk", { count }));
    },
    /**
     * Sao chép nội dung đã chọn vào clipboard.
     *
     * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
     */
    copy: (value: string) => {
      void navigator.clipboard.writeText(value);
      toast.success(t("copied"));
    },
    isSaving: save.isPending,
    isTesting: test.isPending,
  };
}
