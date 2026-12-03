// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useFormFiles } from "@/shares/hooks/use-form-files";

/** Metadata đủ kiểm danh tính tệp, không chứa nội dung hoặc URL storage. */
const fileA = { id: "a", name: "a.pdf" },
  fileB = { id: "b", name: "b.pdf" };

it("đổi bản ghi nhận file B và không giữ metadata nháp của A", () => {
  const onChange = vi.fn();
  const { result, rerender } = renderHook(
    ({ id, ids, files }) =>
      useFormFiles({ recordId: id, selectedIds: ids, sourceFiles: files, onChange }),
    { initialProps: { id: "record-a", ids: ["a"], files: [fileA] } },
  );
  act(() => result.current.addFiles([{ id: "draft-a", name: "draft.pdf" }]));
  rerender({ id: "record-b", ids: ["b"], files: [fileB] });
  expect(result.current.files).toEqual([fileB]);
});

it("snapshot mới cùng ID cập nhật tên, giữ thứ tự ID form", () => {
  const { result, rerender } = renderHook(
    ({ files }) =>
      useFormFiles({
        recordId: "record",
        selectedIds: ["b", "a"],
        sourceFiles: files,
        onChange: vi.fn(),
      }),
    { initialProps: { files: [fileA, fileB] } },
  );
  rerender({ files: [{ ...fileA, name: "renamed.pdf" }, fileB] });
  expect(result.current.files.map((file) => file.name)).toEqual(["b.pdf", "renamed.pdf"]);
});

it("thêm cùng file nhiều lần chỉ gửi một ID, bỏ tệp chỉ cập nhật liên kết", () => {
  const onChange = vi.fn();
  const { result, rerender } = renderHook(
    ({ ids }) =>
      useFormFiles({ recordId: "record", selectedIds: ids, sourceFiles: [fileA], onChange }),
    { initialProps: { ids: ["a"] } },
  );
  act(() => result.current.addFiles([fileA, fileB, fileB]));
  expect(onChange).toHaveBeenLastCalledWith(["a", "b"]);
  rerender({ ids: ["a", "b"] });
  expect(result.current.files).toEqual([fileA, fileB]);
  act(() => result.current.removeFile("a"));
  expect(onChange).toHaveBeenLastCalledWith(["b"]);
});

it("chỉ hiển thị tệp có ID đang chọn, không lộ file API còn lại", () => {
  const { result } = renderHook(() =>
    useFormFiles({
      recordId: "record",
      selectedIds: ["b"],
      sourceFiles: [fileA, fileB],
      onChange: vi.fn(),
    }),
  );
  expect(result.current.files).toEqual([fileB]);
});
