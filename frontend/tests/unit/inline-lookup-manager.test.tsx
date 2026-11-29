// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { InlineLookupSelect } from "@/shares/components/common/inline-lookup-select";
import type { InlineLookupSelectProps } from "@/shares/components/common/inline-lookup-select.types";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => (error: Error) => error.message,
}));
afterEach(cleanup);
beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

/** Dữ liệu hai dòng để kiểm thao tác dòng không bị gắn nhầm vào lựa chọn ở form cha. */
function props(): InlineLookupSelectProps {
  const entries = [
    { id: "a", name: "Đang chọn", isActive: true },
    { id: "b", name: "Dòng khác", isActive: true },
  ];
  return {
    id: "provider",
    label: "Nhà cung cấp",
    value: "ref:a",
    entries,
    selected: entries[0],
    options: entries.map((entry) => ({ value: `ref:${entry.id}`, label: entry.name })),
    can: { read: true, create: true, update: true, delete: true },
    onValueChange: vi.fn(),
    onSave: vi.fn().mockResolvedValue(entries[1]),
    onSaved: vi.fn(),
    onDelete: vi.fn().mockResolvedValue(undefined),
    onDeleted: vi.fn(),
  };
}

describe("Popup danh mục chung", () => {
  it("giữ focus khi lưu và trả về ô tên sau khi thêm hoặc chọn sửa", async () => {
    const input = props();
    let finish!: (entry: InlineLookupSelectProps["entries"][number]) => void;
    input.onSave = vi.fn(
      () =>
        new Promise<InlineLookupSelectProps["entries"][number]>((resolve) => {
          finish = resolve;
        }),
    );
    render(<InlineLookupSelect {...input} showManageUrl />);
    fireEvent.click(screen.getByRole("button", { name: "manage · Nhà cung cấp" }));
    const name = screen.getByLabelText("name") as HTMLInputElement;
    name.focus();
    fireEvent.change(name, { target: { value: "Danh mục mới" } });
    fireEvent.submit(name.closest("form")!);
    await waitFor(() => expect(name.readOnly).toBe(true));
    expect(name.disabled).toBe(false);
    expect(document.activeElement).toBe(name);
    finish({ id: "new", name: "Danh mục mới", isActive: true });
    await waitFor(() => expect(name.readOnly).toBe(false));
    expect(name.value).toBe("");
    expect(document.activeElement).toBe(name);
    fireEvent.click(screen.getByRole("button", { name: "edit · Dòng khác" }));
    await waitFor(() => expect(name.value).toBe("Dòng khác"));
    expect(document.activeElement).toBe(name);
  });
  it("cạnh ô chọn chỉ có một nút cộng; mở có Thêm và Danh sách", () => {
    render(<InlineLookupSelect {...props()} />);
    expect(screen.getAllByRole("button", { name: "manage · Nhà cung cấp" })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /edit ·/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /delete ·/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "manage · Nhà cung cấp" }));
    expect(screen.queryByRole("tab")).toBeNull();
    expect(screen.getByLabelText("name")).toBeDefined();
    expect(screen.getByRole("button", { name: "edit · Dòng khác" })).toBeDefined();
  });

  it("sửa dòng khác dùng đúng ID dòng đó và không submit form cha", async () => {
    const input = props();
    const parentSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={parentSubmit}>
        <InlineLookupSelect {...input} />
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "manage · Nhà cung cấp" }));
    fireEvent.click(await screen.findByRole("button", { name: "edit · Dòng khác" }));
    const name = screen.getByLabelText("name");
    expect((name as HTMLInputElement).value).toBe("Dòng khác");
    fireEvent.change(name, { target: { value: "Đã sửa" } });
    fireEvent.click(screen.getByRole("button", { name: "save" }));
    await waitFor(() =>
      expect(input.onSave).toHaveBeenCalledWith(expect.objectContaining({ name: "Đã sửa" }), "b"),
    );
    expect(parentSubmit).not.toHaveBeenCalled();
    expect(input.onSaved).toHaveBeenCalledWith(input.entries[1], "b");
  });

  it("quyền chỉ đọc vẫn xem danh sách, nút sửa/xóa bị khóa", async () => {
    const input = props();
    input.can = { read: true, create: false, update: false, delete: false };
    render(<InlineLookupSelect {...input} />);
    fireEvent.click(screen.getByRole("button", { name: "manage · Nhà cung cấp" }));
    expect(
      ((await screen.findByRole("button", { name: "edit · Dòng khác" })) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "delete · Dòng khác" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.queryByRole("tab")).toBeNull();
  });
});
