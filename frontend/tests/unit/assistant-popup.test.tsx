// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import commonVi from "@/messages/vi.json";
import systemVi from "@/modules/system/messages/vi.json";
import { AssistantFloatingWidget } from "@/modules/workspace/components/assistant/assistant-floating-widget";
import {
  ASSISTANT_POPUP_DIMENSIONS,
  ASSISTANT_POPUP_SIZE_KEY,
  ASSISTANT_WIDGET_POSITION_KEY,
} from "@/modules/workspace/constants/defaults";
import workspaceVi from "@/modules/workspace/messages/vi.json";
import { workspaceKeys } from "@/modules/workspace/constants/query-keys";
import type { AssistantBotProfile } from "@/modules/workspace/types/assistant.types";

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const mockChat = vi.fn().mockResolvedValue({
  conversationId: "conv-1",
  reply: "Hôm nay bạn có 1 việc.",
  modelUsed: "cohere/command-a-plus",
  tokensUsed: 120,
  containsPrivateData: false,
  isFallback: false,
  fallbackAttempts: 1,
  fallbackCode: "",
  message: {
    id: "m-2",
    conversationId: "conv-1",
    role: "ASSISTANT",
    senderTelegramId: null,
    senderName: "ToanNX Bot",
    content: "Hôm nay bạn có 1 việc.",
    toolCalls: [],
    toolCallId: "",
    modelUsed: "cohere/command-a-plus",
    tokensUsed: 120,
    containsPrivateData: false,
    isError: false,
    createdAt: "2026-11-26T10:00:00Z",
  },
});

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/modules/system/hooks/use-current-user", () => ({
  useCurrentUser: () => ({
    data: {
      user: {
        id: "u1",
        email: "member@toannx.local",
        fullName: "Nguyễn Toàn",
        avatar: null,
      },
      permissions: ["workspace.assistant.chat"],
    },
  }),
}));

vi.mock("@/modules/system/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@/modules/workspace/services/assistant.service", () => ({
  assistantService: { chat: (...args: unknown[]) => mockChat(...args) },
}));

vi.mock("@/modules/workspace/services/assistant-config.service", () => ({
  assistantConfigService: {
    getBotProfile: vi.fn().mockResolvedValue({
      chatbotEnabled: true,
      name: "ToanNX Bot",
      avatar: null,
      launcherSize: "lg",
      activeModel: "cohere/command-a-plus",
      hasCustomPolicy: true,
    }),
    getThread: vi.fn().mockResolvedValue({
      messages: [
        {
          id: "m-init",
          conversationId: "conv-1",
          role: "USER",
          senderTelegramId: null,
          senderName: "Nguyễn Toàn",
          content: "/today",
          toolCalls: [],
          toolCallId: "",
          modelUsed: "",
          tokensUsed: 0,
          containsPrivateData: false,
          isError: false,
          createdAt: "2026-11-26T09:58:00Z",
        },
      ],
      hasMoreMessages: false,
      totalMessages: 1,
    }),
    clearThread: vi.fn().mockResolvedValue({ deletedCount: 1 }),
  },
}));

function wrap(
  node: ReactNode,
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider
        locale="vi"
        timeZone="Asia/Ho_Chi_Minh"
        messages={{ ...commonVi, system: systemVi, workspace: workspaceVi }}
      >
        {node}
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true, writable: true });
  Object.defineProperty(window, "innerHeight", { value: 800, configurable: true, writable: true });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe("AssistantFloatingWidget (Nút tròn kéo-thả & Popup bung thông minh)", () => {
  it("ẩn cả nút và popup khi tắt chatbot, hiện lại sau khi cấu hình bật được tải lại", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    wrap(<AssistantFloatingWidget />, client);
    const trigger = await screen.findByTestId("assistant-floating-trigger");
    fireEvent.click(trigger);
    await screen.findByTestId("assistant-popup-panel");
    const profile = client.getQueryData<AssistantBotProfile>(workspaceKeys.assistantBotProfile())!;
    act(() =>
      client.setQueryData(workspaceKeys.assistantBotProfile(), {
        ...profile,
        chatbotEnabled: false,
      }),
    );
    await waitFor(() => {
      expect(screen.queryByTestId("assistant-floating-trigger")).toBeNull();
      expect(screen.queryByTestId("assistant-popup-panel")).toBeNull();
    });
    expect(mockChat).not.toHaveBeenCalled();
    act(() =>
      client.setQueryData(workspaceKeys.assistantBotProfile(), {
        ...profile,
        chatbotEnabled: true,
      }),
    );
    await screen.findByTestId("assistant-floating-trigger");
    expect(screen.queryByTestId("assistant-popup-panel")).toBeNull();
  });
  it("render nút tròn Avatar/Bot, không có nút cấu hình user, mở popup hướng lên trên trái ở góc phải dưới", async () => {
    wrap(<AssistantFloatingWidget />);

    const trigger = await screen.findByTestId("assistant-floating-trigger");
    expect(trigger.className).toContain("rounded-full");
    await waitFor(() => {
      expect(trigger.getAttribute("data-launcher-size")).toBe("lg");
      expect(trigger.style.width).toBe("60px");
      expect(trigger.style.height).toBe("60px");
      const avatar = trigger.querySelector('[data-slot="assistant-avatar"]');
      expect(avatar?.className).toContain("size-full");
      expect(avatar?.className).not.toContain("data-[size=lg]:size-10");
      expect(avatar?.className).not.toContain("size-10");
    });

    // Click nút tròn (không kéo) -> mở popup bung ra phía trên-trái
    fireEvent.pointerDown(trigger, { pointerId: 1, button: 0, clientX: 1220, clientY: 740 });
    fireEvent.pointerUp(trigger, { pointerId: 1, button: 0, clientX: 1220, clientY: 740 });

    const panel = await screen.findByTestId("assistant-popup-panel");
    expect(panel.getAttribute("data-placement")).toBe("top-left");
    expect(panel.textContent).toContain("ToanNX Bot");
    expect(panel.style.width).toBe("420px");

    // User Portal không còn nút mở config, đổi cỡ popup, lịch sử luồng hay nhãn kỹ thuật model/tokens
    expect(screen.queryByTestId("assistant-popup-config")).toBeNull();
    expect(screen.queryByTestId("assistant-popup-threads")).toBeNull();
    expect(screen.queryByTestId("assistant-size-compact")).toBeNull();
    expect(screen.queryByTestId("assistant-size-large")).toBeNull();
    expect(panel.textContent).not.toContain("cohere/command-a-plus");
    expect(panel.textContent).not.toContain("Policy");

    // Nút xóa lịch sử nằm gọn trên header cạnh nút đóng & mở hộp xác nhận
    await waitFor(() => {
      expect(screen.getByTestId("assistant-clear-thread-btn")).toBeTruthy();
    });

    // Bấm badge lệnh nhanh thân thiện ("Hôm nay") vẫn gửi `/hom_nay`
    fireEvent.click(screen.getByRole("button", { name: "Hôm nay" }));
    await waitFor(() => {
      expect(mockChat).toHaveBeenCalledWith({ message: "/hom_nay" });
    });

    fireEvent.click(screen.getByTestId("assistant-popup-close"));
    expect(screen.queryByTestId("assistant-popup-panel")).toBeNull();
  });

  it("kéo thả nút tròn ra giữa màn hình sẽ tự động hít sát vào cạnh gần nhất trong 4 cạnh", async () => {
    wrap(<AssistantFloatingWidget />);
    const trigger = await screen.findByTestId("assistant-floating-trigger");

    // Kéo từ phải-dưới (1216, 736) lên vùng gần mép trên nhưng giữa theo chiều ngang (~(500, 90))
    fireEvent.pointerDown(trigger, { pointerId: 4, button: 0, clientX: 1216, clientY: 736 });
    fireEvent.pointerMove(trigger, { pointerId: 4, clientX: 500, clientY: 90 });
    fireEvent.pointerUp(trigger, { pointerId: 4, button: 0, clientX: 500, clientY: 90 });

    const savedRaw = window.localStorage.getItem(ASSISTANT_WIDGET_POSITION_KEY);
    expect(savedRaw).toBeTruthy();
    const savedRatio = JSON.parse(savedRaw as string) as { xRatio: number; yRatio: number };
    expect(savedRatio.yRatio).toBe(0);
    expect(trigger.style.top).toBe("76px");
  });

  it("kéo thả nút tròn lên góc trên-trái sẽ lưu vị trí và tự động bung popup xuống dưới-phải", async () => {
    wrap(<AssistantFloatingWidget />);
    const trigger = await screen.findByTestId("assistant-floating-trigger");

    // Kéo mạnh về góc trên-trái (delta lớn từ phải-dưới lên (-1200, -700))
    fireEvent.pointerDown(trigger, { pointerId: 2, button: 0, clientX: 1220, clientY: 740 });
    fireEvent.pointerMove(trigger, { pointerId: 2, clientX: 20, clientY: 20 });
    fireEvent.pointerUp(trigger, { pointerId: 2, button: 0, clientX: 20, clientY: 20 });

    // Không tự bật popup khi vừa kéo xong; vị trí đã lưu vào localStorage (không tiền tố toannx)
    expect(screen.queryByTestId("assistant-popup-panel")).toBeNull();
    const saved = window.localStorage.getItem(ASSISTANT_WIDGET_POSITION_KEY);
    expect(saved).toBeTruthy();
    expect(ASSISTANT_WIDGET_POSITION_KEY).not.toContain("toannx");

    // Bấm lại nút tròn sau khi kéo -> popup tự động bung xuống dưới-phải ("bottom-right")
    fireEvent.pointerDown(trigger, { pointerId: 3, button: 0, clientX: 30, clientY: 30 });
    fireEvent.pointerUp(trigger, { pointerId: 3, button: 0, clientX: 30, clientY: 30 });

    const panel = await screen.findByTestId("assistant-popup-panel");
    expect(panel.getAttribute("data-placement")).toBe("bottom-right");
  });

  it("kéo resize popup chatbot giữ nguyên kích thước mới, lưu localStorage và khôi phục về mặc định", async () => {
    wrap(<AssistantFloatingWidget />);
    const trigger = await screen.findByTestId("assistant-floating-trigger");

    // Mở popup ở vị trí mặc định (góc phải-dưới -> bung top-left)
    fireEvent.pointerDown(trigger, { pointerId: 10, button: 0, clientX: 1220, clientY: 740 });
    fireEvent.pointerUp(trigger, { pointerId: 10, button: 0, clientX: 1220, clientY: 740 });

    const panel = await screen.findByTestId("assistant-popup-panel");
    expect(panel.style.width).toBe(`${ASSISTANT_POPUP_DIMENSIONS.width}px`);
    expect(screen.queryByTestId("assistant-reset-size-btn")).toBeNull();

    // Kéo cạnh trái sang trái thêm 160px -> width tăng từ 420 lên 580px
    const hHandle = screen.getByTestId("assistant-resize-horizontal");
    fireEvent.pointerDown(hHandle, { pointerId: 11, button: 0, clientX: 800, clientY: 400 });
    fireEvent.pointerMove(hHandle, { pointerId: 11, clientX: 640, clientY: 400 });
    fireEvent.pointerUp(hHandle, { pointerId: 11, button: 0, clientX: 640, clientY: 400 });

    // Sau khi thả chuột vẫn giữ nguyên 580px và đã lưu vào localStorage
    expect(panel.style.width).toBe("580px");
    const savedSizeRaw = window.localStorage.getItem(ASSISTANT_POPUP_SIZE_KEY);
    expect(savedSizeRaw).toBeTruthy();
    expect(JSON.parse(savedSizeRaw as string)).toMatchObject({ width: 580 });

    // Nút đặt lại kích thước mặc định hiển thị -> bấm vào thì khôi phục về 420px
    const resetBtn = await screen.findByTestId("assistant-reset-size-btn");
    fireEvent.click(resetBtn);
    expect(panel.style.width).toBe(`${ASSISTANT_POPUP_DIMENSIONS.width}px`);
    expect(screen.queryByTestId("assistant-reset-size-btn")).toBeNull();
  });
});
