// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState, type ReactNode } from "react";

import { DonationContentFields } from "@/modules/utilities/components/page/donation-content-fields";
import { useDonationPageRenderer } from "@/modules/utilities/components/page/hooks/use-donation-page-renderer";
import utilities from "@/modules/utilities/messages/vi.json";
import type { DonationContentConfig } from "@/modules/utilities/types/page.types";

afterEach(cleanup);

/**
 * Cấp bản dịch thật cho hook và form Donate.
 * @param props - Nội dung kiểm thử.
 * @returns Provider bản dịch tiếng Việt.
 */
function Wrapper({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider locale="vi" messages={{ utilities }}>
      {children}
    </NextIntlClientProvider>
  );
}

/**
 * Giữ nháp form như caller tạo/sửa trang.
 * @returns Form có trạng thái thật.
 */
function ContentForm() {
  const [config, setConfig] = useState<DonationContentConfig>({
    creator: { name: "", message: "" },
  });
  return <DonationContentFields config={config} onChange={setConfig} />;
}

describe("Donation content", () => {
  it("giữ tiền tố donate cho trang cũ", () => {
    const { result } = renderHook(() => useDonationPageRenderer(), { wrapper: Wrapper });
    expect(result.current.transferNote).toBe("donate");
  });

  it("cho bỏ tiền tố và cấu hình lời nhắn mặc định", () => {
    const { result } = renderHook(
      () => useDonationPageRenderer([], "", 10000, "multiple", "", "Cam on"),
      { wrapper: Wrapper },
    );
    expect(result.current.transferNote).toBe("Cam on");
    act(() => result.current.handleCustomNoteChange("Loi rieng"));
    expect(result.current.transferNote).toBe("Loi rieng");
    act(() => result.current.handleCustomNoteChange(""));
    expect(result.current.transferNote).toBe("Cam on");
  });

  it("không lặp tiền tố nhưng không nuốt từ có chung đầu", () => {
    const { result } = renderHook(
      () => useDonationPageRenderer([], "", 10000, "multiple", "Cafe", "CAFE hello"),
      { wrapper: Wrapper },
    );
    expect(result.current.transferNote).toBe("CAFE hello");
    act(() => result.current.handleCustomNoteChange("Cafeteria"));
    expect(result.current.transferNote).toBe("Cafe Cafeteria");
  });

  it("giữ nhãn mức tiền và lời nhập tay, sao chép đúng nội dung QR", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const { result } = renderHook(
      () => useDonationPageRenderer([], "", 10000, "multiple", "Ủng hộ", "Mặc định"),
      { wrapper: Wrapper },
    );
    act(() => result.current.handleSelectPresetAmount(30000, "Cà phê"));
    expect(result.current.transferNote).toBe("Ủng hộ Cà phê");
    act(() => result.current.handleCustomNoteChange("Chúc bạn luôn vui vẻ và thành công mỗi ngày"));
    act(() => result.current.handleSelectPresetAmount(50000, "Bữa sáng"));
    expect(result.current.transferNote).toContain("Chúc bạn");
    await act(() => result.current.handleCopyNote());
    expect(writeText).toHaveBeenCalledWith(result.current.vietQrNote);
    expect(result.current.vietQrNote.length).toBeLessThanOrEqual(30);
  });

  it("form cho xóa tiền tố và nhập nội dung riêng", () => {
    render(<ContentForm />, { wrapper: Wrapper });
    const prefix = screen.getByLabelText("Tiền tố nội dung chuyển khoản");
    fireEvent.change(prefix, { target: { value: "" } });
    expect((prefix as HTMLInputElement).value).toBe("");
    fireEvent.change(screen.getByLabelText("Lời ngỏ ủng hộ"), {
      target: { value: "Nội dung riêng" },
    });
    expect(screen.getByDisplayValue("Nội dung riêng")).toBeTruthy();
    fireEvent.click(screen.getByText("Tùy chỉnh các đoạn chữ trên trang"));
    expect(
      screen.getByPlaceholderText(utilities.customPages.donation.transferNoteLabel),
    ).toBeTruthy();
  });
});
