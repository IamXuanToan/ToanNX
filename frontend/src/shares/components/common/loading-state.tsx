import { cn } from "cn";
import { useTranslations } from "next-intl";

import { Skeleton } from "@/shares/components/ui/skeleton";

/**
 * Khung chờ chung cho khối nội dung chưa có hình chờ riêng (form, panel): các thanh cao 40px.
 * Bảng dùng khung chờ của `DataTable`, không dùng component này.
 *
 * @param props - Số thanh và class thêm.
 * @param props.rows - Các bản ghi được chọn để thao tác hàng loạt. Mặc định `5`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Khung chờ.
 */
export function LoadingState({ rows = 5, className }: { rows?: number; className?: string }) {
  const t = useTranslations("common.loadingState");
  return (
    <div className={cn("space-y-3", className)} aria-busy="true" aria-label={t("label")}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-10 w-full rounded-xl" />
      ))}
    </div>
  );
}
