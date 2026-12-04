// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { InlineLookupSelect } from "@/shares/components/common/inline-lookup-select";
import { InlineLookupManager } from "@/shares/components/common/inline-lookup-manager";
import { Form } from "@/shares/components/common/form";
import { FormActions } from "@/shares/components/common/form-actions";
import { FormDialog } from "@/shares/components/common/form-dialog";
import { Button } from "@/shares/components/ui/button";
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
  it("lỗi tải danh mục có nút thử lại cả bên cạnh ô chọn và trong popup", () => {
    const onRetry = vi.fn();
    const input = { ...props(), loadError: true, onRetry };
    render(<InlineLookupSelect {...input} />);
    fireEvent.click(screen.getByRole("button", { name: "retry" }));
    expect(onRetry).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "manage · Nhà cung cấp" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "retry" }));
    expect(onRetry).toHaveBeenCalledTimes(2);
  });
  it("Enter trong form sửa hai ô nhập gửi form, bỏ qua IME và khóa khi đang lưu", async () => {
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
    fireEvent.click(screen.getByRole("button", { name: "edit · Dòng khác" }));
    const name = screen.getByLabelText("name");
    fireEvent.change(name, { target: { value: "Đã sửa bằng Enter" } });
    fireEvent.keyDown(name, { key: "Enter", isComposing: true });
    expect(input.onSave).not.toHaveBeenCalled();
    fireEvent.keyDown(name, { key: "Enter" });
    await waitFor(() => expect(input.onSave).toHaveBeenCalledOnce());
    fireEvent.keyDown(name, { key: "Enter" });
    expect(input.onSave).toHaveBeenCalledOnce();
    finish({ id: "b", name: "Đã sửa bằng Enter", isActive: true });
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "save · Dòng khác" })).toBeNull(),
    );
  });

  it("dialog lồng trong editor vẫn có thanh nút riêng", () => {
    const input = props();
    render(
      <InlineLookupManager
        label={input.label}
        open
        onOpenChange={vi.fn()}
        can={input.can}
        entries={input.entries}
        editingId="b"
        onCreate={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      >
        <Form>
          <FormActions>
            <Button>Outer footer</Button>
          </FormActions>
        </Form>
        <FormDialog open onOpenChange={vi.fn()} title="Dialog con">
          <Form>
            <FormActions>
              <Button>Inner footer</Button>
            </FormActions>
          </Form>
        </FormDialog>
      </InlineLookupManager>,
    );
    expect(screen.queryByText("Outer footer")).toBeNull();
    expect(screen.getByText("Inner footer")).toBeDefined();
  });

  it("form đầy đủ trong dòng dùng ✓ gửi đúng form và ẩn thanh nút footer", () => {
    const saved = vi.fn((event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    const input = props();
    render(
      <InlineLookupManager
        label={input.label}
        open
        onOpenChange={vi.fn()}
        can={input.can}
        entries={input.entries}
        editingId="b"
        onCreate={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      >
        <Form onSubmit={saved}>
          <FormActions>
            <Button type="submit">Footer save</Button>
          </FormActions>
        </Form>
      </InlineLookupManager>,
    );
    expect(screen.queryByText("Footer save")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "save · Dòng khác" }));
    expect(saved).toHaveBeenCalledOnce();
  });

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
    const editingName = screen.getByLabelText("name") as HTMLInputElement;
    await waitFor(() => expect(editingName.value).toBe("Dòng khác"));
    expect(document.activeElement).toBe(editingName);
    expect(editingName.closest('[data-lookup-id="b"]')).not.toBeNull();
    expect(screen.queryByRole("button", { name: "edit · Dòng khác" })).toBeNull();
    expect(screen.queryByRole("button", { name: "delete · Dòng khác" })).toBeNull();
    expect(screen.getByRole("button", { name: "cancel · Dòng khác" })).toBeDefined();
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
    fireEvent.click(screen.getByRole("button", { name: "save · Dòng khác" }));
    await waitFor(() =>
      expect(input.onSave).toHaveBeenCalledWith(expect.objectContaining({ name: "Đã sửa" }), "b"),
    );
    expect(parentSubmit).not.toHaveBeenCalled();
    expect(input.onSaved).toHaveBeenCalledWith(input.entries[1], "b");
  });

  it("hủy sửa tại dòng bỏ nháp, không lưu và trả focus về nút sửa của dòng", async () => {
    const input = props();
    render(<InlineLookupSelect {...input} />);
    fireEvent.click(screen.getByRole("button", { name: "manage · Nhà cung cấp" }));
    fireEvent.click(screen.getByRole("button", { name: "edit · Dòng khác" }));
    fireEvent.change(screen.getByLabelText("name"), { target: { value: "Nháp chưa lưu" } });
    fireEvent.click(screen.getByRole("button", { name: "cancel · Dòng khác" }));
    expect(input.onSave).not.toHaveBeenCalled();
    expect((screen.getByLabelText("name") as HTMLInputElement).value).toBe("");
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "edit · Dòng khác" })),
    );
    fireEvent.click(screen.getByRole("button", { name: "edit · Dòng khác" }));
    fireEvent.keyDown(screen.getByLabelText("name"), { key: "Escape" });
    expect(screen.queryByRole("button", { name: "cancel · Dòng khác" })).toBeNull();
    expect(screen.getByRole("dialog")).toBeDefined();
  });

  it("lưu tại dòng giữ focus ô nhập, khóa gửi/hủy và trả nút Sửa khi hoàn tất", async () => {
    const input = props();
    let finish!: (entry: InlineLookupSelectProps["entries"][number]) => void;
    input.onSave = vi.fn(
      () =>
        new Promise<InlineLookupSelectProps["entries"][number]>((resolve) => {
          finish = resolve;
        }),
    );
    render(<InlineLookupSelect {...input} />);
    fireEvent.click(screen.getByRole("button", { name: "manage · Nhà cung cấp" }));
    fireEvent.click(screen.getByRole("button", { name: "edit · Dòng khác" }));
    const name = screen.getByLabelText("name") as HTMLInputElement;
    fireEvent.click(screen.getByRole("button", { name: "save · Dòng khác" }));
    await waitFor(() => expect(name.readOnly).toBe(true));
    expect(name.disabled).toBe(false);
    expect(document.activeElement).toBe(name);
    expect(
      (screen.getByRole("button", { name: "cancel · Dòng khác" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    fireEvent.keyDown(name, { key: "Escape" });
    expect(screen.getByRole("button", { name: "cancel · Dòng khác" })).toBeDefined();
    finish(input.entries[1]);
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "cancel · Dòng khác" })).toBeNull(),
    );
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "edit · Dòng khác" })),
    );
  });

  it("lỗi lưu giữ nháp và lỗi ngay tại dòng, không ghi đè lựa chọn form cha", async () => {
    const input = props();
    input.onSave = vi.fn().mockRejectedValue(new Error("Tên đã tồn tại"));
    render(<InlineLookupSelect {...input} />);
    fireEvent.click(screen.getByRole("button", { name: "manage · Nhà cung cấp" }));
    fireEvent.click(screen.getByRole("button", { name: "edit · Dòng khác" }));
    const name = screen.getByLabelText("name") as HTMLInputElement;
    fireEvent.change(name, { target: { value: "Nháp" } });
    fireEvent.click(screen.getByRole("button", { name: "save · Dòng khác" }));
    const error = await screen.findByRole("alert");
    expect(error.textContent).toBe("Tên đã tồn tại");
    expect(error.closest('[data-lookup-id="b"]')).not.toBeNull();
    expect(name.value).toBe("Nháp");
    expect(input.onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "cancel · Dòng khác" })).toBeDefined();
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
