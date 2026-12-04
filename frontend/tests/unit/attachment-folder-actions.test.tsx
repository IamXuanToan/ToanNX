// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterAll, afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import common from "@/messages/vi.json";
import system from "@/modules/system/messages/vi.json";
import { AttachmentFolderManager } from "@/modules/system/components/attachment-folder/attachment-folder-manager";
import type { AttachmentFolder } from "@/modules/system/types/attachment-folder.types";
import type { DataTableProps } from "@/shares/components/common/data-table.types";
import { TableRowActions } from "@/shares/components/common/table-row-actions";
import { TooltipProvider } from "@/shares/components/ui/tooltip";

// JSDOM không có đo layout; observer giả chỉ phục vụ primitive Select trong dialog đóng.
vi.stubGlobal(
  "ResizeObserver",
  class {
    /** Không đo kích thước trong ca kiểm quyền. */
    observe() {}
    /** Không có quan sát thật để hủy. */
    unobserve() {}
    /** Kết thúc observer giả. */
    disconnect() {}
  },
);
afterAll(() => vi.unstubAllGlobals());

vi.mock(
  "@/modules/system/components/attachment-folder/hooks/use-attachment-folder-manager",
  () => ({
    /** Trả state dialog mở với một folder giả. @returns State chỉ để kiểm wiring quyền, không gọi API. */
    useAttachmentFolderManager: () => ({
      open: true,
      setOpen: vi.fn(),
      editing: null,
      pendingDelete: null,
      deleteFiles: false,
      setDeleteFiles: vi.fn(),
      parentOptions: [],
      form: { formState: { errors: {} } },
      query: {
        data: [
          {
            id: "qa-folder",
            name: "QA",
            parentId: null,
            fileCount: 0,
            createdById: "qa-owner",
            createdAt: "",
          },
        ],
        isPending: false,
        isError: false,
        refetch: vi.fn(),
      },
      busy: false,
      edit: vi.fn(),
      cancelEdit: vi.fn(),
      setPendingDelete: vi.fn(),
      confirmDelete: vi.fn(),
    }),
  }),
);
vi.mock("@/shares/components/common/data-table", () => ({
  /**
   * Giữ TableRowActions thật để kiểm callback/quyền mà caller truyền xuống bảng.
   * @param props - Contract bảng từ FolderManager.
   * @returns Các nút của dòng fixture, bỏ phần cột/phân trang không thuộc ca kiểm.
   */
  DataTable: (props: DataTableProps<AttachmentFolder>) => (
    <TableRowActions
      row={props.rows![0]}
      onEdit={props.onEdit}
      can={props.can}
      rowActions={props.rowActions}
    />
  ),
}));

/** Cấp bản dịch và tooltip. @param props - Nội dung ca kiểm. @returns Provider UI không có client mạng. */
function Provider({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider locale="vi" messages={{ ...common, system }}>
      <TooltipProvider>{children}</TooltipProvider>
    </NextIntlClientProvider>
  );
}
afterEach(cleanup);
it.each([true, false])("quyền sửa=%s: giữ cả Sửa/Xóa, khóa thao tác thiếu quyền", (canUpdate) => {
  render(
    <AttachmentFolderManager
      capabilities={{ canRead: true, canCreate: false, canUpdate, canDelete: !canUpdate }}
    />,
    { wrapper: Provider },
  );
  const edit = screen.getByRole("button", {
    name: common.common.table.edit,
  }) as HTMLButtonElement;
  const remove = screen.getByRole("button", {
    name: system.attachment.deleteFolder,
  }) as HTMLButtonElement;
  expect(edit.disabled).toBe(!canUpdate);
  expect(remove.disabled).toBe(canUpdate);
});
