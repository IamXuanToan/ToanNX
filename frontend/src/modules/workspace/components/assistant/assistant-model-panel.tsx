"use client";

import { useTranslations } from "next-intl";
import { FormPage } from "@/shares/components/common/form-page";
import { FormSection } from "@/shares/components/common/form-section";
import { FormActions } from "@/shares/components/common/form-actions";
import { SelectField } from "@/shares/components/common/select-field";
import { NumberInput } from "@/shares/components/common/number-input";
import { ChoiceList } from "@/shares/components/common/choice-list";
import { TimestampText } from "@/shares/components/common/timestamp-text";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Button } from "@/shares/components/ui/button";
import { Switch } from "@/shares/components/ui/switch";
import { Label } from "@/shares/components/ui/label";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { WORKSPACE_ROUTES } from "../../constants/routes";
import { useAssistantModelPanel } from "./hooks/use-assistant-model-panel";

/**
 * Trang model: đồng bộ toàn danh mục, lọc free và chỉnh chuỗi dự phòng có thứ tự.
 * @param props - Quyền sửa cấu hình đã phân giải ở View.
 * @param props.canUpdate - Cho phép sync và lưu khi đang ở chế độ sửa.
 * @returns Màn cấu hình model với trạng thái tải/lỗi/nháp rõ ràng.
 */
export function AssistantModelPanel({ canUpdate }: { canUpdate: boolean }) {
  const t = useTranslations("workspace.assistantModels");
  const common = useTranslations("common.actions");
  const state = useAssistantModelPanel();
  if (state.query.isPending) return <Skeleton className="h-72 w-full" />;
  if (state.query.isError)
    return <QueryErrorState error={state.query.error} onRetry={() => state.query.refetch()} />;
  const models = state.query.data.models;
  const locked = !canUpdate || state.save.isPending || state.sync.isPending;
  const eligible = models.filter(
    (model) =>
      model.available &&
      model.supportsTools &&
      (!state.values.freeOnly || model.accessTier === "free"),
  );
  const options = eligible.map((model) => ({
    value: model.id,
    label: model.displayName,
    description: `${model.id} · ${model.accessTier}`,
  }));
  return (
    <FormPage title={t("title")} backHref={WORKSPACE_ROUTES.adminAssistant}>
      <div className="space-y-6">
        <FormSection title={t("routing")}>
          <p className="text-muted-foreground text-sm">{t("hint")}</p>
          <div className="flex items-center gap-3">
            <Switch
              id="free-only"
              checked={state.values.freeOnly}
              onCheckedChange={(freeOnly) => state.change({ freeOnly })}
              disabled={locked}
            />
            <Label htmlFor="free-only">{t("freeOnly")}</Label>
          </div>
          <Label htmlFor="primary-model">{t("primary")}</Label>
          <SelectField
            id="primary-model"
            options={options}
            value={state.values.primaryModel}
            onValueChange={(primaryModel) =>
              state.change({
                primaryModel,
                fallbackModels: state.values.fallbackModels.filter((id) => id !== primaryModel),
              })
            }
            disabled={locked}
          />
          <Label htmlFor="model-timeout">{t("timeout")}</Label>
          <NumberInput
            id="model-timeout"
            value={state.values.timeoutSeconds}
            min={1}
            max={90}
            integer
            disabled={locked}
            onChange={(value) => state.change({ timeoutSeconds: Number(value) })}
          />
          <Label htmlFor="fallback-model">{t("fallbacks")}</Label>
          <SelectField
            id="fallback-model"
            options={options.filter(
              (model) =>
                model.value !== state.values.primaryModel &&
                !state.values.fallbackModels.includes(model.value),
            )}
            value=""
            placeholder={t("addFallback")}
            onValueChange={(id) =>
              state.change({ fallbackModels: [...state.values.fallbackModels, id] })
            }
            disabled={locked || state.values.fallbackModels.length >= 10}
          />
          <ol className="space-y-2">
            {state.values.fallbackModels.map((id, index) => (
              <li key={id} className="flex flex-wrap items-center gap-2 rounded-xl border p-3">
                <span className="min-w-0 flex-1 break-all">
                  {index + 1}. {id}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  disabled={locked || index === 0}
                  onClick={() => state.move(index, -1)}
                >
                  {t("up")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={locked || index === state.values.fallbackModels.length - 1}
                  onClick={() => state.move(index, 1)}
                >
                  {t("down")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={locked}
                  onClick={() =>
                    state.change({
                      fallbackModels: state.values.fallbackModels.filter((value) => value !== id),
                    })
                  }
                >
                  {t("remove")}
                </Button>
              </li>
            ))}
          </ol>
        </FormSection>
        <FormSection title={t("catalog", { count: models.length })}>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={locked}
              onClick={() => state.sync.mutate()}
            >
              {state.sync.isPending ? t("syncing") : t("sync")}
            </Button>
            {state.query.data.syncedAt ? (
              <TimestampText value={state.query.data.syncedAt} />
            ) : (
              <p className="text-muted-foreground text-sm">{t("notSynced")}</p>
            )}
          </div>
          <ChoiceList
            items={models.map((model) => ({
              value: model.id,
              label: `${model.displayName} · ${model.accessTier}`,
              description: `${model.id} · ${model.available ? t("available") : t("unavailable")} · ${model.supportsTools ? t("tools") : t("noTools")}${model.unavailableReason ? ` · ${model.unavailableReason}` : ""}`,
            }))}
            value={[]}
            control="none"
            searchable
          />
        </FormSection>
        <FormActions>
          <Button
            type="button"
            disabled={locked || !state.values.primaryModel}
            onClick={() => state.save.mutate(state.values)}
          >
            {common("save")}
          </Button>
        </FormActions>
      </div>
    </FormPage>
  );
}
