// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "@/messages/vi.json";
import { ChipListInput } from "@/shares/components/common/chip-list-input";
import { DaySelect } from "@/shares/components/common/day-select";
import { MonthSelect } from "@/shares/components/common/month-select";
import { YearSelect } from "@/shares/components/common/year-select";

vi.mock("@/shares/components/common/select-field", () => ({
  SelectField: ({
    options,
    value,
    onValueChange,
    id,
  }: {
    options: { value: string; label: string }[];
    value?: string;
    onValueChange: (value: string) => void;
    id?: string;
  }) => (
    <select id={id} value={value ?? ""} onChange={(e) => onValueChange(e.target.value)}>
      <option value="">Chọn</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));

function Harness({
  changed = () => {},
  submit = () => {},
  validated = false,
}: {
  changed?: (value: string[]) => void;
  submit?: () => void;
  validated?: boolean;
}) {
  const [values, setValues] = useState<string[]>([]);
  return (
    <NextIntlClientProvider locale="vi" messages={messages}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label htmlFor="days">Ngày nhắc</label>
        <ChipListInput
          id="days"
          values={values}
          onChange={(next) => {
            setValues(next);
            changed(next);
          }}
          formatItem={(day) => `${day} ngày`}
          parseItem={
            validated
              ? (raw) =>
                  /^\d+$/.test(raw) && Number(raw) >= 1 && Number(raw) <= 365
                    ? { value: String(Number(raw)) }
                    : { error: "Ngày phải từ 1 đến 365" }
              : undefined
          }
          sortItems={
            validated ? (items) => [...items].sort((a, b) => Number(b) - Number(a)) : undefined
          }
        />
      </form>
    </NextIntlClientProvider>
  );
}

afterEach(cleanup);

describe("Common nhập chip trong cùng khung", () => {
  it("Enter và dấu phẩy thêm chip trong khung nhập, không submit và không có nút Thêm", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    const submit = vi.fn();
    render(<Harness changed={changed} submit={submit} />);
    const input = screen.getByLabelText("Ngày nhắc");
    await user.type(input, "3{Enter}6,8{Enter}");
    expect(changed).toHaveBeenLastCalledWith(["3", "6", "8"]);
    expect(submit).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Thêm" })).toBeNull();
    expect(screen.getByText("3 ngày").closest('[data-slot="tag-input"]')).toBe(
      input.closest('[data-slot="tag-input"]'),
    );
  });

  it("dán danh sách giữ kiểm tra, chuẩn hóa, bỏ trùng và không làm mất phần sai", () => {
    const changed = vi.fn();
    render(<Harness validated changed={changed} />);
    const input = screen.getByLabelText("Ngày nhắc");
    fireEvent.paste(input, { clipboardData: { getData: () => "03,7\n3,999,abc" } });
    expect(changed).toHaveBeenLastCalledWith(["7", "3"]);
    expect((input as HTMLInputElement).value).toBe("999, abc");
    expect(screen.getByRole("alert").textContent).toBe("Ngày phải từ 1 đến 365");
    expect(input.getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
  });

  it("Backspace và nút × bỏ đúng thẻ, trả focus về ô nhập", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    render(<Harness changed={changed} />);
    const input = screen.getByLabelText("Ngày nhắc");
    await user.type(input, "1,3,7,{Backspace}");
    expect(changed).toHaveBeenLastCalledWith(["1", "3"]);
    await user.click(screen.getByRole("button", { name: "Bỏ 1 ngày" }));
    expect(changed).toHaveBeenLastCalledWith(["3"]);
    expect(document.activeElement).toBe(input);
  });

  it("không chốt Enter trong lúc bộ gõ đang composition", () => {
    const changed = vi.fn();
    render(<Harness changed={changed} />);
    const input = screen.getByLabelText("Ngày nhắc");
    fireEvent.change(input, { target: { value: "15" } });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(changed).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(changed).toHaveBeenLastCalledWith(["15"]);
  });
});

describe("Common chọn ngày/tháng", () => {
  it("năm chỉ có các lựa chọn trong phạm vi và trả giá trị số", () => {
    const changed = vi.fn();
    render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <label htmlFor="year">Năm âm</label>
        <YearSelect id="year" value={2026} minYear={1900} maxYear={2100} onChange={changed} />
      </NextIntlClientProvider>,
    );
    const select = screen.getByLabelText("Năm âm") as HTMLSelectElement;
    expect(select.options).toHaveLength(202);
    const currentYear = new Date().getFullYear();
    expect(select.options[1].value).toBe(String(currentYear));
    expect(select.options[2].value).toBe("1900");
    expect(select.options[201].value).toBe("2100");
    fireEvent.change(select, { target: { value: "2027" } });
    expect(changed).toHaveBeenCalledWith(2027);
  });

  it("giới hạn ngày theo lịch âm, tháng luôn 1–12 và trả giá trị số", () => {
    const day = vi.fn();
    const month = vi.fn();
    render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <label htmlFor="day">Ngày</label>
        <DaySelect id="day" value="" maxDay={30} onChange={day} />
        <label htmlFor="month">Tháng</label>
        <MonthSelect id="month" value="" onChange={month} />
      </NextIntlClientProvider>,
    );
    const dayInput = screen.getByLabelText("Ngày") as HTMLSelectElement;
    expect(
      Array.from(dayInput.options)
        .slice(1)
        .map((option) => Number(option.value)),
    ).toEqual(Array.from({ length: 30 }, (_, index) => index + 1));
    expect((screen.getByLabelText("Tháng") as HTMLSelectElement).options).toHaveLength(13);
    fireEvent.change(dayInput, { target: { value: "15" } });
    fireEvent.change(screen.getByLabelText("Tháng"), { target: { value: "12" } });
    expect(day).toHaveBeenCalledWith(15);
    expect(month).toHaveBeenCalledWith(12);
  });
});
