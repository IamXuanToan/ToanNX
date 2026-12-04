"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { type ReactNode, Suspense } from "react";

import { usePathname } from "@/i18n/navigation";
import { RESERVED_SEGMENTS } from "@/modules/utilities/constants/routes";

import { AmbientSpaceBackground } from "./ambient-space-background";
import { PublicHeader } from "./public-header";

/**
 * Kiểm tra xem pathname có phải là trang công khai tùy chỉnh (Link-in-bio, Store, Donation) hay không.
 * Các trang này độc lập hoàn toàn, không mang header/footer của hệ thống ToanNX.
 *
 * @param pathname - Pathname nội bộ hoặc URL có tiền tố locale của màn đang hiển thị.
 * @returns True nếu đây là trang tùy chỉnh hoặc demo không dùng khung hệ thống.
 */
function isStandaloneCustomPage(pathname: string): boolean {
  const clean = pathname.replace(/^\/(?:vi|en)(?=\/|$)/, "") || "/";
  if (
    clean.startsWith("/page-view") ||
    clean.includes("/page-view/") ||
    clean.startsWith("/demo")
  ) {
    return true;
  }
  const parts = clean.split("/").filter(Boolean);
  if (parts.length === 2) {
    const [segment, slug] = parts.map((p) => p.toLowerCase());
    if (!RESERVED_SEGMENTS.has(segment) && /^[a-z0-9-]{1,64}$/.test(slug)) {
      return true;
    }
  }
  return false;
}

/**
 * Khung khu vực công khai: header, nội dung, footer.
 * Trên trang Home: dùng dải vườn Canvas phía client thay footer tĩnh.
 * Trên trang tùy chỉnh (Custom Pages, Bio, Affiliate, Donation, Demo): ẩn sạch header và footer hệ thống.
 *
 * @param props - Nội dung trang.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Khung công khai.
 */
export function PublicLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isUtilitySpace = pathname.startsWith("/utilities");
  const isAmbientSpace = isHome || isUtilitySpace;
  const isStandalone = isStandaloneCustomPage(pathname);

  if (isStandalone) {
    return <>{children}</>;
  }

  return (
    <div
      data-public-shell=""
      className={`flex min-h-svh flex-col ${isAmbientSpace ? "overflow-x-hidden" : ""}`}
    >
      <Suspense>
        <PublicHeader />
      </Suspense>
      <main className="flex-1">
        {isUtilitySpace ? <AmbientSpaceBackground>{children}</AmbientSpaceBackground> : children}
      </main>
      {!isAmbientSpace ? (
        <footer className="text-muted-foreground border-t py-6 text-center text-xs">
          © {getSystemCalendarDate().getFullYear()} ToanNX · toannx.com
        </footer>
      ) : null}
    </div>
  );
}
