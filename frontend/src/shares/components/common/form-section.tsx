import { cn } from "cn";
import type { ReactNode } from "react";

import { Card } from "@/shares/components/ui/card";

/**
 * Một nhóm trường có tiêu đề (card trắng, viền mảnh, không bóng).
 *
 * @param props - Tiêu đề, phần bên phải tiêu đề và các trường.
 * @param props.title - Tiêu đề cần hiển thị.
 * @param props.headerAction - Thao tác bổ sung hiển thị ở phần đầu trang hoặc form.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Card nhóm trường.
 */
export function FormSection({
  title,
  headerAction,
  children,
  className,
}: {
  title: ReactNode;
  headerAction?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("rounded-xl shadow-none", className)}>
      <div className="flex min-h-14 items-center justify-between gap-3 border-b px-5 py-3">
        <h2 className="text-base font-semibold">{title}</h2>
        {headerAction}
      </div>
      <div className="space-y-5 p-5">{children}</div>
    </Card>
  );
}
