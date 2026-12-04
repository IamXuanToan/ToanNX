// @vitest-environment jsdom
/** Hồi quy thêm/sửa kỹ năng trong form cha và điều hướng bàn phím. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import commonMessages from "@/messages/vi.json";
import { PageBioSkillsEditor } from "@/modules/utilities/components/page/page-bio-skills-editor";
import utilitiesMessages from "@/modules/utilities/messages/vi.json";
import type { BioSkill } from "@/modules/utilities/types/page.types";

const submit = vi.fn();
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

function Harness({ disabled = false }: { disabled?: boolean }) {
  const [skills, setSkills] = useState<BioSkill[]>([
    { id: "react", name: "React", level: "Expert" },
    { id: "django", name: "Django", level: "Advanced" },
  ]);
  return (
    <NextIntlClientProvider
      locale="vi"
      timeZone="Asia/Ho_Chi_Minh"
      messages={{ ...commonMessages, utilities: utilitiesMessages }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <PageBioSkillsEditor skills={skills} onChange={setSkills} disabled={disabled} />
      </form>
    </NextIntlClientProvider>
  );
}

afterEach(() => {
  cleanup();
  submit.mockClear();
});

describe("Kỹ năng chuyên môn", () => {
  it("thêm bằng Enter, bỏ khoảng trắng và trả focus về ô tên; không submit form cha", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByLabelText("Tên kỹ năng"), "  TypeScript  ");
    await user.type(screen.getByLabelText("Trình độ"), "  Advanced  {Enter}");
    expect(screen.getByText("Kỹ năng chuyên môn (3)")).toBeTruthy();
    expect(screen.getByText("TypeScript")).toBeTruthy();
    expect((screen.getByLabelText("Tên kỹ năng") as HTMLInputElement).value).toBe("");
    expect(document.activeElement).toBe(screen.getByLabelText("Tên kỹ năng"));
    expect(submit).not.toHaveBeenCalled();
  });

  it("sửa tại dòng, Escape giữ bản gốc và trả focus về nút Sửa", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const edit = screen.getByRole("button", { name: /Sửa.*React/ });
    await user.click(edit);
    const inputs = screen.getAllByLabelText("Tên kỹ năng");
    const name = inputs[1];
    expect(document.activeElement).toBe(name);
    await user.clear(name);
    await user.type(name, "Nháp chưa lưu{Escape}");
    expect(screen.queryByDisplayValue("Nháp chưa lưu")).toBeNull();
    expect(screen.getByText("React")).toBeTruthy();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: /Sửa.*React/ })),
    );
    expect(submit).not.toHaveBeenCalled();
  });

  it("lỗi tên giữ nháp, sửa lại rồi Enter lưu đúng dòng", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /Sửa.*React/ }));
    const name = screen.getAllByLabelText("Tên kỹ năng")[1];
    await user.clear(name);
    await user.type(name, " {Enter}");
    expect(screen.getByRole("alert").textContent).toContain("Vui lòng nhập tên kỹ năng");
    expect((name as HTMLInputElement).value).toBe(" ");
    await user.clear(name);
    await user.type(name, "React nâng cao{Enter}");
    expect(screen.getByText("React nâng cao")).toBeTruthy();
    expect(screen.getByText("Django")).toBeTruthy();
    expect(screen.getByText("Kỹ năng chuyên môn (2)")).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
  });

  it("không thêm kỹ năng trống và chỉ xóa kỹ năng được chọn", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Thêm kỹ năng" }));
    expect(screen.getByRole("alert")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /Xoá.*React/ }));
    expect(screen.queryByText("React")).toBeNull();
    expect(screen.getByText("Django")).toBeTruthy();
    expect(screen.getByText("Kỹ năng chuyên môn (1)")).toBeTruthy();
  });

  it("chỉ xem không hiện thao tác thêm/sửa/xóa", () => {
    render(<Harness disabled />);
    expect(screen.getByText("React")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});
