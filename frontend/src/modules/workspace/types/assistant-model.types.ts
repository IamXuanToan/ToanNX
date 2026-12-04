/** Metadata model AI do server đồng bộ từ nhà cung cấp. */
export type AssistantModel = {
  id: string;
  displayName: string;
  accessTier: string;
  available: boolean;
  unavailableReason: string;
  supportsTools: boolean;
  contextLength: number | null;
};

/** Chuỗi model chính/dự phòng và danh mục đã lưu DB. */
export type AssistantModelConfig = {
  models: AssistantModel[];
  syncedAt: string | null;
  primaryModel: string;
  fallbackModels: string[];
  freeOnly: boolean;
  timeoutSeconds: number;
};

/** Đầu vào lưu routing, không nhận catalog từ trình duyệt. */
export type AssistantModelConfigInput = Pick<
  AssistantModelConfig,
  "primaryModel" | "fallbackModels" | "freeOnly" | "timeoutSeconds"
>;
