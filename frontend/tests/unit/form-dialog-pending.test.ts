// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useFormDialog } from "@/shares/components/common/hooks/use-form-dialog";

it("Escape/X/ngoài dialog không đóng khi form con đang gửi", () => {
  const onOpenChange = vi.fn();
  const { result } = renderHook(() => useFormDialog(onOpenChange));
  const body = document.createElement("div");
  const form = document.createElement("form");
  form.setAttribute("aria-busy", "true");
  body.append(form);
  act(() => {
    result.current.bodyRef.current = body;
    result.current.requestOpenChange(false);
  });
  expect(onOpenChange).not.toHaveBeenCalled();
  form.setAttribute("aria-busy", "false");
  act(() => result.current.requestOpenChange(false));
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

it("trạng thái mở luôn được chuyển tiếp, kể cả còn form busy", () => {
  const onOpenChange = vi.fn();
  const { result } = renderHook(() => useFormDialog(onOpenChange));
  const body = document.createElement("div");
  body.innerHTML = '<form aria-busy="true"></form>';
  act(() => {
    result.current.bodyRef.current = body;
    result.current.requestOpenChange(true);
  });
  expect(onOpenChange).toHaveBeenCalledWith(true);
});

it("popup chưa có form và query tải nội dung không bị coi là form đang gửi", () => {
  const onOpenChange = vi.fn();
  const { result } = renderHook(() => useFormDialog(onOpenChange));
  const body = document.createElement("div");
  body.innerHTML = '<div aria-busy="true"></div>';
  act(() => {
    result.current.bodyRef.current = body;
    result.current.requestOpenChange(false);
  });
  expect(onOpenChange).toHaveBeenCalledWith(false);
});
