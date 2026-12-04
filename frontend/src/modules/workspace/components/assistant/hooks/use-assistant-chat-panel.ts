"use client";

import { getSyncedNow } from "@/shares/lib/server-time";

import type { KeyboardEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { formatUserDisplayName } from "@/shares/lib/user-display";

import {
  isClearSlashCommand,
  MASKED_SECRET_TEXT,
  resolveLocaleSlashCommands,
  type ResolvedAssistantSlashCommand,
} from "../../../constants/defaults";
import { useAssistantBotProfile } from "../../../hooks/use-assistant-bot-profile";
import { useAssistantChat } from "../../../hooks/use-assistant-chat";
import { useAssistantThread } from "../../../hooks/use-assistant-thread";
import { useClearAssistantThread } from "../../../hooks/use-clear-assistant-thread";
import { assistantConfigService } from "../../../services/assistant-config.service";
import type { AssistantMessage } from "../../../types/assistant.types";

/**
 * State cho giao diện 1 luồng chat Web duy nhất của Trợ lý AI:
 * đọc/phân trang tin nhắn cũ, gợi ý lệnh nhanh khi gõ `/`, gửi câu hỏi và làm mới luồng.
 *
 * @param canChat - Quyền `workspace.assistant.chat`.
 * @param enabled - Bật query tải lịch sử tin nhắn (vd: khi popup đang mở).
 * @returns Danh sách tin nhắn, danh sách gợi ý `/` theo ngôn ngữ, thông tin Bot & handlers thao tác.
 */
export function useAssistantChatPanel(canChat: boolean, enabled = true) {
  const t = useTranslations("workspace.assistant");
  const locale = useLocale();
  const [draft, setDraftState] = useState("");
  const [slashDismissed, setSlashDismissed] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const [olderMessages, setOlderMessages] = useState<AssistantMessage[]>([]);
  const [nextPage, setNextPage] = useState(2);
  const [exhaustedOlder, setExhaustedOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [pendingUserMsg, setPendingUserMsg] = useState<AssistantMessage | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const currentUser = useCurrentUser();
  const profileQuery = useAssistantBotProfile(canChat);
  const canSend = canChat && profileQuery.data?.chatbotEnabled === true;
  const threadQuery = useAssistantThread(canChat && enabled);
  const chatMutation = useAssistantChat();
  const clearMutation = useClearAssistantThread();

  const commands = useMemo(() => resolveLocaleSlashCommands(locale), [locale]);

  const slashSuggestions = useMemo(() => {
    if (!canSend || slashDismissed || !draft.startsWith("/") || /\s/.test(draft)) {
      return [];
    }
    const query = draft.slice(1).toLowerCase();
    if (!query) return commands;
    return commands.filter((cmd) => {
      const desc = t(`slashCommands.${cmd.key}`).toLowerCase();
      return (
        cmd.command.trim().slice(1).toLowerCase().includes(query) ||
        cmd.alias.slice(1).toLowerCase().includes(query) ||
        desc.includes(query)
      );
    });
  }, [canSend, commands, draft, slashDismissed, t]);

  const safeSuggestionIndex =
    slashSuggestions.length === 0
      ? 0
      : Math.min(Math.max(activeSuggestionIndex, 0), slashSuggestions.length - 1);

  const recentMessages = threadQuery.data?.messages ?? [];
  const mergedMap = new Map<string, AssistantMessage>();
  for (const msg of [...olderMessages, ...recentMessages]) {
    if (msg.role === "TOOL" || msg.role === "SYSTEM") continue;
    if (!msg.content?.trim()) continue;
    if (Array.isArray(msg.toolCalls) && msg.toolCalls.length > 0) continue;
    mergedMap.set(msg.id, msg);
  }
  if (pendingUserMsg && !mergedMap.has(pendingUserMsg.id)) {
    mergedMap.set(pendingUserMsg.id, pendingUserMsg);
  }
  const messages = [...mergedMap.values()].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  const hasMoreOlder = Boolean(threadQuery.data?.hasMoreMessages && !exhaustedOlder);
  // Chip trả lời nhanh chỉ hiện cho tin cuối cùng của Trợ lý (câu hỏi lựa chọn đang chờ).
  const lastMessage = messages.at(-1);
  const isAwaitingChoice = lastMessage?.role === "ASSISTANT" && !pendingUserMsg;
  const quickReplies = isAwaitingChoice ? (lastMessage?.quickReplies ?? []) : [];
  const quickInput = isAwaitingChoice ? (lastMessage?.quickInput ?? null) : null;

  /**
   * Cập nhật giá trị nháp cho Trợ lý AI.
   *
   * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
   */
  function setDraft(value: string) {
    setDraftState(value);
    setSlashDismissed(false);
    setActiveSuggestionIndex(0);
  }

  /**
   * Gửi tin nhắn hoặc câu trả lời nhanh tới cuộc hội thoại hiện tại.
   *
   * @param rawText - Nội dung tin nhắn thô trước khi chuẩn hóa và gửi.
   * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
   * @param options.secret - Giá trị giá trị bí mật của phần giao diện hiện tại.
   */
  async function sendMessage(rawText?: string, options: { secret?: boolean } = {}) {
    const text = (rawText ?? draft).trim();
    if (!text || !canSend || chatMutation.isPending || clearMutation.isPending) return;
    if (!rawText) {
      setDraftState("");
      setSlashDismissed(false);
    }

    if (isClearSlashCommand(text)) {
      await confirmClearThread();
      return;
    }

    setPendingUserMsg({
      id: `pending-user-${getSyncedNow().getTime()}`,
      conversationId: "",
      role: "USER",
      senderTelegramId: null,
      senderName: formatUserDisplayName(currentUser.data?.user, { includeUsername: false }),
      // Giá trị bí mật (mật khẩu) không hiện nguyên văn trong bong bóng chờ; server cũng lưu dạng che.
      content: options.secret ? MASKED_SECRET_TEXT : text,
      toolCalls: [],
      toolCallId: "",
      modelUsed: "",
      tokensUsed: 0,
      containsPrivateData: false,
      isError: false,
      quickReplies: [],
      quickInput: null,
      cards: [],
      createdAt: getSyncedNow().toISOString(),
    });

    try {
      await chatMutation.mutateAsync({ message: text });
      setPendingUserMsg(null);
    } catch {
      setPendingUserMsg(null);
    }
  }

  /**
   * Áp dụng lệnh slash được chọn vào ô nhập Trợ lý.
   *
   * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
   * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
   * @param options.runImmediately - Cờ chạy lệnh ngay sau khi chọn; false chỉ điền vào ô nhập. Mặc định theo !item.insertOnly.
   * @returns `true` khi lệnh được chèn vào ô nhập để sửa tiếp; `false` khi lệnh được gửi chạy ngay và ô nhập được xóa.
   */
  function selectSlashCommand(
    item: ResolvedAssistantSlashCommand,
    options: { runImmediately?: boolean } = {},
  ): boolean {
    const shouldRun = options.runImmediately ?? !item.insertOnly;
    setSlashDismissed(true);
    setActiveSuggestionIndex(0);
    if (shouldRun) {
      setDraftState("");
      void sendMessage(item.command.trim());
      return false;
    }
    setDraftState(`${item.command.trim()} `);
    return true;
  }

  /**
   * Xử lý phím gửi tin nhắn và lựa chọn lệnh trong ô nhập Trợ lý.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   * @returns `true` khi xử lý phím dẫn đến chèn lệnh để sửa tiếp; các nhánh gửi tin, điều hướng, đóng gợi ý hoặc không xử lý trả `false`.
   */
  function onInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      if (slashSuggestions.length > 0) {
        const target = slashSuggestions[safeSuggestionIndex];
        if (target) {
          event.preventDefault();
          return selectSlashCommand(target, { runImmediately: !target.insertOnly });
        }
      }
      event.preventDefault();
      void sendMessage();
      return false;
    }
    if (slashSuggestions.length === 0) return false;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestionIndex((safeSuggestionIndex + 1) % slashSuggestions.length);
      return false;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestionIndex(
        (safeSuggestionIndex - 1 + slashSuggestions.length) % slashSuggestions.length,
      );
      return false;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopImmediatePropagation?.();
      setSlashDismissed(true);
      return false;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const target = slashSuggestions[safeSuggestionIndex];
      return target ? selectSlashCommand(target, { runImmediately: false }) : false;
    }
    if (event.key === "Enter") {
      const target = slashSuggestions[safeSuggestionIndex];
      if (target) {
        event.preventDefault();
        return selectSlashCommand(target, { runImmediately: !target.insertOnly });
      }
    }
    return false;
  }

  /**
   * Tải trang tiếp theo và ghép vào danh sách hội thoại hiện tại.
   */
  async function loadMore() {
    if (loadingOlder || !hasMoreOlder) return;
    setLoadingOlder(true);
    try {
      const pageData = await assistantConfigService.getThread({ page: nextPage, pageSize: 50 });
      setOlderMessages((prev) => [...pageData.messages, ...prev]);
      if (!pageData.hasMoreMessages) {
        setExhaustedOlder(true);
      } else {
        setNextPage((prev) => prev + 1);
      }
    } finally {
      setLoadingOlder(false);
    }
  }

  /**
   * Xóa nội dung cuộc hội thoại sau khi người dùng xác nhận.
   */
  async function confirmClearThread() {
    await clearMutation.mutateAsync();
    setOlderMessages([]);
    setNextPage(2);
    setExhaustedOlder(false);
    setPendingUserMsg(null);
    setClearConfirmOpen(false);
    toast.success(t("clearSuccess"));
  }

  return {
    canSend,
    currentUser: currentUser.data?.user ?? null,
    botProfile: profileQuery.data ?? null,
    threadQuery,
    messages,
    commands,
    slashSuggestions,
    activeSuggestionIndex: safeSuggestionIndex,
    setActiveSuggestionIndex,
    selectSlashCommand,
    onInputKeyDown,
    hasMoreOlder,
    loadingOlder,
    loadMore,
    draft,
    setDraft,
    sendMessage,
    quickReplies,
    quickInput,
    isSending: chatMutation.isPending,
    chatError: chatMutation.error,
    clearConfirmOpen,
    setClearConfirmOpen,
    confirmClearThread,
    isClearing: clearMutation.isPending,
  };
}
