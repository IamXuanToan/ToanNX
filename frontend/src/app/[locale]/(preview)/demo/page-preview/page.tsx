import type { Metadata } from "next";
import { Suspense } from "react";
import { PagePreviewView } from "@/modules/utilities/views/page/page-preview-view";

/**
 * Ngăn lập chỉ mục trang nội bộ chỉ dùng để nhận nháp xem trước.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Khung xem trước độc lập với layout quản trị và layout công khai có điều hướng.
 *
 * @returns View nhận nháp xem trước, bọc Suspense để đọc query phía client.
 */
export default function PagePreviewPage() {
  return (
    <Suspense fallback={null}>
      <PagePreviewView />
    </Suspense>
  );
}
