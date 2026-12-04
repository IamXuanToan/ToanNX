import type { ApiModel } from "@/shares/types/api-schema";

/** Tóm tắt chủ đề gắn trong Nhắc việc, theo đúng serializer API. */
export type ReminderTopicSummary = ApiModel<"ReminderTopicSummaryResponse">;

/** Chủ đề dùng chung; owner chỉ ghi nguồn tạo, code là chuỗi theo contract API. */
export type ReminderTopic = ApiModel<"ReminderTopicResponse">;

/** Bộ lọc danh sách Chủ đề nhắc việc. */
export interface ReminderTopicFilters {
  page?: number;
  pageSize?: number;
  search?: string;
}

/** Payload thêm chủ đề; cập nhật dùng Partial tại service, giữ đúng field/giới hạn API. */
export type ReminderTopicInput = ApiModel<"ReminderTopicCreateValidateRequest">;
