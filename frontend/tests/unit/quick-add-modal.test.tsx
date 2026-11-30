// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useQuickAddModal } from "@/modules/utilities/components/page/hooks/use-quick-add-modal";
import type { AffiliateItem, PageMetadataResult } from "@/modules/utilities/types/page.types";

const { fetchMetadata } = vi.hoisted(() => ({ fetchMetadata: vi.fn() }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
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
