// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import type { FormEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { useInlineLookupSelect } from "@/shares/components/common/hooks/use-inline-lookup-select";
import { ApiError } from "@/shares/lib/api/api-error";
import type { InlineLookupSelectProps } from "@/shares/components/common/inline-lookup-select.types";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => (error: Error) => error.message,
}));

function props(): InlineLookupSelectProps {
  return {
    label: "Nhà cung cấp",
    value: "",
    options: [],
    entries: [],
    can: { read: true, create: true, update: true, delete: true },
    onValueChange: vi.fn(),
    onSave: vi.fn().mockResolvedValue({ id: "new", name: "Mới", isActive: true }),
    onSaved: vi.fn(),
    onDelete: vi.fn(),
    onDeleted: vi.fn(),
  };
}

describe("CRUD danh mục trong form cha", () => {
  it("hai lần submit trong cùng lượt sự kiện chỉ ghi một lần", async () => {
    const input = props();
    let finish!: (entry: InlineLookupSelectProps["entries"][number]) => void;
    input.onSave = vi.fn(
      () =>
        new Promise<InlineLookupSelectProps["entries"][number]>((resolve) => {
          finish = resolve;
        }),
    );
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as FormEvent;
    const { result } = renderHook(() => useInlineLookupSelect(input));
    act(() => result.current.open("create"));
    act(() => result.current.setName("Tên mới"));
    let first!: Promise<void>;
    let second!: Promise<void>;
    act(() => {
      first = result.current.submit(event);
      second = result.current.submit(event);
    });
    expect(input.onSave).toHaveBeenCalledOnce();
    await act(async () => {
      finish({ id: "new", name: "Tên mới", isActive: true });
      await Promise.all([first, second]);
    });
  });

  it("đổi tên không tự bật lại danh mục đã tắt", async () => {
    const input = props();
    const entry = { id: "inactive", name: "Đã tắt", isActive: false };
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as FormEvent;
    const { result } = renderHook(() => useInlineLookupSelect(input));
    act(() => result.current.open("edit", entry));
    act(() => result.current.setName("Tên mới"));
    await act(() => result.current.submit(event));
    expect(input.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ isActive: false, name: "Tên mới" }),
      "inactive",
    );
  });
  it("lỗi URL từ API nằm tại ô URL và giữ nguyên bản nháp", async () => {
    const input = props();
    input.onSave = vi.fn().mockRejectedValue(
      new ApiError({
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Dữ liệu không hợp lệ",
        details: { default_manage_url: ["URL không hợp lệ"] },
      }),
    );
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as FormEvent;
    const { result } = renderHook(() => useInlineLookupSelect(input));
    act(() => result.current.open("create"));
    act(() => {
      result.current.setName("Nhà cung cấp");
      result.current.setDefaultManageUrl("https://sai");
    });
    await act(() => result.current.submit(event));
    expect(result.current.fieldErrors.defaultManageUrl).toBe("URL không hợp lệ");
    expect(result.current.error).toBe("");
    expect(result.current.name).toBe("Nhà cung cấp");
    expect(result.current.mode).toBe("create");
  });
  it("xóa một dòng khác dùng ID dòng đó, không dùng ID đang chọn", async () => {
    const input = props();
    input.selected = { id: "selected", name: "Đang chọn", isActive: true };
    const target = { id: "other", name: "Dòng khác", isActive: true };
    const { result } = renderHook(() => useInlineLookupSelect(input));
    act(() => result.current.openDelete(target));
    await act(() => result.current.remove());
    expect(input.onDelete).toHaveBeenCalledWith("other");
    expect(input.onDeleted).toHaveBeenCalledWith("other");
  });
  it("submit danh mục không gửi form cha, trim tên và giữ URL quản lý", async () => {
    const input = props();
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as FormEvent;
    const { result } = renderHook(() => useInlineLookupSelect(input));
    act(() => result.current.open("create"));
    act(() => {
      result.current.setName("  Mới  ");
      result.current.setDefaultManageUrl("https://example.com/manage");
    });
    await act(() => result.current.submit(event));
    expect(event.stopPropagation).toHaveBeenCalledOnce();
    expect(input.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Mới", defaultManageUrl: "https://example.com/manage" }),
      undefined,
    );
    expect(input.onSaved).toHaveBeenCalledOnce();
    expect(result.current.mode).toBe("create");
  });

  it("lỗi xóa giữ dialog; cho thay thế rồi mới đóng và cập nhật lựa chọn", async () => {
    const input = props();
    input.selected = { id: "old", name: "Cũ", isActive: true };
    input.onDelete = vi
      .fn()
      .mockRejectedValue(new ApiError({ status: 409, code: "CONFLICT", message: "Đang sử dụng" }));
    input.onReplace = vi.fn().mockResolvedValue(undefined);
    input.onReplaced = vi.fn();
    const { result } = renderHook(() => useInlineLookupSelect(input));
    act(() => result.current.openDelete());
    await act(() => result.current.remove());
    expect(result.current.deleting).toBe(true);
    expect(result.current.error).toBe("Đang sử dụng");
    expect(input.onDeleted).not.toHaveBeenCalled();
    act(() => result.current.setReplacementId("replacement"));
    await act(() => result.current.remove());
    expect(input.onReplace).toHaveBeenCalledWith("old", "replacement");
    expect(input.onReplaced).toHaveBeenCalledWith("old", "replacement");
    expect(result.current.deleting).toBe(false);
  });
});
