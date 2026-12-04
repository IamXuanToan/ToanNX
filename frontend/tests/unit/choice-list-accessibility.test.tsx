// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import { ChoiceList } from "@/shares/components/common/choice-list";

describe("ngữ nghĩa danh sách lựa chọn", () => {
  it.each(["list", "grid"] as const)(
    "%s có listitem và vẫn bật lựa chọn bằng bàn phím",
    (layout) => {
      const toggle = vi.fn();
      const { unmount } = render(
        <NextIntlClientProvider locale="vi" messages={{ common: { choice: {}, select: {} } }}>
          <ChoiceList
            items={[{ value: "one", label: "Mục một" }]}
            value={[]}
            onToggle={toggle}
            layout={layout}
          />
        </NextIntlClientProvider>,
      );
      const list = screen.getByRole("list");
      const item = within(list).getByRole("listitem");
      const button = within(item).getByRole("button");
      fireEvent.keyDown(button, { key: "Enter" });
      expect(toggle).toHaveBeenCalledWith("one", true);
      unmount();
    },
  );
});
