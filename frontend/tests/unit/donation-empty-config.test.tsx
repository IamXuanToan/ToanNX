// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DonationPageRenderer } from "@/modules/utilities/components/page/donation-page-renderer";
import { PageDonationEditor } from "@/modules/utilities/components/page/page-donation-editor";
import utilities from "@/modules/utilities/messages/vi.json";
import commonMessages from "@/messages/vi.json";
import type {
  DonationContentConfig,
  DonationQrItem,
  PublicPage,
} from "@/modules/utilities/types/page.types";
import { Button } from "@/shares/components/ui/button";
import { TooltipProvider } from "@/shares/components/ui/tooltip";
import { publicPageFixture } from "../helpers/public-page-fixture";

vi.mock("next-themes", () => ({ useTheme: () => ({ resolvedTheme: "light" }) }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/i18n/navigation", () => ({
  /**
   * Bỏ điều hướng Next khỏi ca kiểm cấu hình QR.
   * @param props - Nội dung liên kết không nằm trong hành vi đang kiểm.
   * @returns Nhãn liên kết để giữ nội dung footer trong DOM.
   */
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/modules/utilities/components/page/donation-public-feed", () => ({
  DonationPublicFeed: () => null,
}));
vi.mock("@/modules/utilities/components/page/page-donation-qr-item-card", () => ({
  /**
   * Giữ callback xóa thật của editor, bỏ phần tạo/xem ảnh QR không thuộc ca kiểm.
   * @param props - Phương thức đang hiển thị và callback xóa khỏi nháp.
   * @returns Dòng có nút xóa để kiểm vòng đời danh sách của form cha.
   */
  PageDonationQrItemCard: ({ item, onDelete }: { item: DonationQrItem; onDelete: () => void }) => (
    <div data-testid="qa-method">
      <span>{item.id}</span>
      <Button onClick={onDelete}>QA remove method</Button>
    </div>
  ),
}));

afterEach(cleanup);

/**
 * Cấp bản dịch thật cho editor và trang công khai.
 * @param props - Nội dung cần kiểm với cùng bản dịch ứng dụng.
 * @returns Provider i18n, không tạo client/provider mạng.
 */
function Wrapper({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider locale="vi" messages={{ ...commonMessages, utilities }}>
      <TooltipProvider>{children}</TooltipProvider>
    </NextIntlClientProvider>
  );
}

/** Tài khoản QA giả dùng phát hiện fallback, không có giao dịch hoặc gọi API ngoài. */
const legacyBank = { bankName: "MBBank", accountNumber: "123000456", accountHolder: "QA ONLY" };
/** Phương thức QR đầy đủ chỉ để kiểm dữ liệu, JSDOM không tải ảnh bên ngoài. */
const method: DonationQrItem = {
  id: "qa-method",
  type: "BANK_TRANSFER",
  title: "QA",
  bankBin: "970422",
  accountNumber: "123000456",
  accountHolder: "QA ONLY",
  isDefault: true,
};

/**
 * Giữ cấu hình như form Page để test thao tác xóa cập nhật rồi render lại.
 * @param props - Cấu hình mở đầu của ca kiểm.
 * @returns Editor cùng output snapshot để kiểm dữ liệu được gửi về form cha.
 */
function Editor({ initial }: { initial: DonationContentConfig }) {
  const [config, setConfig] = useState(initial);
  return (
    <>
      <PageDonationEditor config={config} onChange={setConfig} />
      <output data-testid="qa-config">{JSON.stringify(config)}</output>
    </>
  );
}

/**
 * Dựng renderer theo cấu hình API thuần dữ liệu.
 * @param config - Cấu hình Page công khai, gồm biến thể snake_case cũ khi cần.
 * @returns Kết quả render DOM để kiểm tài khoản và URL mã nhận tiền.
 */
function renderPublic(config: Record<string, unknown>) {
  return render(
    <DonationPageRenderer
      page={publicPageFixture({ contentConfig: config as PublicPage["contentConfig"] })}
    />,
    { wrapper: Wrapper },
  );
}

describe("Danh sách phương thức trống ở editor", () => {
  it.each([undefined, legacyBank])("mảng QR rỗng không khôi phục bankAccount %s", (bankAccount) => {
    render(<Editor initial={{ creator: { name: "", message: "" }, qrCodes: [], bankAccount }} />, {
      wrapper: Wrapper,
    });
    expect(screen.queryByTestId("qa-method")).toBeNull();
    expect(
      screen.getByText(utilities.customPages.pages.donationEditor.emptyQrMethods),
    ).toBeTruthy();
  });
  it("xóa phương thức cuối giữ danh sách rỗng và gỡ tài khoản tương thích cũ", () => {
    render(
      <Editor
        initial={{ creator: { name: "", message: "" }, qrCodes: [method], bankAccount: legacyBank }}
      />,
      { wrapper: Wrapper },
    );
    fireEvent.click(screen.getByRole("button", { name: "QA remove method" }));
    expect(screen.queryByTestId("qa-method")).toBeNull();
    const config = JSON.parse(screen.getByTestId("qa-config").textContent ?? "{}");
    expect(config.qrCodes).toEqual([]);
    expect(config.bankAccount).toBeUndefined();
  });
});

describe("Trang ủng hộ chỉ dùng tài khoản được cấu hình", () => {
  it("cấu hình rỗng không tự dựng QR/tài khoản mẫu", () => {
    const { container } = renderPublic({});
    expect(container.querySelector('img[src*="img.vietqr.io"]')).toBeNull();
    expect(screen.queryByText("9999999999")).toBeNull();
  });
  it("qrCodes rỗng là chủ ý bỏ phương thức, không hồi sinh bankAccount cũ", () => {
    const { container } = renderPublic({ qrCodes: [], bankAccount: legacyBank });
    expect(container.querySelector('img[src*="img.vietqr.io"]')).toBeNull();
    expect(screen.queryByText(legacyBank.accountNumber)).toBeNull();
  });
  it("trang cũ có tài khoản đã cấu hình vẫn dùng đúng số đó", () => {
    const { container } = renderPublic({ bankAccount: legacyBank });
    const image = container.querySelector('img[src*="img.vietqr.io"]');
    expect(image?.getAttribute("src")).toContain("970422-123000456-compact2.svg");
    expect(screen.getByText(legacyBank.accountNumber)).toBeTruthy();
  });
  it("trang cũ Vietcombank không bị tự gán BIN của MBBank", () => {
    const { container } = renderPublic({ bankAccount: { ...legacyBank, bankName: "Vietcombank" } });
    expect(container.querySelector('img[src*="img.vietqr.io"]')?.getAttribute("src")).toContain(
      "970436-123000456-",
    );
  });
  it("ngân hàng cũ chưa nhận diện không tự mặc định sang MBBank", () => {
    const { container } = renderPublic({
      bankAccount: { ...legacyBank, bankName: "QA unknown bank" },
    });
    expect(container.querySelector('img[src*="img.vietqr.io"]')).toBeNull();
  });
  it("phương thức ngân hàng trống không lấy nhầm tài khoản từ cấu hình cũ", () => {
    const { container } = renderPublic({
      qrCodes: [{ ...method, bankBin: "970436", accountNumber: "" }],
      bankAccount: legacyBank,
    });
    expect(container.querySelector('img[src*="img.vietqr.io"]')).toBeNull();
    expect(screen.queryByText(legacyBank.accountNumber)).toBeNull();
  });
  it("mảng số tiền gợi ý rỗng không tự thêm lại các mốc mặc định", () => {
    renderPublic({ qrCodes: [method], suggestedAmounts: [] });
    expect(screen.queryByRole("button", { name: /30\.000/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /50\.000/ })).toBeNull();
  });
});
