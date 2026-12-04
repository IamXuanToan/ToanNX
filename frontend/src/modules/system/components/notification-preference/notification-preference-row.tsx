"use client";

import { useTranslations } from "next-intl";
import { Checkbox } from "@/shares/components/ui/checkbox";
import { Label } from "@/shares/components/ui/label";
import { useNotificationEventLabels } from "./hooks/use-notification-event-labels";
import type {
  NotificationChannel,
  NotificationPreferenceInput,
  NotificationPreferenceItem,
} from "../../types/notification.types";

/**
 * Dựng một sự kiện với nhãn kênh đã dịch, mobile tự xuống hàng.
 *
 * @param props - Metadata, nháp và quyền; khóa in-app/Telegram độc lập với quyền sửa.
 * @param props.item - Bản ghi hoặc lựa chọn đang được xử lý.
 * @param props.row - Dòng dữ liệu hiện tại của bảng.
 * @param props.channels - Các kênh nhận thông báo được hỗ trợ hoặc được chọn.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canTelegram - Cờ quyền `canTelegram` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.hasTelegramChats - Cờ có liên kết Telegram để chọn nơi nhận thông báo.
 * @param props.telegramState - Trạng thái chọn Telegram, hỗ trợ giá trị trung gian khi các chat khác trạng thái.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.onTelegramChange - Callback cho tương tác `onTelegramChange`, do component cha cung cấp.
 * @returns Nhãn nội dung/truy cập cùng ngôn ngữ và checkbox chỉ gửi thay đổi nháp.
 */
export function NotificationPreferenceRow({
  item,
  row,
  channels,
  canUpdate,
  canTelegram,
  hasTelegramChats,
  telegramState,
  onChange,
  onTelegramChange,
}: {
  item: NotificationPreferenceItem;
  row: NotificationPreferenceInput;
  channels: NotificationChannel[];
  canUpdate: boolean;
  canTelegram: boolean;
  hasTelegramChats: boolean;
  telegramState: boolean | "indeterminate";
  onChange: (patch: Partial<NotificationPreferenceInput>) => void;
  onTelegramChange: (checked: boolean) => void;
}) {
  const t = useTranslations("system.notifications.preferences");
  const labels = useNotificationEventLabels(item.event);
  const options = [
    {
      key: "inApp",
      label: t("inApp"),
      checked: row.inApp,
      locked: item.inAppLocked,
      visible: true,
      /**
       * Ghi trạng thái in-app vào nháp.
       *
       * @param checked - Trạng thái in-app mới.
       */
      change: (checked: boolean) => onChange({ inApp: checked }),
    },
    {
      key: "push",
      label: t("push"),
      checked: row.push,
      locked: false,
      visible: channels.includes("PUSH"),
      /**
       * Ghi trạng thái push vào nháp.
       *
       * @param checked - Trạng thái push mới.
       */
      change: (checked: boolean) => onChange({ push: checked }),
    },
    {
      key: "email",
      label: t("email"),
      checked: row.email,
      locked: false,
      visible: channels.includes("EMAIL"),
      /**
       * Ghi trạng thái email vào nháp.
       *
       * @param checked - Trạng thái email mới.
       */
      change: (checked: boolean) => onChange({ email: checked }),
    },
    {
      key: "telegram",
      label: t("telegram"),
      checked: telegramState,
      locked: !hasTelegramChats,
      visible: canTelegram && channels.includes("TELEGRAM"),
      change: onTelegramChange,
    },
  ];
  return (
    <div className="space-y-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <div className="text-sm font-medium">{labels.name}</div>
        {item.event.kind === "technical" ? (
          <span className="text-foreground bg-muted rounded-md px-1.5 py-0.5 text-xs">
            {t("technicalLabel")}
          </span>
        ) : null}
      </div>
      {labels.description ? (
        <div className="text-muted-foreground text-xs leading-relaxed">{labels.description}</div>
      ) : null}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:flex sm:flex-wrap sm:gap-x-5">
        {options
          .filter((option) => option.visible)
          .map((option) => (
            <Label
              key={option.key}
              className="min-h-10 cursor-pointer gap-2 text-xs font-normal has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              <Checkbox
                checked={option.checked}
                disabled={!canUpdate || option.locked}
                onCheckedChange={(checked) => option.change(checked === true)}
                aria-label={`${labels.name}: ${option.label}`}
              />
              {option.label}
            </Label>
          ))}
      </div>
    </div>
  );
}
