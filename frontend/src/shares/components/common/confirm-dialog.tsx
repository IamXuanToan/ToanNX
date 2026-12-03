"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shares/components/ui/alert-dialog";
import { Button } from "@/shares/components/ui/button";

/**
 * Hộp xác nhận chuẩn cho thao tác không hoàn tác được (xoá, xoá hàng loạt).
 * Nút xác nhận đỏ khi `destructive`; đang xử lý thì khoá cả hai nút.
 *
 * @param props - Trạng thái mở, nội dung, nhãn nút và callback.
 * @param props.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param props.onOpenChange - Callback cập nhật trạng thái mở của hộp thoại hoặc menu.
 * @param props.title - Tiêu đề cần hiển thị.
 * @param props.description - Giá trị giới thiệu / Tóm tắt của phần giao diện hiện tại.
 * @param props.confirmLabel - Nhãn thao tác xác nhận trong hộp thoại.
 * @param props.onConfirm - Callback cho tương tác `onConfirm`, do component cha cung cấp.
 * @param props.isPending - Cờ thao tác ghi đang chờ hoàn tất.
 * @param props.destructive - Cờ dùng sắc thái cảnh báo cho thao tác xóa hoặc khó hoàn tác. Mặc định `true`.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Hộp xác nhận.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  isPending,
  destructive = true,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: ReactNode;
  onConfirm: () => void;
  isPending?: boolean;
  destructive?: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations("common.actions");
  return (
    <AlertDialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <AlertDialogContent className="grid-cols-1">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{t("cancel")}</AlertDialogCancel>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={isPending}
            onClick={onConfirm}
            data-testid="confirm-dialog-confirm"
          >
            {isPending ? <Loader2 className="animate-spin" /> : null}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
