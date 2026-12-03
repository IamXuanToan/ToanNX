"use client";

import { useParams } from "next/navigation";
import { useLocale } from "next-intl";
import { useState } from "react";

import { getPathname, usePathname } from "@/i18n/navigation";
import { LOCALE_COOKIE } from "@/i18n/request-locale";
import { type AppLocale, LOCALES } from "@/i18n/routing";

/**
 * Chuyển giữa các root layout theo locale bằng điều hướng tài liệu, giữ query/hash và cookie phiên.
 *
 * @returns Locale hiện tại, trạng thái đang điều hướng và handler chọn ngôn ngữ.
 */
export function useLanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const params = useParams();
  const [isPending, setIsPending] = useState(false);

  /**
   * Đổi locale hợp lệ; public URL không tiền tố locale chỉ cập nhật cookie rồi tải lại.
   *
   * @param next - Locale được chọn trong menu.
   */
  const changeLocale = (next: string) => {
    if (next === locale || !LOCALES.some((item) => item === next) || isPending) return;
    setIsPending(true);
    document.cookie = `${LOCALE_COOKIE}=${encodeURIComponent(next)}; Path=/; SameSite=Lax`;
    const firstSegment = window.location.pathname.split("/")[1];
    if (!LOCALES.some((item) => item === firstSegment)) {
      window.location.reload();
      return;
    }
    const target = getPathname({
      locale: next as AppLocale,
      // @ts-expect-error -- pathname và params thuộc cùng route đang hiển thị.
      href: { pathname, params },
    });
    // Locale là root parameter: không dựng lại script khởi tạo theme bằng client render khi đổi root layout.
    const destination = new URL(target, window.location.origin);
    destination.search = window.location.search;
    destination.hash = window.location.hash;
    window.location.assign(destination.href);
  };

  return { locale, isPending, changeLocale };
}
