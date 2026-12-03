// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PublicLayout } from "@/modules/home/components/layout/public-layout";

const route = vi.hoisted(() => ({ pathname: "/novels/history" }));
vi.mock("@/i18n/navigation", () => ({ usePathname: () => route.pathname }));
vi.mock("@/modules/home/components/layout/public-header", () => ({
  PublicHeader: () => <header>Header QA</header>,
}));
afterEach(cleanup);

describe("khung trang công khai", () => {
  it.each(["/novels/history", "/novels/favorites", "/truyen/lich-su", "/en/novels/history"])(
    "giữ header, main và footer cho %s",
    (pathname) => {
      route.pathname = pathname;
      render(
        <PublicLayout>
          <h1>Nội dung</h1>
        </PublicLayout>,
      );
      expect(screen.getByRole("main")).toBeTruthy();
      expect(screen.getByRole("banner")).toBeTruthy();
      expect(screen.getByRole("contentinfo")).toBeTruthy();
    },
  );

  it.each(["/p/QA", "/page-view/p/QA", "/demo/affiliate"])(
    "trang độc lập %s vẫn không có chrome hệ thống",
    (pathname) => {
      route.pathname = pathname;
      render(
        <PublicLayout>
          <h1>Nội dung</h1>
        </PublicLayout>,
      );
      expect(screen.queryByRole("banner")).toBeNull();
      expect(screen.queryByRole("main")).toBeNull();
    },
  );
});
