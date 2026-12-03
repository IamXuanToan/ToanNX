// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePageDonationQrDialog } from "@/modules/utilities/components/page/hooks/use-page-donation-qr-dialog";
import type { DonationQrItem } from "@/modules/utilities/types/page.types";
import type { FormEvent } from "react";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/shares/config/env", () => ({ env: { apiBaseUrl: "https://api.example.test/api/v1" } }));
vi.mock("@/modules/utilities/hooks/use-qr-banks", () => ({
  useQrBanks: () => ({ data: [{ bin: "970422", shortName: "MBBank" }], isPending: false }),
}));
const save = vi.fn(),
  close = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** Phương thức QA không tạo giao dịch hoặc gọi ảnh ngân hàng trong JSDOM. */
const item: DonationQrItem = {
  id: "qa-qr",
  type: "BANK_TRANSFER",
  title: "QA",
  bankBin: "970422",
  bankName: "MBBank",
  accountNumber: "123000456",
  accountHolder: "QA ONLY",
  webhookEnabled: true,
  webhookToken: "qa-public-placeholder",
  design: { foreground: "#112233", size: 600 },
  logoId: "qa-logo",
  logoUrl: "/qa-logo.png",
};

it("sửa tiêu đề không xóa thiết kế và logo đã lưu", async () => {
  const { result } = renderHook(() =>
    usePageDonationQrDialog({ initialItem: item, onSave: save, onClose: close }),
  );
  act(() => result.current.setTitle("QA edited"));
  await act(async () => {
    await result.current.handleSubmit();
  });
  expect(save).toHaveBeenCalledOnce();
  expect(save.mock.calls[0][0]).toMatchObject({
    id: item.id,
    title: "QA edited",
    design: item.design,
    logoId: item.logoId,
    logoUrl: item.logoUrl,
  });
});
it("tài khoản chưa nhập không sinh ảnh nhận tiền mẫu", () => {
  const { result } = renderHook(() => usePageDonationQrDialog({ onSave: save, onClose: close }));
  act(() => vi.advanceTimersByTime(300));
  expect(result.current.previewSvg).toBe("");
});
it("tài khoản sai định dạng không được lưu hay biến thành QR tài khoản khác", async () => {
  const { result } = renderHook(() =>
    usePageDonationQrDialog({
      initialItem: { ...item, accountNumber: "?" },
      onSave: save,
      onClose: close,
    }),
  );
  act(() => vi.advanceTimersByTime(300));
  expect(result.current.previewSvg).toBe("");
  await act(async () => {
    await result.current.handleSubmit();
  });
  expect(save).not.toHaveBeenCalled();
});
it("URL webhook dùng origin backend cấu hình, không lấy origin trang FE", () => {
  const { result } = renderHook(() =>
    usePageDonationQrDialog({ initialItem: item, onSave: save, onClose: close }),
  );
  expect(result.current.webhookUrl).toBe(
    "https://api.example.test/api/v1/utilities/donations/webhook/qa-public-placeholder",
  );
});
it("mở phương thức cũ không nhận diện ngân hàng thì không đoán BIN MBBank", () => {
  const { result } = renderHook(() =>
    usePageDonationQrDialog({
      initialItem: { ...item, bankBin: undefined, bankName: "QA unknown bank" },
      onSave: save,
      onClose: close,
    }),
  );
  act(() => vi.advanceTimersByTime(300));
  expect(result.current.bankBin).toBe("");
  expect(result.current.previewSvg).toBe("");
});
it("submit form con chặn lan sự kiện và bỏ lần gửi trùng cùng lượt", async () => {
  const { result } = renderHook(() =>
    usePageDonationQrDialog({ initialItem: item, onSave: save, onClose: close }),
  );
  const preventDefault = vi.fn(),
    stopPropagation = vi.fn();
  const event = { preventDefault, stopPropagation } as unknown as FormEvent;
  await act(async () => {
    await Promise.all([result.current.handleSubmit(event), result.current.handleSubmit(event)]);
  });
  expect(preventDefault).toHaveBeenCalledTimes(2);
  expect(stopPropagation).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();
});
