import { PublicLayout } from "@/modules/home/components/layout/public-layout";

/**
 * Layout khu vực công khai.
 *
 * @param props - Nội dung con.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Khung công khai.
 */
export default function PublicRouteLayout({ children }: LayoutProps<"/[locale]">) {
  return <PublicLayout>{children}</PublicLayout>;
}
