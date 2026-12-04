// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useReminderForm } from "@/modules/workspace/components/reminder/hooks/use-reminder-form";
import type { Reminder } from "@/modules/workspace/types/reminder.types";
import { ApiError } from "@/shares/lib/api/api-error";

const { save } = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/modules/workspace/hooks/use-save-reminder", () => ({
  useSaveReminder: () => ({ mutateAsync: save, isPending: false }),
}));
vi.mock("@/modules/workspace/hooks/use-calendar-conversion", () => ({
  useCalendarConversion: () => ({ data: undefined, isFetching: false }),
}));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "QA error",
}));

/** Snapshot đầy đủ để nhận refetch cùng UUID, không giả kiểu API thiếu field. */
const reminder: Reminder = {
  id: "reminder",
  ownerId: "owner",
  ownerEmail: "qa@example.test",
  ownerName: "QA",
  ownerUsername: "qa",
  title: "QA reminder",
  description: "",
  dueDate: "2026-12-03",
  calendarType: "SOLAR",
  dueTime: null,
  notifyMinutesBefore: 30,
  reminderDaysBefore: [],
  priority: "MEDIUM",
  isCompleted: false,
  completedAt: null,
  recurrence: "NONE",
  topic: null,
  createdAt: "2026-12-03T00:00:00Z",
  updatedAt: "2026-12-03T00:00:00Z",
};
beforeEach(() => {
  vi.clearAllMocks();
  save.mockResolvedValue(reminder);
});

it("query nhắc việc tải lại giữ title dirty và nhận mô tả chưa sửa", async () => {
  const { result, rerender } = renderHook(({ record }) => useReminderForm(record), {
    initialProps: { record: reminder },
  });
  act(() => result.current.form.setValue("title", "Nháp nhắc việc", { shouldDirty: true }));
  rerender({ record: { ...reminder, description: "Server cập nhật" } });
  await waitFor(() => expect(result.current.form.getValues("description")).toBe("Server cập nhật"));
  expect(result.current.form.getValues("title")).toBe("Nháp nhắc việc");
});

it("lỗi due_date snake_case được đặt vào dueDate thay vì lỗi chung", async () => {
  save.mockRejectedValueOnce(
    new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "QA root",
      details: { due_date: ["QA date error"] },
    }),
  );
  const { result } = renderHook(() => useReminderForm(reminder));
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(result.current.form.getFieldState("dueDate").error?.message).toBe("QA date error");
  expect(result.current.form.formState.errors.root).toBeUndefined();
});

it("hai submit nhắc việc cùng lượt chỉ gọi save và callback một lần", async () => {
  let finish!: (value: Reminder) => void;
  save.mockReturnValue(
    new Promise<Reminder>((resolve) => {
      finish = resolve;
    }),
  );
  const onSaved = vi.fn();
  const { result } = renderHook(() => useReminderForm(reminder, { onSaved }));
  let first!: Promise<void>, second!: Promise<void>;
  await act(async () => {
    first = result.current.onSubmit();
    second = result.current.onSubmit();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const calls = save.mock.calls.length;
  await act(async () => {
    finish(reminder);
    await Promise.all([first, second]);
  });
  expect(calls).toBe(1);
  expect(onSaved).toHaveBeenCalledOnce();
});
