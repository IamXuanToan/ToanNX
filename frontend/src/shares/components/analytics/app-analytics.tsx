"use client";

import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";

import { env } from "@/shares/config/env";

const ANALYTICS_EXCLUDED_SEGMENTS = [
  "/quan-tri",
  "/admin",
  "/ca-nhan",
  "/portal",
  "/dang-nhap",
  "/login",
  "/xac-thuc",
  "/verify",
] as const;

/**
 * Kiểm tra đường dẫn có thuộc khu vực nội bộ hoặc xác thực.
 *
 * @param pathname - Đường dẫn hiện tại; null khi router chưa sẵn sàng.
 * @returns True nếu không được theo dõi phân tích.
 */
function isExcludedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return ANALYTICS_EXCLUDED_SEGMENTS.some((segment) => pathname.includes(segment));
}

/** Tên hàm global `data-before-send` chuẩn Umami v2 để chặn tracking trang nội bộ khi chuyển SPA. */
const BEFORE_SEND_FN_NAME = "umamiBeforeSend";

const BEFORE_SEND_SCRIPT = `
  window.${BEFORE_SEND_FN_NAME} = function(type, payload) {
    var target = (payload && typeof payload === "object") ? payload : (type && typeof type === "object" ? type : null);
    var path = (target && target.url) || window.location.pathname || "";
    var excluded = ${JSON.stringify(ANALYTICS_EXCLUDED_SEGMENTS)};
    for (var i = 0; i < excluded.length; i++) {
      if (path.indexOf(excluded[i]) !== -1) {
        return false;
      }
    }
    return target || payload;
  };
`;

/** Chỉ nhận mã container GTM hợp lệ để không chèn chuỗi lạ vào URL script. */
const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;

const GTM_SCRIPT_URL = "https://www.googletagmanager.com/gtm.js";

/** Khởi tạo `dataLayer`/`gtag` và phát sự kiện `gtm.js` để trigger "All Pages" của container chạy. */
const GTM_INIT_SCRIPT = `
  window.dataLayer = window.dataLayer || [];
  function gtag(){window.dataLayer.push(arguments);}
  gtag('js', new Date());
  window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
`;

/**
 * Nhúng các công cụ phân tích truy cập và số liệu hiệu năng (Umami Analytics, Google Tag Manager & Vercel
 * Analytics). Chỉ theo dõi các trang công khai; bật Umami khi có `NEXT_PUBLIC_UMAMI_WEBSITE_ID`, bật GTM khi có
 * `NEXT_PUBLIC_GTM_ID` (để trống ở local nếu muốn tắt).
 *
 * @returns Các script và component phân tích web.
 */
export function AppAnalytics() {
  const pathname = usePathname();
  const isExcluded = isExcludedPath(pathname);
  const gtmId = GTM_ID_PATTERN.test(env.gtmId) ? env.gtmId : "";

  return (
    <>
      {gtmId && !isExcluded ? (
        <>
          <Script id="gtm-init" strategy="afterInteractive">
            {GTM_INIT_SCRIPT}
          </Script>
          <Script async src={`${GTM_SCRIPT_URL}?id=${gtmId}`} strategy="afterInteractive" />
        </>
      ) : null}
      {env.umamiWebsiteId && !isExcluded ? (
        <>
          <Script id="umami-before-send" strategy="afterInteractive">
            {BEFORE_SEND_SCRIPT}
          </Script>
          <Script
            defer
            src="https://cloud.umami.is/script.js"
            data-website-id={env.umamiWebsiteId}
            data-before-send={BEFORE_SEND_FN_NAME}
            strategy="afterInteractive"
          />
        </>
      ) : null}
      {env.isProduction && !isExcluded ? <Analytics /> : null}
    </>
  );
}
