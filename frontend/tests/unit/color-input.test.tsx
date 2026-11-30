// @vitest-environment jsdom
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ColorInput } from "@/shares/components/common/color-input";

afterEach(cleanup);

describe("ColorInput", () => {
  it("liên kết nhãn bên ngoài với ô HEX và đặt tên cho cả hai cách nhập", () => {
    render(
      <ColorInput id="theme-color" value="#abcdef" pickerLabel="Màu nền" onChange={vi.fn()} />,
    );
    expect(screen.getByRole("textbox", { name: "Màu nền" }).id).toBe("theme-color");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Màu nền" }).value).toBe(
      "#ABCDEF",
    );
    expect(screen.getAllByLabelText("Màu nền")).toHaveLength(2);
  });

  it("chuẩn hóa mã HEX, giữ nháp chưa đủ ký tự và khóa cả hai ô khi chỉ xem", () => {
    const change = vi.fn();
    const { rerender } = render(
      <ColorInput value="#fff" pickerLabel="Màu chữ" onChange={change} />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Màu chữ" }), {
      target: { value: "#abc123" },
    });
    expect(change).toHaveBeenCalledWith("#ABC123");
    rerender(<ColorInput value="#fff" pickerLabel="Màu chữ" disabled onChange={change} />);
    for (const input of screen.getAllByLabelText<HTMLInputElement>("Màu chữ"))
      expect(input.disabled).toBe(true);
  });
});
