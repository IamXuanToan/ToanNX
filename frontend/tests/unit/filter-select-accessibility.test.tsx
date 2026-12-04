// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import messages from "@/messages/vi.json";
import { FilterSelect } from "@/shares/components/common/filter-select";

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

describe("nhãn truy cập của bộ lọc nhiều lựa chọn", () => {
  it("đọc đúng tên option và checkbox, bấm checkbox chỉ đổi giá trị một lần", async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <FilterSelect
          label="Loại tệp"
          options={[{ value: "IMAGE", label: "Ảnh" }]}
          value={[]}
          onValueChange={changed}
        />
      </NextIntlClientProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Loại tệp" }));
    expect(screen.getByRole("option", { name: "Ảnh" })).toBeTruthy();
    await user.click(screen.getByRole("checkbox", { name: "Ảnh" }));
    expect(changed).toHaveBeenCalledExactlyOnceWith(["IMAGE"]);
  });
});
