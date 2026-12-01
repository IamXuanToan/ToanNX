// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useQuickAddModal } from "@/modules/utilities/components/page/hooks/use-quick-add-modal";
import type { AffiliateItem, PageMetadataResult } from "@/modules/utilities/types/page.types";

const { fetchMetadata } = vi.hoisted(() => ({ fetchMetadata: vi.fn() }));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: { platform: string }) =>
    key === "buyAt" ? `Mua tại ${values?.platform}` : key,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/modules/utilities/hooks/use-fetch-page-metadata", () => ({
  useFetchPageMetadata: () => ({ mutateAsync: fetchMetadata }),
}));

const existing: AffiliateItem = {
  id: "saved",
  displayMode: "link",
  title: "Đã chỉnh tay",
  rawTitle: "Tên từ link",
  description: "Mô tả cũ",
  categoryId: "category",
  destinationUrl: "https://example.com/item",
  platform: "custom",
  imageUrl: "https://example.com/image.png",
  priceConfig: {
    mode: "range",
    amount: 0,
    originalAmount: 100,
    currency: "USD",
    priceNote: "Giá riêng",
  },
  buttonConfig: { label: "Xem chi tiết", openInNewTab: false },
  badge: { text: "Nhãn riêng", tone: "neutral" },
  isFeatured: true,
  sortOrder: 7,
  isVisible: false,
};

describe("Biên tập sản phẩm", () => {
  it("gợi ý cho nơi bán tên dài không vượt giới hạn 100 ký tự của API", () => {
    const { result } = renderHook(() =>
      useQuickAddModal({
        onClose: vi.fn(),
        platforms: [
          {
            id: "long",
            code: "long_shop",
            name: "Cửa hàng ".repeat(20),
            urlPattern: "",
            sortOrder: 0,
            isVisible: true,
          },
        ],
      }),
    );
    act(() => result.current.setPlatform("long_shop"));
    expect(Array.from(result.current.suggestedButtonLabel)).toHaveLength(100);
    expect(result.current.suggestedButtonLabel).toMatch(/^Mua tại Cửa hàng/);
  });
  it("gợi ý nhãn theo nền tảng ngay khi thêm mới, lưu đúng nhãn đang gợi ý", () => {
    const onAdd = vi.fn();
    const { result } = renderHook(() => useQuickAddModal({ onAdd, onClose: vi.fn() }));
    expect(result.current.buttonLabel).toBe("viewProduct");
    act(() => result.current.setPlatform("shopee"));
    expect(result.current.buttonLabel).toBe("Mua tại Shopee");
    act(() => result.current.setPlatform("tiktok"));
    expect(result.current.buttonLabel).toBe("Mua tại TikTok Shop");
    expect(onAdd).not.toHaveBeenCalled();
    act(() => {
      result.current.setUrl("https://example.com/item");
      result.current.setTitle("Sản phẩm");
    });
    act(() => result.current.handleConfirm());
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        buttonConfig: expect.objectContaining({ label: "Mua tại TikTok Shop" }),
      }),
    );
  });

  it("nội dung riêng không bị ghi đè khi đổi nền tảng; Dùng gợi ý khôi phục tự động", () => {
    const { result } = renderHook(() => useQuickAddModal({ onClose: vi.fn() }));
    act(() => {
      result.current.setPlatform("shopee");
      result.current.setButtonLabel("Xem ưu đãi của tôi");
    });
    act(() => result.current.setPlatform("lazada"));
    expect(result.current.buttonLabel).toBe("Xem ưu đãi của tôi");
    expect(result.current.suggestedButtonLabel).toBe("Mua tại Lazada");
    act(() => result.current.resetButtonLabel());
    expect(result.current.buttonLabel).toBe("Mua tại Lazada");
    act(() => result.current.setPlatform("tiki"));
    expect(result.current.buttonLabel).toBe("Mua tại Tiki");
  });

  it("khi sửa nhãn mặc định sẽ đi theo sàn mới, còn nhãn riêng được giữ", () => {
    const onSave = vi.fn();
    const product: AffiliateItem = {
      ...existing,
      displayMode: "product",
      platform: "shopee",
      buttonConfig: { label: "Mua tại Shopee", openInNewTab: true },
    };
    const { result } = renderHook(() =>
      useQuickAddModal({ editingItem: product, onSave, onClose: vi.fn() }),
    );
    act(() => result.current.setPlatform("tiki"));
    expect(result.current.buttonLabel).toBe("Mua tại Tiki");
    act(() => result.current.setButtonLabel("Đặt hàng tại đây"));
    act(() => result.current.setPlatform("lazada"));
    act(() => result.current.handleConfirm());
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ buttonConfig: { label: "Đặt hàng tại đây", openInNewTab: true } }),
    );
  });

  it("nhận diện từ URL cập nhật nhãn tự động nhưng metadata muộn không ghi đè nhãn riêng", async () => {
    let resolve!: (value: PageMetadataResult) => void;
    fetchMetadata.mockReturnValueOnce(
      new Promise<PageMetadataResult>((done) => {
        resolve = done;
      }),
    );
    const { result } = renderHook(() => useQuickAddModal({ onClose: vi.fn() }));
    act(() => result.current.setUrl("https://shopee.vn/item"));
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.handleFetch();
    });
    act(() => result.current.setButtonLabel("Nhãn đang gõ"));
    await act(async () => {
      resolve({
        title: "Sản phẩm",
        description: "",
        imageUrl: null,
        platform: "shopee",
        siteName: "Shopee",
        price: null,
        currency: "VND",
        canonicalUrl: "https://shopee.vn/item",
        destinationUrl: "https://shopee.vn/item",
      });
      await pending;
    });
    expect(result.current.suggestedButtonLabel).toBe("Mua tại Shopee");
    expect(result.current.buttonLabel).toBe("Nhãn đang gõ");
  });

  it("sửa mô tả vẫn giữ toàn bộ cấu hình không đổi, kể cả giá 0 và USD", () => {
    const onSave = vi.fn();
    const { result } = renderHook(() =>
      useQuickAddModal({ editingItem: existing, onSave, onClose: vi.fn() }),
    );
    act(() => result.current.setDescription("Mô tả đã sửa"));
    act(() => result.current.handleConfirm());
    expect(onSave).toHaveBeenCalledWith({ ...existing, description: "Mô tả đã sửa" });
  });

  it("metadata về muộn không ghi đè trường người dùng vừa nhập", async () => {
    let resolve!: (value: PageMetadataResult) => void;
    fetchMetadata.mockReturnValueOnce(
      new Promise<PageMetadataResult>((done) => {
        resolve = done;
      }),
    );
    const { result } = renderHook(() => useQuickAddModal({ onClose: vi.fn() }));
    act(() => result.current.setUrl("https://example.com/new"));
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.handleFetch();
    });
    act(() => {
      result.current.setTitle("Tôi đang nhập");
      result.current.setDescription("Nội dung của tôi");
    });
    await act(async () => {
      resolve({
        title: "Metadata",
        description: "Từ URL",
        imageUrl: null,
        platform: "custom",
        siteName: "",
        price: null,
        currency: "VND",
        canonicalUrl: "https://example.com/new",
        destinationUrl: "https://example.com/new",
      });
      await pending;
    });
    expect(result.current.title).toBe("Tôi đang nhập");
    expect(result.current.description).toBe("Nội dung của tôi");
  });

  it("không áp metadata của URL cũ sau khi đổi URL", async () => {
    let resolve!: (value: PageMetadataResult) => void;
    fetchMetadata.mockReturnValueOnce(
      new Promise<PageMetadataResult>((done) => {
        resolve = done;
      }),
    );
    const { result } = renderHook(() => useQuickAddModal({ onClose: vi.fn() }));
    act(() => result.current.setUrl("https://example.com/old"));
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.handleFetch();
    });
    act(() => result.current.setUrl("https://example.com/new"));
    await act(async () => {
      resolve({
        title: "Cũ",
        description: "Cũ",
        imageUrl: null,
        platform: "custom",
        siteName: "",
        price: null,
        currency: "VND",
        canonicalUrl: "https://example.com/old",
        destinationUrl: "https://example.com/old",
      });
      await pending;
    });
    expect(result.current.title).toBe("");
    expect(result.current.url).toBe("https://example.com/new");
  });
});

describe("Website và shop", () => {
  it("lưu hiệu ứng nhãn riêng và bỏ nhãn khi xóa nội dung", () => {
    const onSave = vi.fn();
    const { result } = renderHook(() =>
      useQuickAddModal({ editingItem: existing, onSave, onClose: vi.fn() }),
    );
    act(() => {
      result.current.setBadgeText("Cao cấp");
      result.current.setBadgeEffect("wiggle");
    });
    act(() => result.current.handleConfirm());
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({
        badge: expect.objectContaining({ text: "Cao cấp", effect: "wiggle" }),
      }),
    );
    act(() => result.current.setBadgeText(""));
    act(() => result.current.handleConfirm());
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ badge: undefined }));
  });
  for (const kind of ["website", "shop"] as const) {
    it(kind + " ẩn giá và có CTA đúng loại; giá nháp không hợp lệ không chặn lưu liên kết", () => {
      const onAdd = vi.fn();
      const { result } = renderHook(() => useQuickAddModal({ onAdd, onClose: vi.fn() }));
      act(() => {
        result.current.setUrl("https://example.com");
        result.current.setTitle("Example");
        result.current.setPrice("invalid");
        result.current.setItemKind(kind);
      });
      act(() => result.current.handleConfirm());
      expect(onAdd).toHaveBeenCalledWith(
        expect.objectContaining({
          displayMode: "link",
          linkType: kind,
          categoryId: "",
          priceConfig: expect.objectContaining({ mode: "hidden" }),
          buttonConfig: expect.objectContaining({
            label: kind === "shop" ? "visitShop" : "visitWebsite",
          }),
        }),
      );
    });
  }

  it("Có thể bỏ phân loại cũ khi sửa nội dung", () => {
    const onSave = vi.fn();
    const { result } = renderHook(() =>
      useQuickAddModal({ editingItem: existing, onSave, onClose: vi.fn() }),
    );
    act(() => result.current.setCategoryId(""));
    act(() => result.current.handleConfirm());
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ categoryId: "" }));
  });
});
