// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useReminderTable } from "@/modules/workspace/components/reminder/hooks/use-reminder-table";

const state = vi.hoisted(() => ({ allowed: false, topics: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/modules/system/hooks/use-permission", () => ({ usePermission: () => state.allowed }));
vi.mock("@/shares/hooks/use-bulk-actions", () => ({ useBulkActions: () => ({}) }));
vi.mock("@/shares/hooks/use-resource-mutation", () => ({ useResourceMutation: () => ({}) }));
vi.mock("@/shares/hooks/use-table-state", () => ({
  useTableState: () => ({ extraFilters: {}, filters: {}, getFilterValues: () => [] }),
}));
vi.mock("@/modules/workspace/hooks/use-reminder-topic-options", () => ({
  useReminderTopicOptions: state.topics,
}));
vi.mock("@/modules/workspace/hooks/use-reminders", () => ({ useReminders: () => ({}) }));
vi.mock("@/modules/workspace/hooks/use-delete-reminder", () => ({ useDeleteReminder: () => ({}) }));
vi.mock("@/modules/workspace/hooks/use-workspace-owner-options", () => ({
  useWorkspaceOwnerOptions: () => ({ canFilterOwner: false }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  state.topics.mockReturnValue({ data: [] });
});

describe("Bộ lọc Chủ đề của danh sách Nhắc việc", () => {
  it("không tải danh mục khi thành viên thiếu quyền đọc Chủ đề", () => {
    state.allowed = false;
    const { result } = renderHook(() => useReminderTable());
    expect(state.topics).toHaveBeenCalledWith(false);
    expect(result.current.topicOptions).toEqual([]);
  });
  it("có quyền thì tải đủ options, không cắt danh sách ở 100 mục", () => {
    state.allowed = true;
    state.topics.mockReturnValue({
      data: Array.from({ length: 101 }, (_, index) => ({
        id: String(index),
        name: `Chủ đề ${index}`,
      })),
    });
    const { result } = renderHook(() => useReminderTable());
    expect(state.topics).toHaveBeenCalledWith(true);
    expect(result.current.topicOptions).toHaveLength(101);
  });
});
