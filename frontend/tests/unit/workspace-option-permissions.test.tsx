// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAssetOptions } from "@/modules/workspace/hooks/use-asset-options";
import { useSubscriptionOptions } from "@/modules/workspace/hooks/use-subscription-options";
import { ASSET_PERMISSIONS } from "@/modules/workspace/permissions/asset-permission";
import { SUBSCRIPTION_PERMISSIONS } from "@/modules/workspace/permissions/subscription-permission";

const mocks = vi.hoisted(() => ({
  permissions: new Set<string>(),
  assets: vi.fn().mockResolvedValue([]),
  subscriptions: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/modules/system/hooks/use-permission", () => ({
  usePermission: (code: string) => mocks.permissions.has(code),
}));
vi.mock("@/modules/workspace/services/asset.service", () => ({
  assetService: { listAll: mocks.assets },
}));
vi.mock("@/modules/workspace/services/subscription.service", () => ({
  subscriptionService: { listAll: mocks.subscriptions },
}));

/** Bọc hook trong cache độc lập. @param props - Nội dung hook cần kiểm. @returns Provider của ca kiểm. */
function Wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  mocks.permissions.clear();
  vi.clearAllMocks();
});
afterEach(cleanup);

describe.each([
  {
    name: "Thiết bị",
    hook: useAssetOptions,
    permission: ASSET_PERMISSIONS.read,
    list: mocks.assets,
  },
  {
    name: "Dịch vụ",
    hook: useSubscriptionOptions,
    permission: SUBSCRIPTION_PERMISSIONS.read,
    list: mocks.subscriptions,
  },
])("Danh mục $name", ({ hook, permission, list }) => {
  it("không gửi request phụ khi thiếu quyền đọc; tải lại sau khi quyền được cấp", async () => {
    const { result, rerender } = renderHook(() => hook(), { wrapper: Wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(list).not.toHaveBeenCalled();

    mocks.permissions.add(permission);
    rerender();
    await waitFor(() => expect(list).toHaveBeenCalledOnce());
    expect(list).toHaveBeenCalledWith({ ordering: "name" }, expect.any(AbortSignal));
  });

  it("tôn trọng enabled=false dù có quyền đọc", () => {
    mocks.permissions.add(permission);
    const { result } = renderHook(() => hook(false), { wrapper: Wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(list).not.toHaveBeenCalled();
  });
});
