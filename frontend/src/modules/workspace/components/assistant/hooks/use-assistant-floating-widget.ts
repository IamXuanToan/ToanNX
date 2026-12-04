"use client";

import { useEffect } from "react";

import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { useFloatingWidget } from "@/shares/hooks/use-floating-widget";
import { resolveFloatingLauncherSize } from "@/shares/constants/floating-widget";
import {
  ASSISTANT_LAUNCHER_SIZES,
  ASSISTANT_POPUP_DIMENSIONS,
  ASSISTANT_POPUP_MIN_DIMENSIONS,
  ASSISTANT_POPUP_SIZE_KEY,
  ASSISTANT_WIDGET_POSITION_KEY,
} from "../../../constants/defaults";
import { useAssistantBotProfile } from "../../../hooks/use-assistant-bot-profile";
import { ASSISTANT_PERMISSIONS } from "../../../permissions/assistant-permission";

/**
 * Nối quyền, hồ sơ bot và cấu hình nút chatbot vào engine nút nổi dùng chung.
 *
 * @returns Trạng thái tương tác cùng thông tin hiển thị và quyền chat hiện tại.
 */
export function useAssistantFloatingWidget() {
  const { data: currentUser } = useCurrentUser();
  const canChat = usePermission(ASSISTANT_PERMISSIONS.chat);
  const canLoadProfile = Boolean(currentUser) && canChat;
  const profile = useAssistantBotProfile(canLoadProfile).data;
  const isVisible = canLoadProfile && profile?.chatbotEnabled === true;
  const launcherSize = resolveFloatingLauncherSize(profile?.launcherSize);
  const widget = useFloatingWidget({
    positionKey: ASSISTANT_WIDGET_POSITION_KEY,
    popupSizeKey: ASSISTANT_POPUP_SIZE_KEY,
    buttonSize: ASSISTANT_LAUNCHER_SIZES[launcherSize],
    popupDimensions: ASSISTANT_POPUP_DIMENSIONS,
    minPopupDimensions: ASSISTANT_POPUP_MIN_DIMENSIONS,
    topClearance: 76,
    mobileBottomClearance: 76,
  });
  const { setIsOpen } = widget;
  useEffect(() => {
    if (!isVisible) setIsOpen(false);
  }, [isVisible, setIsOpen]);
  return {
    ...widget,
    isVisible,
    canChat,
    launcherSize,
    assistantName: profile?.name?.trim() || "",
    assistantAvatarUrl: profile?.avatar?.url ?? null,
  };
}
