import { Suspense } from "react";
import { SocialAuthCallbackView } from "@/modules/system/views/auth/social-auth-callback-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.auth.login.callbackTitle`.
 */
export const generateMetadata = createPageMetadata({
  title: "system.auth.login.callbackTitle",
  index: false,
});

/**
 * Hợp đồng dữ liệu và callback cấu hình cho trang tùy chỉnh.
 */
type Props = {
  params: Promise<{
    provider: string;
  }>;
};

/**
 * Trang xử lý callback OAuth từ Google / GitHub.
 *
 * @param props - Tham số route chứa provider.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Giao diện callback OAuth.
 */
export default async function SocialAuthCallbackPage({ params }: Props) {
  const { provider } = await params;
  return (
    <Suspense>
      <SocialAuthCallbackView provider={provider} />
    </Suspense>
  );
}
