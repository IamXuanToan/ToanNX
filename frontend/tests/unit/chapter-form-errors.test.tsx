// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useChapterForm } from "@/modules/novel/components/chapter/hooks/use-chapter-form";

const mocks = vi.hoisted(() => ({ save: vi.fn(), push: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "Không thể lưu chương.",
}));
vi.mock("@/modules/novel/hooks/use-create-chapter", () => ({
  useCreateChapter: () => ({ mutateAsync: mocks.save, isPending: false }),
}));
vi.mock("@/modules/novel/hooks/use-update-chapter", () => ({
  useUpdateChapter: () => ({ mutateAsync: mocks.save, isPending: false }),
}));
vi.mock("@/modules/novel/hooks/use-novel-options", () => ({
  useNovelOptions: () => ({ options: [], isPending: false }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("lưu chương thất bại", () => {
  it("hiện lỗi API, giữ nháp và cho phép gửi lại thành công", async () => {
    mocks.save.mockRejectedValueOnce(new Error("API không lưu được"));
    const novelId = "11111111-1111-4111-8111-111111111111";
    const { result } = renderHook(() => useChapterForm({ novelId }));
    expect(result.current.form.formState.errors.root).toBeUndefined();
    act(() => {
      result.current.form.setValue("title", "Nháp cần giữ");
      result.current.form.setValue("content", "Nội dung cần giữ");
      result.current.form.setValue("isPublished", false);
    });
    await act(async () => {
      await result.current.onSubmit();
    });
    expect(result.current.form.formState.errors.root?.message).toBe("Không thể lưu chương.");
    expect(result.current.form.getValues("content")).toBe("Nội dung cần giữ");
    expect(mocks.push).not.toHaveBeenCalled();
    mocks.save.mockResolvedValueOnce({ id: "chapter-qa" });
    await act(async () => {
      await result.current.onSubmit();
    });
    expect(mocks.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ novelId, isPublished: false, title: "Nháp cần giữ" }),
    );
    expect(mocks.push).toHaveBeenCalledOnce();
    expect(result.current.form.formState.errors.root).toBeUndefined();
  });
});
