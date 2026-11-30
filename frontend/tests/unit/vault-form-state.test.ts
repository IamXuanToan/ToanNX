// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useVaultItemForm } from "@/modules/workspace/components/vault-item/hooks/use-vault-item-form";
import { vaultItemSchema } from "@/modules/workspace/schemas/vault-item.schema";
import type { VaultItem } from "@/modules/workspace/types/vault-item.types";
import { ApiError } from "@/shares/lib/api/api-error";

const { state, save, push } = vi.hoisted(() => ({
  state: { options: [] as Record<string, unknown>[] },
  save: vi.fn(),
  push: vi.fn(),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/modules/system/hooks/use-permission", () => ({ usePermission: () => true }));
vi.mock("@/modules/workspace/hooks/use-workspace-options", () => ({
  useWorkspaceOptions: () => ({ data: state.options }),
}));
vi.mock("@/modules/workspace/hooks/use-save-vault-item", () => ({
  useSaveVaultItem: () => ({ mutateAsync: save, isPending: false }),
}));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "Lỗi lưu",
}));

beforeEach(() => {
  state.options = [];
  vi.clearAllMocks();
  save.mockResolvedValue({ id: "saved" });
});

it("tải danh mục chọn ID DB mặc định và giữ nội dung đang nhập", async () => {
  const { result, rerender } = renderHook(() => useVaultItemForm());
  act(() => {
    result.current.form.setValue("title", "Tài khoản QA");
    result.current.form.setValue("secret", "qa-secret");
  });
  state.options = [{ id: "db-account", semanticCode: "ACCOUNT", isActive: true }];
  rerender();
  await waitFor(() => expect(result.current.form.getValues("categoryRefId")).toBe("db-account"));
  expect(result.current.form.getValues("title")).toBe("Tài khoản QA");
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({ categoryRefId: "db-account", title: "Tài khoản QA" }),
  );
});

it("lỗi FK hiện tại Phân loại, sửa lựa chọn sẽ xóa lỗi mà giữ nháp", async () => {
  save.mockRejectedValue(
    new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Sai danh mục",
      details: { category_ref_id: ["Danh mục đã tắt"] },
    }),
  );
  const { result } = renderHook(() => useVaultItemForm());
  act(() => {
    result.current.form.setValue("title", "QA");
    result.current.form.setValue("secret", "qa-secret");
  });
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(result.current.form.getFieldState("category").error?.message).toBe("Danh mục đã tắt");
  expect(result.current.form.getValues("secret")).toBe("qa-secret");
  await act(async () => {
    result.current.selectLookup("category", { id: "other", name: "Khác", isActive: true }, "OTHER");
  });
  expect(result.current.form.getFieldState("category").error).toBeUndefined();
});

it("sửa không nhập bí mật thì không gửi secret lên API", async () => {
  const item = {
    id: "existing",
    title: "QA",
    category: "SERVER",
    categoryRef: null,
    username: "",
    url: "",
    notes: "",
    tags: [],
  } as unknown as VaultItem;
  const { result } = renderHook(() => useVaultItemForm(item));
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(save).toHaveBeenCalledTimes(1);
  expect(save.mock.calls[0][0]).not.toHaveProperty("secret");
  expect(push).not.toHaveBeenCalled();
});

it("schema bắt lỗi bắt buộc/URL và nhận bí mật 10000 ký tự khớp API", () => {
  const schema = vaultItemSchema((key) => key, true);
  const base = {
    title: "QA",
    category: "ACCOUNT",
    username: "",
    secret: "s".repeat(10000),
    url: "",
    notes: "",
    tags: [],
  };
  expect(schema.safeParse(base).success).toBe(true);
  expect(schema.safeParse({ ...base, secret: "s".repeat(10001) }).success).toBe(false);
  const invalid = schema.safeParse({ ...base, title: " ", secret: "", url: "abc" });
  expect(invalid.success).toBe(false);
  if (!invalid.success)
    expect(invalid.error.issues.map((issue) => issue.path[0])).toEqual(
      expect.arrayContaining(["title", "secret", "url"]),
    );
});
