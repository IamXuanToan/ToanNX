// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { subscriptionSchema } from "@/modules/workspace/schemas/subscription.schema";
import { useSubscriptionForm } from "@/modules/workspace/components/subscription/hooks/use-subscription-form";
import { ApiError } from "@/shares/lib/api/api-error";
import type { Subscription } from "@/modules/workspace/types/subscription.types";

const { save, currencies } = vi.hoisted(() => ({
  save: vi.fn(),
  currencies: {
    data: undefined as
      { id: string; isBase: boolean; isActive: boolean; code: string; name: string }[] | undefined,
  },
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/modules/system/hooks/use-currency-options", () => ({
  useCurrencyOptions: () => currencies,
}));
vi.mock("@/modules/workspace/hooks/use-save-subscription", () => ({
  useSaveSubscription: () => ({ mutateAsync: save, isPending: false }),
}));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "root error",
}));

const values = {
  name: "Dịch vụ",
  provider: "",
  category: "OTHER",
  billingCycle: "MONTHLY",
  customCycleDays: "",
  anchorDay: "",
  amount: "0",
  currencyId: "currency",
  exchangeRate: "",
  renewDate: "2026-12-31",
  autoRenew: false,
  paymentMethod: "",
  manageUrl: "",
  reminderDaysBefore: [7, 3, 0],
  isActive: true,
  notes: "",
} as const;

afterEach(() => {
  vi.clearAllMocks();
  currencies.data = undefined;
});

describe("Schema dịch vụ", () => {
  const schema = subscriptionSchema((key) => key);
  it("cho phép mức phí bằng 0 và nhắc đúng ngày hạn", () => {
    expect(schema.safeParse(values).success).toBe(true);
  });
  it.each(["-1", "1.123", "10000000000000000"])(
    "chặn phí ngoài giới hạn %s tại ô phí",
    (amount) => {
      const parsed = schema.safeParse({ ...values, amount });
      expect(parsed.success).toBe(false);
      if (!parsed.success) expect(parsed.error.issues[0].path).toEqual(["amount"]);
    },
  );
  it("gắn lỗi chu kỳ tùy chỉnh vào số ngày", () => {
    const parsed = schema.safeParse({
      ...values,
      billingCycle: "CUSTOM_DAYS",
      customCycleDays: "3651",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.error.issues[0].path).toEqual(["customCycleDays"]);
  });
  it.each([-1, 366, 1.5])("chặn mốc nhắc không hợp lệ %s", (day) => {
    expect(schema.safeParse({ ...values, reminderDaysBefore: [day] }).success).toBe(false);
  });
});

describe("State form dịch vụ", () => {
  it("mở sửa giữ tỷ giá bằng 1 và lấy URL quản lý từ nhà cung cấp theo contract", async () => {
    const subscription: Subscription = {
      ...values,
      id: "sub-qa",
      ownerId: "owner",
      ownerEmail: "qa@example.test",
      ownerName: "QA",
      ownerUsername: "qa",
      customCycleDays: null,
      anchorDay: 31,
      amount: "100.00",
      exchangeRate: "1.000000",
      currencyCode: "USD",
      currencySymbol: "$",
      currencyDecimalPlaces: 2,
      amountVnd: "100",
      createdAt: "2026-12-02T00:00:00Z",
      updatedAt: "2026-12-02T00:00:00Z",
      reminderDaysBefore: [7, 3, 0],
      manageUrl: "https://account.example.test/custom",
      providerRef: {
        id: "provider-qa",
        ownerId: "owner",
        name: "QA provider",
        isActive: true,
        sortOrder: 0,
        defaultManageUrl: "https://provider.example.test/default",
        createdAt: "2026-12-02T00:00:00Z",
        updatedAt: "2026-12-02T00:00:00Z",
      },
    };
    save.mockResolvedValue({ ...subscription, notes: "QA updated note" });
    const { result } = renderHook(() => useSubscriptionForm(subscription));
    act(() => result.current.form.setValue("notes", "QA updated note", { shouldDirty: true }));
    await act(async () => {
      await result.current.onSubmit();
    });
    expect(save.mock.calls[0][0].manageUrl).toBe(subscription.providerRef?.defaultManageUrl);
    expect(save.mock.calls[0][0].exchangeRate).toBe("1.000000");
    expect(result.current.form.getValues("notes")).toBe("QA updated note");
    expect(result.current.form.getFieldState("notes").isDirty).toBe(false);
  });

  it("hai submit dịch vụ trước khi pending render chỉ lưu một lần", async () => {
    let finish!: (value: unknown) => void;
    save.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { result } = renderHook(() => useSubscriptionForm());
    act(() => result.current.form.reset({ ...values, reminderDaysBefore: [7] }));
    let first!: Promise<void>, second!: Promise<void>;
    await act(async () => {
      first = result.current.onSubmit();
      second = result.current.onSubmit();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    const calls = save.mock.calls.length;
    await act(async () => {
      finish({ id: "saved" });
      await Promise.all([first, second]);
    });
    expect(calls).toBe(1);
  });
  it("URL quản lý luôn theo nhà cung cấp vừa chọn và xóa khi nhà cung cấp không có URL", () => {
    const { result } = renderHook(() => useSubscriptionForm());
    act(() =>
      result.current.selectLookup(
        "provider",
        { id: "a", name: "A", isActive: true, defaultManageUrl: "https://example.com/a" },
        "A",
      ),
    );
    expect(result.current.form.getValues("manageUrl")).toBe("https://example.com/a");
    act(() =>
      result.current.selectLookup(
        "provider",
        { id: "b", name: "B", isActive: true, defaultManageUrl: "https://example.com/b" },
        "B",
      ),
    );
    expect(result.current.form.getValues("manageUrl")).toBe("https://example.com/b");
    act(() => result.current.selectLookup("provider", { id: "c", name: "C", isActive: true }, "C"));
    expect(result.current.form.getValues("manageUrl")).toBe("");
  });
  it("giữ dữ liệu đang gõ khi tiền tệ tải xong và tải lại", async () => {
    const { result, rerender } = renderHook(() => useSubscriptionForm());
    await act(async () => {
      await result.current.form.trigger("currencyId");
    });
    expect(result.current.form.getFieldState("currencyId").error).toBeDefined();
    act(() => result.current.form.setValue("name", "Bản nháp đang gõ", { shouldDirty: true }));
    currencies.data = [{ id: "vnd", isBase: true, isActive: true, code: "VND", name: "Đồng" }];
    rerender();
    await waitFor(() => expect(result.current.form.getValues("currencyId")).toBe("vnd"));
    await waitFor(() =>
      expect(result.current.form.getFieldState("currencyId").error).toBeUndefined(),
    );
    currencies.data = [...currencies.data];
    rerender();
    expect(result.current.form.getValues("name")).toBe("Bản nháp đang gõ");
  });
  it("đưa lỗi tham chiếu từ API xuống ô phương thức thanh toán", async () => {
    save.mockRejectedValueOnce(
      new ApiError({
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Lỗi",
        details: { payment_method_ref_id: ["Danh mục đã tắt sử dụng."] },
      }),
    );
    const { result } = renderHook(() => useSubscriptionForm());
    act(() => result.current.form.reset({ ...values, reminderDaysBefore: [7] }));
    await act(async () => {
      await result.current.onSubmit();
    });
    expect(result.current.form.getFieldState("paymentMethod").error?.message).toBe(
      "Danh mục đã tắt sử dụng.",
    );
    expect(result.current.form.getFieldState("paymentMethodRefId").error).toBeUndefined();
  });
  it("chỉ hiện ngày cố định với chu kỳ theo tháng", () => {
    const { result } = renderHook(() => useSubscriptionForm());
    expect(result.current.usesAnchorDay).toBe(true);
    act(() => result.current.form.setValue("billingCycle", "WEEKLY"));
    expect(result.current.usesAnchorDay).toBe(false);
    act(() => result.current.form.setValue("billingCycle", "CUSTOM_DAYS"));
    expect(result.current.usesAnchorDay).toBe(false);
  });
});
