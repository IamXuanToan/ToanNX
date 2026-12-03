// @vitest-environment jsdom
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  pathname: "/vi/truyen",
  env: {
    isProduction: false,
    umamiWebsiteId: "11111111-1111-1111-1111-111111111111",
    gtmId: "GTM-TTLTVKHS",
  },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
}));

vi.mock("next/script", () => ({
  // React 19 tự đưa `<script async src>` lên `<head>`; đổi `async` thành `data-async` để script nằm trong container.
  default: ({
    children,
    async: isAsync,
    ...props
  }: { children?: ReactNode; async?: boolean } & Record<string, unknown>) => (
    <script data-testid="next-script" data-async={isAsync ? "true" : undefined} {...props}>
      {children}
    </script>
  ),
}));

vi.mock("@vercel/analytics/next", () => ({
  Analytics: () => null,
}));

vi.mock("@/shares/config/env", () => ({
  env: mocks.env,
}));

import { AppAnalytics } from "@/shares/components/analytics/app-analytics";

const GTM_SRC = "https://www.googletagmanager.com/gtm.js?id=GTM-TTLTVKHS";

beforeEach(() => {
  mocks.pathname = "/vi/truyen";
  mocks.env.gtmId = "GTM-TTLTVKHS";
});

describe("AppAnalytics (Umami v2 beforeSend)", () => {
  it("gắn data-website-id + data-before-send và giữ nguyên payload (type, payload) cho trang công khai", () => {
    const { container } = render(<AppAnalytics />);
    const scriptTag = container.querySelector('script[src="https://cloud.umami.is/script.js"]');
    expect(scriptTag?.getAttribute("data-website-id")).toBe("11111111-1111-1111-1111-111111111111");
    expect(scriptTag?.getAttribute("data-before-send")).toBe("umamiBeforeSend");

    const initializer = container.querySelector('script[id="umami-before-send"]');
    expect(initializer?.getAttribute("data-testid")).toBe("next-script");
    expect(initializer?.getAttribute("strategy")).toBe("afterInteractive");
    const inlineScript = initializer?.textContent ?? "";
    // Thực thi hàm inline để kiểm tra chữ ký 2 tham số (type, payload) của Umami v2
    new Function(inlineScript)();
    const handler = (window as unknown as { umamiBeforeSend: (t: string, p: unknown) => unknown })
      .umamiBeforeSend;

    const publicPayload = { website: "11111111-1111-1111-1111-111111111111", url: "/vi/truyen" };
    expect(handler("event", publicPayload)).toEqual(publicPayload);
    expect(handler("event", { website: "1111", url: "/vi/quan-tri/nguoi-dung" })).toBe(false);
    expect(handler("event", { website: "1111", url: "/vi/ca-nhan/nhac-viec" })).toBe(false);
  });
});

describe("AppAnalytics (Google Tag Manager)", () => {
  it("nhúng gtm.js async và khởi tạo dataLayer/gtag trên trang công khai", () => {
    const { container } = render(<AppAnalytics />);
    const gtmScript = container.querySelector(`script[src="${GTM_SRC}"]`);
    expect(gtmScript).not.toBeNull();
    expect(gtmScript?.getAttribute("data-async")).toBe("true");

    const initScript = container.querySelector('script[id="gtm-init"]');
    // Chạy script khởi tạo với `window` giả để kiểm nội dung dataLayer mà không đụng window của jsdom.
    const fakeWindow: { dataLayer?: unknown[] } = {};
    new Function("window", initScript?.textContent ?? "")(fakeWindow);

    const dataLayer = fakeWindow.dataLayer ?? [];
    expect(Array.from(dataLayer[0] as ArrayLike<unknown>)[0]).toBe("js");
    expect(dataLayer[1]).toMatchObject({ event: "gtm.js" });
  });

  it.each(["/vi/quan-tri/nguoi-dung", "/en/portal/reminders", "/vi/dang-nhap"])(
    "không nhúng GTM ở trang nội bộ/xác thực %s",
    (pathname) => {
      mocks.pathname = pathname;
      const { container } = render(<AppAnalytics />);
      expect(container.querySelector('script[src*="googletagmanager"]')).toBeNull();
      expect(container.querySelector('script[id="gtm-init"]')).toBeNull();
    },
  );

  it.each(["", "UA-123", 'GTM-X"></script><script>alert(1)'])(
    "bỏ qua mã GTM trống hoặc sai dạng %j",
    (gtmId) => {
      mocks.env.gtmId = gtmId;
      const { container } = render(<AppAnalytics />);
      expect(container.querySelector('script[src*="googletagmanager"]')).toBeNull();
      expect(container.querySelector('script[id="gtm-init"]')).toBeNull();
    },
  );
});
