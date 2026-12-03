import { Suspense } from "react";

import { ResetPasswordView } from "@/modules/system/views/auth/reset-password-view";
import { HOME_ROUTES } from "@/modules/home/constants/routes";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.auth.resetPassword.title`.
 */
export const generateMetadata = createPageMetadata({
  title: "system.auth.resetPassword.title",
  index: false,
  alternates: "/reset-password",
});

/**
 * Trang đặt lại mật khẩu mới.
 *
 * @returns ResetPasswordView.
 */
export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordView homeHref={HOME_ROUTES.home} />
    </Suspense>
  );
}
