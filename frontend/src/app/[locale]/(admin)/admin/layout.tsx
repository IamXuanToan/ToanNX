import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminShell } from "@/modules/manage-app/components/shell/admin-shell";

/**
 * Metadata SEO dùng chung của bố cục, gồm tiêu đề và thông tin chia sẻ trang.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Layout khu vực quản trị (được proxy kiểm tra lạc quan; backend kiểm tra thực sự).
 *
 * @param props - Nội dung trang.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Khung quản trị.
 */
export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return (
    <Suspense>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
