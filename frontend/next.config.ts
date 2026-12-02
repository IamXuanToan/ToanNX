import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * Origin của Django API từ NEXT_PUBLIC_API_URL.
 */
const apiOrigin = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8001").replace(/\/$/, "");
const isDev = process.env.NODE_ENV === "development";
const isHttps = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");

/**
 * Content Security Policy không dùng nonce (giữ được trang tĩnh, xem `content-security-policy.md` của Next):
 * chỉ script/style cùng origin (kèm inline do Next sinh), ảnh cùng origin + `https:` (object storage) + data/blob
 * (xem trước QR, ảnh chọn từ máy), iframe YouTube và cùng origin (chỉ route xem trước cho phép nhúng), cấm `object`,
 * đổi `base` và gửi form ra ngoài. Dev cần `unsafe-eval` cho React; HTTPS thì nâng mọi request lên HTTPS.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://cloud.umami.is https://static.cloudflareinsights.com https://*.googletagmanager.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' https: data: blob:${isDev ? " http:" : ""}`,
  "media-src 'self' https: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin} https://api.open-meteo.com https://air-quality-api.open-meteo.com https://www.vang.today https://api.frankfurter.dev https://liu.com.vn https://fcmregistrations.googleapis.com https://firebaseinstallations.googleapis.com https://cloud.umami.is https://gateway.umami.is https://cloudflareinsights.com https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com`,
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  // E2E build vào thư mục riêng (`NEXT_DIST_DIR=.next-e2e`) để không ghi đè bản build thường.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  images: {
    dangerouslyAllowLocalIP: isDev,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.vietqr.io",
      },
      {
        protocol: "https",
        hostname: "media.toannx.com",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "**.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "**.gstatic.com",
      },
      ...(isDev
        ? [
            {
              protocol: "http" as const,
              hostname: "localhost",
              port: "8001",
            },
            {
              protocol: "http" as const,
              hostname: "localhost",
              port: "8000",
            },
            {
              protocol: "http" as const,
              hostname: "localhost",
            },
            {
              protocol: "http" as const,
              hostname: "127.0.0.1",
              port: "8001",
            },
            {
              protocol: "http" as const,
              hostname: "127.0.0.1",
              port: "8000",
            },
            {
              protocol: "http" as const,
              hostname: "127.0.0.1",
            },
          ]
        : []),
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /**
   * Chuyển tiếp API cùng origin đến backend theo cấu hình môi trường.
   * @returns Các quy tắc chuyển tiếp API nội bộ tới backend.
   */
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/sitemap.xml", destination: `${apiOrigin}/api/v1/utilities/public/sitemap.xml` },
        {
          source: "/sitemap-public/:kind/:page.xml",
          destination: `${apiOrigin}/api/v1/utilities/public/sitemap/:kind/:page.xml`,
        },
      ],
      afterFiles: [
        // File upload khi dùng storage local của Django (production dùng URL object storage).
        { source: "/media/:path*", destination: `${apiOrigin}/media/:path*` },
      ],
    };
  },
  /**
   * Khai báo header bảo mật và ngoại lệ nhúng cùng origin cho trang xem trước.
   * @returns Các nhóm header theo đường dẫn, chỉ mở nhúng cùng origin cho route xem trước.
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        source: "/:locale(vi|en)/demo/page-preview",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy.replace(
              "frame-ancestors 'none'",
              "frame-ancestors 'self'",
            ),
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
