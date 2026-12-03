// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FINANCE_API_ENDPOINTS } from "@/modules/finance/constants/api-endpoints";
import { useExportIncomes } from "@/modules/finance/hooks/use-export-incomes";
import { incomeService } from "@/modules/finance/services/income.service";
import { apiClient } from "@/shares/lib/api/api-client";
import { downloadBlob } from "@/shares/lib/download-blob";

vi.mock("@/shares/lib/download-blob", () => ({ downloadBlob: vi.fn() }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "export-error",
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

/**
 * Cấp QueryClient riêng để kiểm mutation và tải file sau response thành công.
 * @param props - Nội dung hook cần nhận context.
 * @returns Provider có cache riêng cho mỗi ca kiểm.
 */
function Wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient();
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("Xuất CSV thu nhập", () => {
  it("service giữ search/owner, bỏ phân trang và không sửa snapshot bộ lọc gốc", async () => {
    const blob = new Blob(["header\n"], { type: "text/csv" });
    const getBlob = vi.spyOn(apiClient, "getBlob").mockResolvedValue(blob);
    const filters = { owner: "personal-id", search: "nguyen", page: 3, pageSize: 20 };
    const signal = new AbortController().signal;
    await expect(incomeService.exportCsv(filters, signal)).resolves.toBe(blob);
    expect(getBlob).toHaveBeenCalledExactlyOnceWith(FINANCE_API_ENDPOINTS.incomeExport, {
      query: { owner: "personal-id", search: "nguyen" },
      signal,
    });
    expect(filters.page).toBe(3);
    expect(filters.pageSize).toBe(20);
  });

  it("chỉ bắt đầu tải đúng một lần sau khi API trả Blob", async () => {
    const blob = new Blob(["header\n"], { type: "text/csv" });
    vi.spyOn(incomeService, "exportCsv").mockResolvedValue(blob);
    const { result } = renderHook(useExportIncomes, { wrapper: Wrapper });
    await act(async () => result.current.mutateAsync({ owner: "personal-id", search: "nguyen" }));
    expect(downloadBlob).toHaveBeenCalledExactlyOnceWith(blob, "thu-nhap.csv");
  });

  it("API lỗi không tải nội dung lỗi thành file CSV", async () => {
    vi.spyOn(incomeService, "exportCsv").mockRejectedValue(new Error("Local network failure"));
    const { result } = renderHook(useExportIncomes, { wrapper: Wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({ owner: "personal-id" })).rejects.toThrow();
    });
    expect(downloadBlob).not.toHaveBeenCalled();
  });
});
