// @vitest-environment jsdom
/** Kiểm tra thao tác mẫu email sau khi chuyển thanh nút lên header FormPage. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import commonVi from "@/messages/vi.json";
import { EmailTemplateForm } from "@/modules/system/components/email-template/email-template-form";
import systemVi from "@/modules/system/messages/vi.json";
import type { EmailTemplateDetail } from "@/modules/system/types/email-template.types";
import { FormPage } from "@/shares/components/common/form-page";
import type { TiptapEditorProps } from "@/shares/components/common/tiptap-editor.types";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  preview: vi.fn(),
  replace: vi.fn(),
  pending: false,
  search: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
  usePathname: () => "/portal/email-templates/new",
  useSearchParams: () => new URLSearchParams(mocks.search),
}));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

vi.mock("@/modules/system/hooks/use-supported-languages", () => ({
  useSupportedLanguages: () => ({
    languages: [
      { code: "vi", name: "Tiếng Việt" },
      { code: "en", name: "English" },
    ],
  }),
}));

vi.mock("@/modules/system/hooks/use-create-email-template", () => ({
  useCreateEmailTemplate: () => ({ mutateAsync: mocks.create, isPending: mocks.pending }),
}));

vi.mock("@/modules/system/hooks/use-update-email-template", () => ({
  useUpdateEmailTemplate: () => ({ mutateAsync: mocks.update, isPending: false }),
}));

vi.mock("@/modules/system/hooks/use-preview-email-template", () => ({
  usePreviewEmailTemplate: () => ({ mutateAsync: mocks.preview, isPending: false }),
}));

vi.mock("@/shares/components/common/tiptap-editor", () => ({
  TiptapEditor: ({ label }: TiptapEditorProps) => <div role="textbox" aria-label={label} />,
}));

vi.mock("@/modules/system/components/email-template/email-template-preview-dialog", () => ({
  EmailTemplatePreviewDialog: () => null,
}));

beforeAll(() => {
  globalThis.IntersectionObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof IntersectionObserver;
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof ResizeObserver;
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.pending = false;
  mocks.search = "";
  window.history.replaceState(null, "", "/portal/email-templates/new");
  mocks.create.mockResolvedValue({ id: "template-created" });
});

afterEach(cleanup);

/** Dựng form bằng provider thật; chỉ thay các điểm giao tiếp API và editor. */
function renderForm(initial?: EmailTemplateDetail, canEdit = true) {
  return render(
    <NextIntlClientProvider
      locale="vi"
      timeZone="Asia/Ho_Chi_Minh"
      messages={{ ...commonVi, system: systemVi }}
    >
      <FormPage title="Tạo mẫu email">
        <EmailTemplateForm
          routeContext="portal"
          canManageAll={false}
          initial={initial}
          canEdit={canEdit}
        />
      </FormPage>
    </NextIntlClientProvider>,
  );
}

describe("Biểu mẫu email chuẩn hệ thống", () => {
  it("nút Tạo trên header gửi đúng form và giữ nội dung đa ngôn ngữ cùng biến trộn", async () => {
    const user = userEvent.setup();
    const { container } = renderForm();
    const createButton = screen.getByRole("button", { name: "Tạo" });
    const form = container.querySelector("form");

    expect(form).not.toBeNull();
    expect(form?.contains(createButton)).toBe(false);
    expect(createButton.getAttribute("form")).toBe(form?.id);
    expect(screen.getByRole("heading", { name: "Thông tin chung" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Nội dung email" })).toBeTruthy();

    await user.click(screen.getByRole("textbox", { name: "Mã mẫu" }));
    await user.paste("ui_template");
    await user.click(screen.getByLabelText("Tên mẫu (VI)"));
    await user.paste("Thư cảm ơn");
    await user.click(screen.getByLabelText("Tiêu đề email (VI)"));
    await user.paste("Cảm ơn");
    await user.click(
      screen.getByRole("button", { name: "Thêm {{sender_name}} vào tiêu đề email" }),
    );
    expect((screen.getByLabelText("Tiêu đề email (VI)") as HTMLInputElement).value).toBe(
      "Cảm ơn {{sender_name}}",
    );

    await user.click(screen.getByRole("tab", { name: /en.*English/ }));
    expect(window.location.search).toBe("?language=en");
    await user.click(screen.getByLabelText("Tên mẫu (EN)"));
    await user.paste("Thank you");
    await user.click(screen.getByLabelText("Tiêu đề email (EN)"));
    await user.paste("Thanks");
    await user.click(createButton);

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "ui_template",
        scope: "PERSONAL",
        translations: expect.objectContaining({
          vi: expect.objectContaining({ name: "Thư cảm ơn", subject: "Cảm ơn {{sender_name}}" }),
          en: expect.objectContaining({ name: "Thank you", subject: "Thanks" }),
        }),
      }),
    );
    expect(mocks.replace).toHaveBeenCalledWith({
      pathname: "/portal/email-templates/[id]",
      params: { id: "template-created" },
    });
  });

  it("nút Tạo bị khóa trong khi gửi request", () => {
    mocks.pending = true;
    renderForm();
    expect((screen.getByRole("button", { name: "Tạo" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("đọc ngôn ngữ từ URL khi tải lại mà vẫn giữ tab lịch sử độc lập", () => {
    mocks.search = "language=en&tab=general";
    renderForm();
    expect(screen.getByRole("tab", { name: /en.*English/ }).getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(screen.getByLabelText("Tên mẫu (EN)")).toBeTruthy();
  });

  it("chế độ chỉ xem khóa trường và không hiện nút Lưu", () => {
    renderForm(
      {
        id: "template-readonly",
        code: "readonly_template",
        name: "Mẫu chỉ xem",
        scope: "PERSONAL",
        category: "CUSTOM",
        status: "ACTIVE",
        locale: "vi",
        subject: "Tiêu đề",
        content: {},
        translations: {},
      } as EmailTemplateDetail,
      false,
    );

    expect(screen.queryByRole("button", { name: "Lưu" })).toBeNull();
    expect((screen.getByLabelText("Tên mẫu (VI)") as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText("Tiêu đề email (VI)") as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Xem trước trộn biến" })).toBeTruthy();
  });
});
