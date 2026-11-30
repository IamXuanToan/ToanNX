// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { usePageAffiliatePlatformsEditor } from "@/modules/utilities/components/page/hooks/use-page-affiliate-platforms-editor";
import {
  getAffiliatePlatformPattern,
  matchAffiliatePlatformByUrl,
} from "@/modules/utilities/constants/affiliate-platforms";
import { getAffiliateItemKind } from "@/modules/utilities/lib/affiliate-item-display";
import type { AffiliatePlatformConfig } from "@/modules/utilities/types/page.types";

const platform: AffiliatePlatformConfig = {
  id: "p1",
  name: "Website",
  code: "website",
  urlPattern: "",
  websiteUrl: "https://example.com",
  iconUrl: "",
  color: "#123456",
  sortOrder: 0,
  isVisible: true,
};

function setup(disabled = false) {
  const onAdd = vi.fn(),
    onUpdate = vi.fn();
  return {
    ...renderHook(() =>
      usePageAffiliatePlatformsEditor({ platforms: [platform], onAdd, onUpdate, disabled }),
    ),
    onAdd,
    onUpdate,
  };
}

describe("Nền tảng của trang", () => {
  it("Hủy bỏ toàn bộ nháp tên, website, ảnh, màu, mã và mẫu URL", () => {
    const { result, onUpdate } = setup();
    act(() => result.current.start(platform));
    for (const [key, value] of Object.entries({
      name: "Changed",
      websiteUrl: "https://new.example",
      iconUrl: "/brand/logo.png",
      color: "#FF0000",
      code: "changed",
      urlPattern: "changed",
    })) {
      act(() => result.current.patch(key as keyof typeof result.current.draft, value));
    }
    act(() => result.current.cancel());
    expect(onUpdate).not.toHaveBeenCalled();
    act(() => result.current.start(platform));
    expect(result.current.draft).toMatchObject(platform);
  });

  it("Lưu đủ mọi trường và đóng chế độ sửa", () => {
    const { result, onUpdate } = setup();
    act(() => result.current.start(platform));
    act(() => result.current.patch("color", "#654321"));
    act(() => result.current.patch("websiteUrl", "https://new.example"));
    act(() => result.current.save());
    expect(onUpdate).toHaveBeenCalledWith(
      "p1",
      expect.objectContaining({
        color: "#654321",
        websiteUrl: "https://new.example",
        code: "website",
      }),
    );
    expect(result.current.editingId).toBeNull();
  });

  it("Tạo mã từ tên, tự nhận diện website khi không nhập regex", () => {
    const { result, onAdd } = setup();
    act(() => result.current.start());
    act(() => result.current.patch("name", "Cửa hàng mới"));
    act(() => result.current.patch("websiteUrl", "https://shop.example"));
    act(() => result.current.save());
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "cua_hang_moi",
        urlPattern: "",
        websiteUrl: "https://shop.example",
      }),
    );
  });

  it("Chặn trùng mã, URL không an toàn và regex sai; giữ nháp khi có lỗi", () => {
    const { result, onAdd } = setup();
    act(() => result.current.start());
    act(() => result.current.patch("name", "Website"));
    act(() => result.current.save());
    expect(result.current.error).toBe("duplicateCodeError");
    act(() => result.current.patch("code", "new"));
    act(() => result.current.patch("websiteUrl", "javascript:alert(1)"));
    act(() => result.current.save());
    expect(result.current.error).toBe("invalidWebsiteError");
    act(() => result.current.patch("websiteUrl", "https://example.org"));
    act(() => result.current.patch("urlPattern", "[("));
    act(() => result.current.save());
    expect(result.current.error).toBe("invalidRegexError");
    expect(result.current.adding).toBe(true);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("Chế độ chỉ xem không cho thêm hoặc cập nhật", () => {
    const { result, onAdd, onUpdate } = setup(true);
    act(() => {
      result.current.start(platform);
      result.current.save();
    });
    expect(result.current.editingId).toBeNull();
    expect(onAdd).not.toHaveBeenCalled();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("Đổi website tự đổi nhận diện; không nhận nhầm tên miền hoặc URL trong query", () => {
    expect(getAffiliatePlatformPattern(platform)).not.toBe("");
    expect(matchAffiliatePlatformByUrl("https://www.example.com/path", [platform])).toBe("website");
    expect(matchAffiliatePlatformByUrl("https://example.com.evil.test", [platform])).toBe("custom");
    expect(
      matchAffiliatePlatformByUrl("https://evil.test/?url=https://example.com", [platform]),
    ).toBe("custom");
    const changed = { ...platform, websiteUrl: "https://next.example" };
    expect(matchAffiliatePlatformByUrl("https://example.com", [changed])).toBe("custom");
    expect(matchAffiliatePlatformByUrl("https://next.example", [changed])).toBe("website");
  });

  it("Dữ liệu link cũ là website, sản phẩm và shop giữ đúng loại", () => {
    expect(getAffiliateItemKind({ displayMode: "link" })).toBe("website");
    expect(getAffiliateItemKind({ displayMode: "link", linkType: "shop" })).toBe("shop");
    expect(getAffiliateItemKind({ displayMode: "product", linkType: "shop" })).toBe("product");
  });
});
