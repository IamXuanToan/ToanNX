// @vitest-environment jsdom
import { cleanup, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import messages from "@/messages/vi.json";
import { SelectField } from "@/shares/components/common/select-field";
import { YearSelect } from "@/shares/components/common/year-select";
import { DaySelect } from "@/shares/components/common/day-select";
import { useSelectField } from "@/shares/components/common/hooks/use-select-field";

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

describe("Select có tìm kiếm mặc định", () => {
  it("ngày cố định có thể trở về dùng ngày gia hạn tự động", async () => {
    const user = userEvent.setup();
    const clear = vi.fn();
    const changed = vi.fn();
    render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <label htmlFor="anchor-day">Ngày cố định</label>
        <DaySelect
          id="anchor-day"
          value="31"
          onChange={changed}
          onClear={clear}
          emptyLabel="Theo ngày gia hạn tới"
        />
      </NextIntlClientProvider>,
    );
    await user.click(screen.getByRole("combobox", { name: "Ngày cố định" }));
    await user.click(screen.getByRole("option", { name: "Theo ngày gia hạn tới" }));
    expect(clear).toHaveBeenCalledOnce();
    expect(changed).not.toHaveBeenCalled();
  });
  it("popup cũ không giành focus khi ô chọn khác đã mở, đóng bình thường vẫn trả focus", () => {
    const { result } = renderHook(() => useSelectField([], vi.fn()));
    const popup = document.createElement("div");
    popup.dataset.slot = "popover-content";
    popup.dataset.state = "open";
    const input = document.createElement("input");
    popup.append(input);
    document.body.append(popup);
    try {
      input.focus();
      const switched = new Event("closeAutoFocus", { cancelable: true });
      result.current.onCloseAutoFocus(switched);
      expect(switched.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(input);
      popup.dataset.state = "closed";
      const closed = new Event("closeAutoFocus", { cancelable: true });
      result.current.onCloseAutoFocus(closed);
      expect(closed.defaultPrevented).toBe(false);
    } finally {
      popup.remove();
    }
  });

  it("gợi ý năm hiện tại đầu danh sách, chỉ ghi giá trị khi người dùng chọn", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <label htmlFor="suggested-year">Năm</label>
        <YearSelect id="suggested-year" minYear={1900} maxYear={2100} onChange={changed} />
      </NextIntlClientProvider>,
    );
    await user.click(screen.getByRole("combobox", { name: "Năm" }));
    const first = screen.getAllByRole("option")[0];
    expect(first.textContent).toContain(String(new Date().getFullYear()));
    expect(first.textContent).toContain("Năm hiện tại");
    expect(changed).not.toHaveBeenCalled();
    await user.click(first);
    expect(changed).toHaveBeenCalledWith(new Date().getFullYear());
  });

  it("lọc ngày bằng ô tìm và chọn bằng bàn phím", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <label htmlFor="day-search">Ngày</label>
        <SelectField
          id="day-search"
          value={undefined}
          onValueChange={changed}
          options={Array.from({ length: 30 }, (_, index) => ({
            value: String(index + 1),
            label: String(index + 1),
          }))}
        />
      </NextIntlClientProvider>,
    );
    await user.click(screen.getByRole("combobox", { name: "Ngày" }));
    await user.type(screen.getByPlaceholderText("Tìm…"), "15");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await user.keyboard("{Enter}");
    expect(changed).toHaveBeenCalledWith("15");
    expect(screen.queryByPlaceholderText("Tìm…")).toBeNull();
  });

  it("ít lựa chọn vẫn có search, lọc không dấu và hiển thị rỗng", async () => {
    const user = userEvent.setup();
    render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <SelectField
          value={undefined}
          onValueChange={vi.fn()}
          aria-label="Lịch"
          options={[
            { value: "solar", label: "Dương lịch" },
            { value: "lunar", label: "Âm lịch" },
          ]}
        />
      </NextIntlClientProvider>,
    );
    await user.click(screen.getByRole("combobox", { name: "Lịch" }));
    const search = screen.getByPlaceholderText("Tìm…");
    await user.type(search, "duong");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("option").textContent).toBe("Dương lịch");
    await user.clear(search);
    await user.type(search, "không có lựa chọn này");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });
});
