"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import type { ChipItemParseResult } from "@/shares/components/common/hooks/use-chip-list-input";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { isApiError } from "@/shares/lib/api/api-error";

import { useAssistantConfig } from "../../../hooks/use-assistant-config";
import { useSaveAssistantConfig } from "../../../hooks/use-save-assistant-config";
import {
  ASSISTANT_CONFIG_FORM_FIELDS,
  assistantConfigSchema,
  type AssistantConfigFormValues,
} from "../../../schemas/assistant-config.schema";
import type { AssistantConfig } from "../../../types/assistant.types";

const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Chuyển các mốc ngày nhắc trước thành dữ liệu chip hiển thị.
 *
 * @param days - Các mốc ngày cần chuẩn hóa hoặc hiển thị.
 * @param fallback - Giá trị hiển thị dự phòng khi nguồn thiếu hoặc không hợp lệ. Mặc định `[]`.
 * @returns Các số ngày dạng chuỗi từ days nếu có phần tử, nếu không từ fallback; giữ thứ tự đầu vào.
 */
function toDayChips(days?: number[] | null, fallback: number[] = []): string[] {
  return (days?.length ? days : fallback).map((d) => String(d));
}

/**
 * Sắp các mốc ngày theo thứ tự giảm dần.
 *
 * @param items - Danh sách phần tử nguồn cần hiển thị hoặc xử lý.
 * @returns Bản sao các chuỗi số ngày, sắp theo giá trị số giảm dần.
 */
function sortDaysDesc(items: string[]): string[] {
  return [...items].sort((a, b) => Number(b) - Number(a));
}

/**
 * Sắp các khung giờ theo thứ tự tăng dần.
 *
 * @param items - Danh sách phần tử nguồn cần hiển thị hoặc xử lý.
 * @returns Bản sao các chuỗi giờ, sắp tăng dần theo thứ tự từ điển.
 */
function sortTimeAsc(items: string[]): string[] {
  return [...items].sort();
}

/**
 * Chuyển cấu hình hoặc bản ghi API thành giá trị form.
 *
 * @param config - Cấu hình của biểu đồ hoặc phần giao diện hiện tại.
 * @param config.chatbotEnabled - Công tắc chung chatbot Web và Telegram, mặc định bật cho dữ liệu cũ.
 * @param config.assistantName - Giá trị tên hiển thị Chatbot AI của phần giao diện hiện tại.
 * @param config.launcherSize - Giá trị kích thước nút tròn Chatbot AI của phần giao diện hiện tại.
 * @param config.assistantSystemPrompt - Giá trị policy / Chỉ dẫn trả lời của Chatbot AI của phần giao diện hiện tại.
 * @param config.preferredAiModel - Giá trị model AI ưu tiên của phần giao diện hiện tại.
 * @param config.aiDailyTokenLimit - Giá trị giới hạn token AI / ngày của phần giao diện hiện tại.
 * @param config.telegramAiEnabled - Giá trị cho phép Chatbot AI hoạt động trên Telegram của phần giao diện hiện tại.
 * @param config.telegramGroupRequireMention - Giá trị trong nhóm phải @tag bot hoặc reply tin nhắn bot của phần giao diện hiện tại.
 * @param config.telegramGroupToolPolicy - Giá trị quyền đọc dữ liệu cá nhân trong nhóm của phần giao diện hiện tại.
 * @param config.telegramGroupHideAmounts - Giá trị ẩn số tiền nhạy cảm khi trả lời trong nhóm của phần giao diện hiện tại.
 * @param config.telegramGroupReplyInDm - Giá trị nhắn chi tiết riêng tư qua tin nhắn riêng (DM) chính chủ của phần giao diện hiện tại.
 * @param config.digestTimeSlots - Giá trị khung giờ gửi Digest (HH:MM) của phần giao diện hiện tại.
 * @param config.digestSections - Giá trị nội dung đưa vào Digest của phần giao diện hiện tại.
 * @param config.warrantyAlertDays - Giá trị cảnh báo hết bảo hành trước của phần giao diện hiện tại.
 * @param config.subscriptionDefaultAlertDays - Giá trị cảnh báo gia hạn dịch vụ trước của phần giao diện hiện tại.
 * @param config.assistantAvatar - Thông tin ảnh đại diện Trợ lý được API cung cấp cho giao diện.
 * @param config.availableAiModels - Các model AI hiện được hệ thống công bố để lựa chọn cấu hình.
 * @param config.telegramBotConfigured - Cờ Bot Telegram dùng chung đã được cấu hình ở hệ thống.
 * @param config.telegramBotUsername - Tên đăng nhập công khai của Bot Telegram dùng chung.
 * @param config.telegramBotUrl - URL công khai để người dùng mở Bot Telegram.
 * @param config.telegramCommands - Các lệnh Telegram mà giao diện cho phép chọn hoặc tra cứu.
 * @param config.availableDigestSections - Các mục nội dung được phép đưa vào bản tin cá nhân.
 * @returns Giá trị form cấu hình Trợ lý, chuẩn hóa lựa chọn enum, avatar và hạn mức, áp dụng giá trị dự phòng cho lịch gửi/các mục/số ngày.
 */
function toFormValues(config: AssistantConfig): AssistantConfigFormValues {
  return {
    chatbotEnabled: config.chatbotEnabled ?? true,
    assistantName: config.assistantName || "",
    assistantAvatarId: config.assistantAvatar?.id ?? null,
    launcherSize:
      config.launcherSize === "sm" || config.launcherSize === "lg" ? config.launcherSize : "md",
    assistantSystemPrompt: config.assistantSystemPrompt || "",
    preferredAiModel: config.preferredAiModel || "",
    aiDailyTokenLimit: config.aiDailyTokenLimit !== null ? String(config.aiDailyTokenLimit) : "",
    telegramAiEnabled: config.telegramAiEnabled,
    telegramGroupRequireMention: config.telegramGroupRequireMention,
    telegramGroupToolPolicy:
      config.telegramGroupToolPolicy === "DISABLED" ||
      config.telegramGroupToolPolicy === "ALL_MEMBERS"
        ? config.telegramGroupToolPolicy
        : "OWNER_ONLY",
    telegramGroupHideAmounts: config.telegramGroupHideAmounts,
    telegramGroupReplyInDm: config.telegramGroupReplyInDm,
    digestTimeSlots: config.digestTimeSlots?.length ? config.digestTimeSlots : ["08:00"],
    digestSections: config.digestSections ?? ["reminders", "warranty", "subscriptions", "finance"],
    warrantyAlertDays: toDayChips(config.warrantyAlertDays, [30, 7, 1]),
    subscriptionDefaultAlertDays: toDayChips(config.subscriptionDefaultAlertDays, [7, 3, 1]),
  };
}

/**
 * State quản trị Chatbot AI dùng chung trên Admin (`/quan-tri/he-thong/tro-ly-ai`):
 * đồng bộ form Avatar/Tên/Kích thước nút tròn/Policy/Model/Telegram AI và trình chọn ảnh Thư viện.
 *
 * @param canReadConfig - Quyền đọc `workspace.assistant_config.read`.
 * @returns Query, form, avatar preview và handlers thao tác.
 */
export function useAssistantAdminPanel(canReadConfig: boolean) {
  const tValidation = useTranslations("workspace.validation");
  const configQuery = useAssistantConfig(canReadConfig);
  const save = useSaveAssistantConfig();
  const errorMessage = useApiErrorMessage();

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [pickedAvatar, setPickedAvatar] = useState<{ id: string; url: string } | null>(null);

  const schema = useMemo(() => assistantConfigSchema(tValidation), [tValidation]);
  const defaults: AssistantConfigFormValues = {
    chatbotEnabled: true,
    assistantName: "",
    assistantAvatarId: null,
    launcherSize: "md",
    assistantSystemPrompt: "",
    preferredAiModel: "",
    aiDailyTokenLimit: "",
    telegramAiEnabled: true,
    telegramGroupRequireMention: true,
    telegramGroupToolPolicy: "OWNER_ONLY",
    telegramGroupHideAmounts: false,
    telegramGroupReplyInDm: false,
    digestTimeSlots: ["08:00"],
    digestSections: ["reminders", "warranty", "subscriptions", "finance"],
    warrantyAlertDays: ["30", "7", "1"],
    subscriptionDefaultAlertDays: ["7", "3", "1"],
  };

  const form = useForm<AssistantConfigFormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    values: configQuery.data ? toFormValues(configQuery.data) : undefined,
  });

  const assistantAvatarId = useWatch({ control: form.control, name: "assistantAvatarId" });
  const assistantName = useWatch({ control: form.control, name: "assistantName" });
  const digestTimeSlots = useWatch({ control: form.control, name: "digestTimeSlots" });
  const digestSections = useWatch({ control: form.control, name: "digestSections" });
  const warrantyAlertDays = useWatch({ control: form.control, name: "warrantyAlertDays" });
  const subscriptionDefaultAlertDays = useWatch({
    control: form.control,
    name: "subscriptionDefaultAlertDays",
  });

  const assistantAvatarUrl =
    assistantAvatarId === null
      ? null
      : pickedAvatar && pickedAvatar.id === assistantAvatarId
        ? pickedAvatar.url
        : configQuery.data?.assistantAvatar?.id === assistantAvatarId
          ? configQuery.data.assistantAvatar.url
          : null;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        assistantName: values.assistantName,
        assistantAvatarId: values.assistantAvatarId,
        launcherSize: values.launcherSize,
        assistantSystemPrompt: values.assistantSystemPrompt,
        preferredAiModel: values.preferredAiModel,
        aiDailyTokenLimit: values.aiDailyTokenLimit ? Number(values.aiDailyTokenLimit) : null,
        chatbotEnabled: values.chatbotEnabled,
        telegramAiEnabled: values.telegramAiEnabled,
        telegramGroupRequireMention: values.telegramGroupRequireMention,
        telegramGroupToolPolicy: values.telegramGroupToolPolicy,
        telegramGroupHideAmounts: values.telegramGroupHideAmounts,
        telegramGroupReplyInDm: values.telegramGroupReplyInDm,
        digestTimeSlots: values.digestTimeSlots,
        digestSections: values.digestSections,
        warrantyAlertDays: values.warrantyAlertDays
          .map((d) => Number(d))
          .filter((d) => Number.isInteger(d) && d >= 0 && d <= 365),
        subscriptionDefaultAlertDays: values.subscriptionDefaultAlertDays
          .map((d) => Number(d))
          .filter((d) => Number.isInteger(d) && d >= 0 && d <= 365),
      });
    } catch (error) {
      const fields = isApiError(error) ? error.fieldErrors() : {};
      const matched = ASSISTANT_CONFIG_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) {
        form.setError(name as keyof AssistantConfigFormValues, { message: fields[name] });
      }
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });

  return {
    configQuery,
    form,
    onSubmit,
    isSubmitting: save.isPending,
    libraryOpen,
    setLibraryOpen,
    assistantName: assistantName ?? "",
    assistantAvatarUrl,
    /**
     * Áp dụng bộ cấu hình gợi ý vào các trường đang chỉnh sửa.
     *
     * @param promptText - Nội dung hướng dẫn AI cần áp dụng vào form.
     */
    applyPreset: (promptText: string) => {
      form.setValue("assistantSystemPrompt", promptText, {
        shouldDirty: true,
        shouldValidate: true,
      });
    },
    /**
     * Chọn ảnh đại diện cho Trợ lý AI.
     *
     * @param file - File người dùng chọn hoặc bản ghi file đang được xử lý.
     * @param file.id - Khóa chính bản ghi cần thao tác.
     * @param file.url - URL cần kiểm tra hoặc mở.
     */
    selectAvatar: (file: { id: string; url: string }) => {
      setPickedAvatar({ id: file.id, url: file.url });
      form.setValue("assistantAvatarId", file.id, { shouldDirty: true, shouldValidate: true });
      setLibraryOpen(false);
    },
    /**
     * Xóa ảnh đại diện cho Trợ lý AI.
     */
    removeAvatar: () => {
      setPickedAvatar(null);
      form.setValue("assistantAvatarId", null, { shouldDirty: true, shouldValidate: true });
    },
    digestTimeSlots: digestTimeSlots ?? [],
    digestSections: digestSections ?? [],
    warrantyAlertDays: warrantyAlertDays ?? [],
    subscriptionDefaultAlertDays: subscriptionDefaultAlertDays ?? [],
    sortTimeAsc,
    sortDaysDesc,
    /**
     * Phân tích khung giờ nhập và kiểm giới hạn giờ/phút.
     *
     * @param raw - Giá trị thô trước khi chuẩn hóa.
     * @returns Kết quả parse chip giờ gồm value đã chuẩn hóa khi hợp lệ hoặc error mô tả lỗi đầu vào.
     */
    parseTimeSlot: (raw: string): ChipItemParseResult => {
      if (!HHMM_REGEX.test(raw)) {
        return { error: tValidation("timeSlot") };
      }
      return { value: raw };
    },
    /**
     * Phân tích số ngày nhắc trước theo giới hạn cấu hình hỗ trợ.
     *
     * @param raw - Giá trị thô trước khi chuẩn hóa.
     * @returns Kết quả parse chip số ngày gồm value hợp lệ hoặc error mô tả lỗi đầu vào.
     */
    parseAlertDay: (raw: string): ChipItemParseResult => {
      if (!/^\d+$/.test(raw)) {
        return { error: tValidation("alertDay") };
      }
      const day = Number(raw);
      if (day < 0 || day > 365) {
        return { error: tValidation("alertDay") };
      }
      return { value: String(day) };
    },
    /**
     * Thêm hoặc bỏ mục nội dung khỏi cấu hình đang chọn.
     *
     * @param section - Khóa mục nội dung đang được chọn hoặc bỏ chọn.
     * @param checked - Trạng thái chọn hoặc bật mới của control.
     */
    toggleSection: (section: string, checked: boolean) => {
      const current = form.getValues("digestSections");
      const next = checked
        ? current.includes(section)
          ? current
          : [...current, section]
        : current.filter((item) => item !== section);
      form.setValue("digestSections", next, { shouldDirty: true, shouldValidate: true });
    },
  };
}
