import { apiClient } from "@/shares/lib/api/api-client";

import { WORKSPACE_API_ENDPOINTS } from "../constants/api-endpoints";
import { ASSISTANT_REQUEST_TIMEOUT_MS } from "../constants/defaults";
import type { AssistantChatInput, AssistantChatResult } from "../types/assistant.types";

/** Service trò chuyện & slash command với Trợ lý AI (BE `assistant_service.py`). */
export const assistantService = {
  /**
   * Thực hiện thao tác `chat` trên API Trợ lý AI, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param input - Dữ liệu đầu vào của thao tác.
   * @returns Promise chứa câu trả lời, hội thoại, thông tin model/token/fallback và tin nhắn có metadata nếu API trả về.
   */
  async chat(input: AssistantChatInput): Promise<AssistantChatResult> {
    return (
      await apiClient.post<AssistantChatResult>(WORKSPACE_API_ENDPOINTS.assistantChat, input, {
        opaqueKeys: ["toolCalls"],
        timeoutMs: ASSISTANT_REQUEST_TIMEOUT_MS,
      })
    ).data;
  },
};
