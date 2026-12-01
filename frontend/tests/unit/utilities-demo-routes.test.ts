import { describe, expect, it } from "vitest";
import {
  RESERVED_SEGMENTS,
  UTILITIES_PATHNAMES,
  UTILITIES_ROUTES,
} from "../../src/modules/utilities/constants/routes";

describe("Hợp đồng URL demo khi gom hằng gốc", () => {
  it("giữ nguyên route tĩnh, động, bản dịch và segment dành riêng", () => {
    expect(UTILITIES_ROUTES.demo).toBe("/demo");
    expect(UTILITIES_ROUTES.demoEditor).toBe("/demo/editor");
    expect(UTILITIES_ROUTES.pagePreview).toBe("/demo/page-preview");
    expect(UTILITIES_ROUTES.demoType("affiliate")).toEqual({
      pathname: "/demo/[type]",
      params: { type: "affiliate" },
    });
    for (const route of ["/demo", "/demo/editor", "/demo/page-preview", "/demo/[type]"] as const) {
      expect(UTILITIES_PATHNAMES[route]).toEqual({ vi: route, en: route });
    }
    expect(RESERVED_SEGMENTS.has("demo")).toBe(true);
  });
});
