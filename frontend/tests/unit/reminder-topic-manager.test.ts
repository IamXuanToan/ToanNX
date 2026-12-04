// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useReminderTopicManager } from "@/modules/workspace/components/reminder/hooks/use-reminder-topic-manager";
import { REMINDER_TOPIC_PERMISSIONS } from "@/modules/workspace/permissions/reminder-topic-permission";

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  remove: vi.fn(),
  refetch: vi.fn(),
  canRead: true,
  pending: false,
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => (error: Error) => error.message,
}));
vi.mock("@/modules/system/hooks/use-permission", () => ({
  usePermission: (code: string) =>
    code === REMINDER_TOPIC_PERMISSIONS.read ? mocks.canRead : true,
}));
vi.mock("@/modules/workspace/hooks/use-save-reminder-topic", () => ({
  useSaveReminderTopic: () => ({ mutateAsync: mocks.save, isPending: false }),
}));
vi.mock("@/modules/workspace/hooks/use-delete-reminder-topic", () => ({
  useDeleteReminderTopic: () => ({ mutateAsync: mocks.remove, isPending: false }),
}));
vi.mock("@/modules/workspace/hooks/use-reminder-topic-options", () => ({
  useReminderTopicOptions: () => ({
    data: [],
    isPending: mocks.pending,
    isError: false,
    refetch: mocks.refetch,
  }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.canRead = true;
  mocks.pending = false;
  mocks.remove.mockResolvedValue(undefined);
});

it("hai submit cùng lượt chỉ tạo chủ đề một lần", async () => {
  let finish!: (entry: { id: string }) => void;
  mocks.save.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const onSelect = vi.fn();
  const { result } = renderHook(() => useReminderTopicManager(onSelect));
  act(() => result.current.setName("QA topic"));
  let first!: Promise<void>, second!: Promise<void>;
  act(() => {
    first = result.current.submitTopic();
    second = result.current.submitTopic();
  });
  const calls = mocks.save.mock.calls.length;
  await act(async () => {
    finish({ id: "saved" });
    await Promise.all([first, second]);
  });
  expect(calls).toBe(1);
  expect(onSelect).toHaveBeenCalledExactlyOnceWith("saved");
});

it("hai xác nhận xóa cùng lượt chỉ gọi API một lần", async () => {
  const { result } = renderHook(() => useReminderTopicManager());
  act(() =>
    result.current.openDelete({
      id: "topic",
      name: "QA",
      color: "#2563EB",
      isSystem: false,
      ownerId: null,
      code: "",
      sortOrder: 0,
      createdAt: "",
      updatedAt: "",
    }),
  );
  await act(async () => {
    await Promise.all([result.current.removeTopic(), result.current.removeTopic()]);
  });
  expect(mocks.remove).toHaveBeenCalledOnce();
});

it("query bị tắt vì thiếu read không hiển thị loading vô hạn", () => {
  mocks.canRead = false;
  mocks.pending = true;
  const { result } = renderHook(() => useReminderTopicManager());
  expect(result.current.isLoading).toBe(false);
});
