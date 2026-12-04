"use client";

import { useTranslations } from "next-intl";
import { Form } from "@/shares/components/common/form";
import { ErrorState } from "@/shares/components/errors/error-state";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shares/components/ui/accordion";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { NOTIFICATION_PREFERENCES_FORM_ID } from "../../constants/profile-forms";
import { useNotificationPreferenceMatrix } from "./hooks/use-notification-preference-matrix";
import { NotificationPreferenceRow } from "./notification-preference-row";

/**
 * Ghép tùy chọn theo module; giữ nháp khi đóng/mở cụm và gửi cả ma trận một lần.
 *
 * @param props - Quyền sửa tùy chọn và quyền dùng nơi nhận Telegram.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canTelegram - Cờ quyền `canTelegram` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Form có trạng thái tải/lỗi, danh sách cụm và các kênh được cấp.
 */
export function NotificationPreferenceMatrix({
  canUpdate,
  canTelegram,
}: {
  canUpdate: boolean;
  canTelegram: boolean;
}) {
  const t = useTranslations("system.notifications.preferences");
  const state = useNotificationPreferenceMatrix(canTelegram);
  if (state.preferences.isPending) return <Skeleton className="h-40 w-full rounded-xl" />;
  if (state.preferences.isError) return <ErrorState onRetry={() => state.preferences.refetch()} />;
  return (
    <Form
      id={NOTIFICATION_PREFERENCES_FORM_ID}
      onSubmit={(event) => {
        event.preventDefault();
        if (canUpdate && !state.isSaving) state.save();
      }}
      className="space-y-3"
    >
      <div>
        <h3 className="text-sm font-semibold">{t("groupsTitle")}</h3>
        <p className="text-muted-foreground mt-1 text-xs">{t("groupsHint")}</p>
      </div>
      {state.groups.length ? (
        <Accordion
          type="multiple"
          defaultValue={[state.groups[0].module]}
          className="overflow-hidden rounded-xl border"
        >
          {state.groups.map((group) => (
            <AccordionItem key={group.module} value={group.module}>
              <AccordionTrigger className="bg-muted/25 items-center rounded-none px-4 py-3 hover:no-underline">
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <span>
                    {t.has(`modules.${group.module}` as never)
                      ? t(`modules.${group.module}` as never)
                      : group.module}
                  </span>
                  <span className="text-muted-foreground text-xs font-normal">
                    {t("eventCount", { count: group.items.length })}
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="h-auto pb-0">
                <div className="divide-y">
                  {group.items.map((item) => {
                    const row = state.draft.find((entry) => entry.eventCode === item.event.code);
                    return row ? (
                      <NotificationPreferenceRow
                        key={item.event.code}
                        item={item}
                        row={row}
                        channels={state.channels}
                        canUpdate={canUpdate && !state.isSaving}
                        canTelegram={canTelegram}
                        hasTelegramChats={state.hasTelegramChats}
                        telegramState={state.telegramState(row)}
                        onChange={(patch) => state.update(row.eventCode, patch)}
                        onTelegramChange={(checked) => state.toggleTelegram(row.eventCode, checked)}
                      />
                    ) : null;
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <p className="text-muted-foreground py-4 text-sm">{t("emptyEvents")}</p>
      )}
    </Form>
  );
}
