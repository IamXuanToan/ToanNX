// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";

import { useRecordForm } from "@/shares/hooks/use-record-form";

/** Dữ liệu nhỏ kiểm ranh giới UUID, trường dirty và trường chưa sửa. */
type Values = { name: string; referenceId: string };

it("tải lại cùng UUID giữ nháp dirty và cập nhật FK chưa sửa", async () => {
  const { result, rerender } = renderHook(
    ({ values }) =>
      useRecordForm<Values>({
        recordId: "a",
        defaultValues: { name: "", referenceId: "" },
        values,
      }),
    { initialProps: { values: { name: "Đã lưu", referenceId: "old" } } },
  );
  act(() => result.current.setValue("name", "Nháp đang gõ", { shouldDirty: true }));
  rerender({ values: { name: "Đã lưu", referenceId: "replacement" } });
  await waitFor(() => expect(result.current.getValues("referenceId")).toBe("replacement"));
  expect(result.current.getValues("name")).toBe("Nháp đang gõ");
  expect(result.current.getFieldState("name").isDirty).toBe(true);
});

it("đổi UUID bỏ nháp bản ghi cũ và nhận dữ liệu mới", async () => {
  const { result, rerender } = renderHook(
    ({ id, values }) =>
      useRecordForm<Values>({ recordId: id, defaultValues: { name: "", referenceId: "" }, values }),
    { initialProps: { id: "a", values: { name: "A", referenceId: "a-ref" } } },
  );
  act(() => result.current.setValue("name", "Nháp A", { shouldDirty: true }));
  rerender({ id: "b", values: { name: "B", referenceId: "b-ref" } });
  await waitFor(() =>
    expect(result.current.getValues()).toEqual({ name: "B", referenceId: "b-ref" }),
  );
  expect(result.current.getFieldState("name").isDirty).toBe(false);
});

it("từ bản ghi trở về tạo mới không dùng giá trị/default của bản ghi cũ", async () => {
  const { result, rerender } = renderHook(
    ({ id, values }: { id?: string; values?: Values }) =>
      useRecordForm<Values>({ recordId: id, defaultValues: { name: "", referenceId: "" }, values }),
    {
      initialProps: { id: "a", values: { name: "A", referenceId: "a-ref" } } as {
        id?: string;
        values?: Values;
      },
    },
  );
  act(() => result.current.setValue("name", "Nháp A", { shouldDirty: true }));
  rerender({});
  await waitFor(() => expect(result.current.getValues()).toEqual({ name: "", referenceId: "" }));
  expect(result.current.getFieldState("name").isDirty).toBe(false);
});

it("xác nhận lưu dùng snapshot server và xóa dirty tường minh", () => {
  const { result } = renderHook(() =>
    useRecordForm<Values>({
      recordId: "a",
      defaultValues: { name: "", referenceId: "" },
      values: { name: "A", referenceId: "old" },
    }),
  );
  act(() => result.current.setValue("name", " Nháp A ", { shouldDirty: true }));
  act(() =>
    result.current.reset(
      { name: "Nháp A", referenceId: "server-ref" },
      {
        keepDirtyValues: false,
        keepDirty: false,
      },
    ),
  );
  expect(result.current.getValues()).toEqual({ name: "Nháp A", referenceId: "server-ref" });
  expect(result.current.getFieldState("name").isDirty).toBe(false);
});
