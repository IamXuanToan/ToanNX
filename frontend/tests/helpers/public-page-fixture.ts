import type { PublicPage } from "@/modules/utilities/types/page.types";

/**
 * Tạo trang công khai giả để kiểm renderer, không mang URL hoặc tài khoản ngoài.
 * @param overrides - Các trường cần đổi riêng trong từng ca kiểm.
 * @returns Trang có contract đầy đủ và cấu hình nội dung rỗng mặc định.
 */
export function publicPageFixture(overrides: Partial<PublicPage> = {}): PublicPage {
  return {
    id: "qa-page",
    segment: "p",
    slug: "qa-page",
    status: "PUBLISHED",
    preview: true,
    title: "QA page",
    description: "QA",
    canonicalUrl: "",
    seoTitle: "",
    seoDescription: "",
    avatarUrl: null,
    coverUrl: null,
    theme: {},
    pageType: "DONATION",
    templateKey: "product_grid",
    templateVersion: 1,
    contentConfig: {},
    styleConfig: {},
    responsiveConfig: {},
    content: { type: "doc", content: [] },
    ...overrides,
  };
}
