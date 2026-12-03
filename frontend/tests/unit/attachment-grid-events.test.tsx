// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import { AttachmentGrid } from "@/modules/system/components/attachment/attachment-grid";
import { TooltipProvider } from "@/shares/components/ui/tooltip";
import common from "@/messages/vi.json";
import system from "@/modules/system/messages/vi.json";
import { attachmentFixture } from "../helpers/attachment-fixture";

vi.mock("@/modules/system/components/attachment/attachment-preview", () => ({
  AttachmentPreview: () => null,
}));
afterEach(cleanup);

it.each(["grid", "compact", "list"] as const)(
  "phím Space ở checkbox không kích hoạt thẻ cha (%s)",
  (viewMode) => {
    const inspect = vi.fn();
    render(
      <NextIntlClientProvider locale="vi" messages={{ ...common, system }}>
        <TooltipProvider>
          <AttachmentGrid
            files={[attachmentFixture()]}
            viewMode={viewMode}
            onInspect={inspect}
            onToggle={vi.fn()}
          />
        </TooltipProvider>
      </NextIntlClientProvider>,
    );
    fireEvent.keyDown(screen.getByRole("checkbox"), { key: " " });
    expect(inspect).not.toHaveBeenCalled();
  },
);

it.each(["grid", "compact", "list"] as const)(
  "nhấp đúp nút Xem không gọi hành động sửa của thẻ cha (%s)",
  (viewMode) => {
    const edit = vi.fn();
    render(
      <NextIntlClientProvider locale="vi" messages={{ ...common, system }}>
        <TooltipProvider>
          <AttachmentGrid
            files={[attachmentFixture()]}
            viewMode={viewMode}
            onInspect={vi.fn()}
            onEdit={edit}
            onViewDetails={vi.fn()}
          />
        </TooltipProvider>
      </NextIntlClientProvider>,
    );
    fireEvent.doubleClick(screen.getByRole("button", { name: system.attachment.viewDetails }));
    expect(edit).not.toHaveBeenCalled();
  },
);

it.each(["grid", "compact", "list"] as const)(
  "đang khóa thì nút Xem không nhận thao tác bàn phím (%s)",
  (viewMode) => {
    render(
      <NextIntlClientProvider locale="vi" messages={{ ...common, system }}>
        <TooltipProvider>
          <AttachmentGrid
            files={[attachmentFixture()]}
            viewMode={viewMode}
            onInspect={vi.fn()}
            onViewDetails={vi.fn()}
            disabled
          />
        </TooltipProvider>
      </NextIntlClientProvider>,
    );
    expect(
      (
        screen.getByRole("button", {
          name: system.attachment.viewDetails,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  },
);
