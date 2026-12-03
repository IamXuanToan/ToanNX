// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AttachmentFolderFilter } from "@/modules/system/components/attachment-folder/attachment-folder-filter";
import type { ComponentProps } from "react";
import type { FilterSelect } from "@/shares/components/common/filter-select";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/modules/system/hooks/use-attachment-folders", () => ({
  /** Mô phỏng query còn dữ liệu cache sau khi quyền đọc vừa bị thu hồi. */
  useAttachmentFolders: () => ({
    data: [{ id: "qa-cached-folder", name: "QA cached folder", parentId: null, fileCount: 1 }],
    isPending: false,
    isError: false,
  }),
}));
vi.mock("@/shares/components/common/filter-select", () => ({
  /** Giữ nguyên các nhãn option từ caller, bỏ tương tác popover ngoài phạm vi ca kiểm quyền. */
  FilterSelect: ({ options }: ComponentProps<typeof FilterSelect>) => (
    <div>
      {options.map((option) => (
        <span key={option.value}>{option.label}</span>
      ))}
    </div>
  ),
}));
afterEach(cleanup);

it("mất quyền đọc không tiếp tục đưa tên thư mục từ cache ra bộ lọc", () => {
  render(<AttachmentFolderFilter canRead={false} value={[]} onChange={vi.fn()} />);
  expect(screen.queryByText("QA cached folder")).toBeNull();
  expect(screen.getByText("unfiled")).toBeTruthy();
});

it("còn quyền đọc vẫn đưa thư mục trong cache vào bộ lọc", () => {
  render(<AttachmentFolderFilter canRead value={[]} onChange={vi.fn()} />);
  expect(screen.getByText("QA cached folder")).toBeTruthy();
});
