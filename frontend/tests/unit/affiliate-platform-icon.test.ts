// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useAffiliatePlatformIcon } from "@/modules/utilities/components/page/hooks/use-affiliate-platform-icon";

describe("ảnh nền tảng dự phòng", () => {
  it("ảnh riêng lỗi chuyển sang logo local và không lặp nếu cả hai ảnh đều lỗi", () => {
    const { result } = renderHook(() =>
      useAffiliatePlatformIcon("https://example.com/broken.png", "/platforms/shopee.png"),
    );
    expect(result.current.icon).toBe("https://example.com/broken.png");
    act(() => result.current.onIconError());
    expect(result.current.icon).toBe("/platforms/shopee.png");
    act(() => result.current.onIconError());
    expect(result.current.icon).toBeUndefined();
  });

  it("thử ảnh mới khi chủ trang thay URL sau một ảnh lỗi", () => {
    const { result, rerender } = renderHook(
      ({ source }) => useAffiliatePlatformIcon(source, "/platforms/shopee.png"),
      { initialProps: { source: "https://example.com/old.png" } },
    );
    act(() => result.current.onIconError());
    rerender({ source: "https://example.com/new.png" });
    expect(result.current.icon).toBe("https://example.com/new.png");
  });
});
