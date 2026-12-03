import { apiClient } from "@/shares/lib/api/api-client";

/**
 * Các giá trị hợp lệ của `tiptap-ai`: `generate`, `rewrite`, `expand`, `summarize`, `fix_grammar`.
 */
export type TiptapAiMode = "generate" | "rewrite" | "expand" | "summarize" | "fix_grammar";

/**
 * Dữ liệu đầu vào dùng khi gửi thao tác `tiptap-ai` tới API.
 */
export type TiptapAiComposePayload = {
  prompt: string;
  mode: TiptapAiMode;
  selectedText?: string;
  documentContext?: string;
  usePersonalRag?: boolean;
};

/**
 * Dữ liệu kết quả `tiptap-ai` mà caller nhận sau khi xử lý.
 */
export type TiptapAiComposeResult = {
  html: string;
  modelUsed: string;
  tokensUsed: number;
  ragSources: string[];
};

/** Service gọi AI sinh & biên tập nội dung chuẩn HTML Tiptap (kèm RAG cá nhân). */
export const tiptapAiService = {
  /**
   * Gửi yêu cầu tạo hoặc biên tập nội dung bằng Trợ lý AI.
   *
   * @param payload - Payload đã chuẩn bị cho request hoặc callback.
   * @returns Promise chứa HTML AI tạo, model đã dùng, số token và nguồn RAG theo phản hồi API.
   */
  async compose(payload: TiptapAiComposePayload): Promise<TiptapAiComposeResult> {
    return (
      await apiClient.post<TiptapAiComposeResult>("/workspace/assistant/compose", payload, {
        timeoutMs: 65_000,
      })
    ).data;
  },
};
