// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReminderForm } from "@/modules/workspace/components/reminder/reminder-form";
import { reminderSchema } from "@/modules/workspace/schemas/reminder.schema";
import type { Reminder } from "@/modules/workspace/types/reminder.types";

const { convert, save } = vi.hoisted(() => ({ convert: vi.fn(), save: vi.fn() }));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "error",
}));
vi.mock("@/modules/workspace/hooks/use-save-reminder", () => ({
  useSaveReminder: () => ({ mutateAsync: save, isPending: false }),
}));
vi.mock("@/modules/workspace/hooks/use-calendar-conversion", () => ({
  useCalendarConversion: convert,
}));
vi.mock("@/shares/components/common/select-field", () => ({
  SelectField: ({
    id,
    value,
    onValueChange,
    options,
  }: {
    id: string;
    value: string;
    onValueChange: (value: string) => void;
    options: { value: string; label: string }[];
  }) => (
    <select id={id} value={value} onChange={(event) => onValueChange(event.target.value)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));
vi.mock("@/modules/workspace/components/reminder/reminder-topic-select", () => ({
  ReminderTopicSelect: () => null,
}));
vi.mock("@/shares/components/common/chip-list-input", () => ({ ChipListInput: () => null }));
vi.mock("@/shares/components/common/form-back-button", () => ({ FormBackButton: () => null }));
vi.mock("@/shares/components/common/date-time-picker", () => ({ DateTimePicker: () => null }));

/**
 * Mở form mới và chọn âm lịch theo chu kỳ, dùng kết quả chuyển đổi giả cố định.
 * @param recurrence - Chu kỳ người dùng chọn trong form.
 */
function showLunarForm(recurrence: string) {
  convert.mockReturnValue({
    data: {
      dueDate: "2023-04-05",
      lunarDay: 15,
      lunarMonth: 2,
      lunarYear: 2023,
      lunarIsLeapMonth: true,
    },
    isFetching: false,
  });
  render(<ReminderForm defaultDueDate="2023-03-07" />);
  fireEvent.change(screen.getByLabelText("lunar.calendarType"), { target: { value: "LUNAR" } });
  fireEvent.change(screen.getByLabelText("fields.recurrence"), { target: { value: recurrence } });
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Lịch nhắc việc âm lịch", () => {
  it("khóa Hủy khi form dialog đang lưu và mở lại sau hoàn tất", async () => {
    convert.mockReturnValue({ data: undefined, isFetching: false });
    let finish!: (value: { id: string }) => void;
    save.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const onCancel = vi.fn();
    render(<ReminderForm onCancel={onCancel} onSaved={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("fields.title"), { target: { value: "QA pending" } });
    fireEvent.click(screen.getByRole("button", { name: "save" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    const cancel = screen.getByRole("button", { name: "cancel" });
    const disabledWhilePending = (cancel as HTMLButtonElement).disabled;
    fireEvent.click(cancel);
    finish({ id: "saved" });
    await waitFor(() => expect((cancel as HTMLButtonElement).disabled).toBe(false));
    expect(disabledWhilePending).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();
  });
  it("sửa ngày của bản ghi tháng nhuận cũ vẫn giữ đúng tháng đã lưu mà không cần checkbox", () => {
    convert.mockReturnValue({ data: undefined, isFetching: false });
    const reminder: Reminder = {
      id: "reminder-leap",
      ownerId: "owner-1",
      ownerEmail: "owner@example.test",
      ownerName: "Chủ sở hữu",
      ownerUsername: "owner",
      title: "Rằm",
      description: "",
      dueDate: "2023-04-05",
      calendarType: "LUNAR",
      lunarDay: 15,
      lunarMonth: 2,
      lunarYear: 2023,
      lunarIsLeapMonth: true,
      dueTime: null,
      notifyMinutesBefore: 30,
      reminderDaysBefore: [],
      priority: "MEDIUM",
      isCompleted: false,
      completedAt: null,
      recurrence: "NONE",
      topic: null,
      createdAt: "2023-01-01T00:00:00Z",
      updatedAt: "2023-01-01T00:00:00Z",
    };
    render(<ReminderForm reminder={reminder} />);
    fireEvent.change(screen.getByLabelText("lunar.day"), { target: { value: "16" } });
    expect(convert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        lunarDay: 16,
        lunarMonth: 2,
        lunarYear: 2023,
        lunarIsLeapMonth: true,
      }),
      true,
    );
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("lặp hàng tháng chỉ nhập ngày và lưu đúng kỳ nhuận được tính, không lưu tháng/năm ẩn cũ", async () => {
    save.mockResolvedValue({ id: "reminder-1" });
    showLunarForm("MONTHLY");
    expect(screen.queryByLabelText("lunar.month")).toBeNull();
    expect(screen.queryByLabelText("lunar.year")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.change(screen.getByLabelText("lunar.day"), { target: { value: "15" } });
    fireEvent.change(screen.getByLabelText("fields.title"), { target: { value: "Nhắc ngày rằm" } });
    expect(convert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        lunarDay: 15,
        lunarMonth: undefined,
        lunarYear: undefined,
        dueDate: "2023-03-07",
      }),
      true,
    );
    fireEvent.click(screen.getByRole("button", { name: "save" }));
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(
        expect.objectContaining({
          dueDate: "2023-04-05",
          lunarDay: 15,
          lunarMonth: 2,
          lunarYear: 2023,
          lunarIsLeapMonth: true,
        }),
      ),
    );
  });

  it("lặp hàng năm có ngày/tháng, không lặp có đủ ngày/tháng/năm và không có nút tháng nhuận", () => {
    showLunarForm("YEARLY");
    expect(screen.getByLabelText("lunar.month")).toBeTruthy();
    expect(screen.queryByLabelText("lunar.year")).toBeNull();
    fireEvent.change(screen.getByLabelText("fields.recurrence"), { target: { value: "NONE" } });
    expect(screen.getByLabelText("lunar.year")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByLabelText("lunar.time").tagName).toBe("BUTTON");
  });

  it("không lưu khi kết quả chuyển đổi mới đang tải", async () => {
    showLunarForm("MONTHLY");
    convert.mockReturnValue({ data: undefined, isFetching: true });
    fireEvent.change(screen.getByLabelText("lunar.day"), { target: { value: "15" } });
    fireEvent.change(screen.getByLabelText("fields.title"), { target: { value: "Rằm" } });
    fireEvent.click(screen.getByRole("button", { name: "save" }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(save).not.toHaveBeenCalled();
  });

  it("schema không đòi trường ẩn, nhưng kiểm ngày rằm/ngày không hợp lệ", () => {
    const values = {
      title: "Rằm",
      description: "",
      dueDate: "2023-03-07",
      calendarType: "LUNAR",
      lunarDay: "15",
      lunarMonth: "",
      lunarYear: "",
      dueTime: "",
      notifyMinutesBefore: "30",
      reminderDaysBefore: [],
      priority: "MEDIUM",
      recurrence: "MONTHLY",
      topicId: "",
    };
    const schema = reminderSchema((key) => key);
    expect(schema.safeParse(values).success).toBe(true);
    expect(schema.safeParse({ ...values, lunarDay: "31" }).success).toBe(false);
    expect(schema.safeParse({ ...values, reminderDaysBefore: ["0"] }).success).toBe(false);
    expect(schema.safeParse({ ...values, reminderDaysBefore: ["366"] }).success).toBe(false);
    expect(
      schema.safeParse({
        ...values,
        reminderDaysBefore: Array.from({ length: 12 }, (_, i) => String(i + 1)),
      }).success,
    ).toBe(true);
    expect(
      schema.safeParse({
        ...values,
        reminderDaysBefore: Array.from({ length: 13 }, (_, i) => String(i + 1)),
      }).success,
    ).toBe(false);
    expect(schema.safeParse({ ...values, recurrence: "YEARLY" }).success).toBe(false);
    expect(schema.safeParse({ ...values, recurrence: "YEARLY", lunarMonth: "2" }).success).toBe(
      true,
    );
  });
});
