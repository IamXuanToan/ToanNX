// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useWorkspaceOptionSelect } from "@/modules/workspace/components/workspace-option/hooks/use-workspace-option-select";
import type { WorkspaceOptionSelectProps } from "@/modules/workspace/types/workspace-option.types";

const { data, save } = vi.hoisted(() => ({ data: [] as Record<string, unknown>[], save: vi.fn() }));
vi.mock("@/modules/system/hooks/use-permission", () => ({ usePermission: () => true }));
vi.mock("@/modules/workspace/hooks/use-workspace-options", () => ({
  useWorkspaceOptions: () => ({ data, isLoading: false, isError: false }),
}));
vi.mock("@/modules/workspace/hooks/use-save-workspace-option", () => ({
  useSaveWorkspaceOption: () => ({ mutateAsync: save }),
}));
vi.mock("@/modules/workspace/hooks/use-delete-workspace-option", () => ({
  useDeleteWorkspaceOption: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("@/modules/workspace/hooks/use-replace-workspace-option", () => ({
  useReplaceWorkspaceOption: () => ({ mutateAsync: vi.fn() }),
}));
const props = (): WorkspaceOptionSelectProps => ({
  kind: "ASSET_CATEGORY",
  label: "Nhóm",
  legacyValue: "OTHER",
  legacyOptions: [
    { value: "OTHER", label: "Khác" },
    { value: "PHONE", label: "Điện thoại" },
  ],
  onSelectionChange: vi.fn(),
});
beforeEach(() => {
  data.splice(0);
  vi.clearAllMocks();
});

it("DB trống không tự ghép enum hoặc snapshot vào danh sách", () => {
  const { result } = renderHook(() => useWorkspaceOptionSelect(props()));
  expect(result.current.options).toEqual([]);
  expect(result.current.entries).toEqual([]);
  expect(result.current.value).toBe("");
  expect(result.current.placeholder).toBe("Khác");
  expect(save).not.toHaveBeenCalled();
});
it("snapshot khớp semantic DB không trở thành lựa chọn khi thiếu FK", () => {
  data.push({ id: "saved", name: "Khác", semanticCode: "OTHER", isActive: true });
  const { result } = renderHook(() => useWorkspaceOptionSelect(props()));
  expect(result.current.value).toBe("");
  expect(result.current.selected).toBeUndefined();
  expect(result.current.placeholder).toBe("Khác");
});
it("chỉ chọn ID bản ghi DB, mục ngoài không được tự tạo hoặc chọn", () => {
  const input = props();
  data.push({
    id: "persisted",
    kind: "ASSET_CATEGORY",
    name: "Tên đã sửa trên DB",
    semanticCode: "OTHER",
    isActive: true,
  });
  const { result } = renderHook(() => useWorkspaceOptionSelect(input));
  expect(result.current.options).toEqual([
    { value: "ref:persisted", label: "Tên đã sửa trên DB", disabled: false },
  ]);
  result.current.onValueChange("legacy:PHONE");
  expect(input.onSelectionChange).not.toHaveBeenCalled();
  result.current.onValueChange("ref:persisted");
  expect(input.onSelectionChange).toHaveBeenCalledWith(data[0], "OTHER");
});
it("thêm nhanh chờ mutation lưu DB, sau đó chọn đúng ID đã lưu", async () => {
  const input = props(),
    entry = { id: "saved-id", name: "Thiết bị mới", semanticCode: "OTHER", isActive: true };
  save.mockResolvedValue(entry);
  const { result } = renderHook(() => useWorkspaceOptionSelect(input));
  const saved = await result.current.onSave({
    name: entry.name,
    isActive: true,
    semanticCode: "OTHER",
    defaultManageUrl: "",
  });
  expect(save).toHaveBeenCalledWith({
    id: undefined,
    input: { name: entry.name, isActive: true, kind: "ASSET_CATEGORY", semanticCode: "OTHER" },
  });
  result.current.onSaved(saved);
  expect(input.onSelectionChange).toHaveBeenCalledWith(entry, "OTHER");
});
