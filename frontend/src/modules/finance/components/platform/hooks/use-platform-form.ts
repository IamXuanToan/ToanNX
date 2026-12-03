"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useRouter } from "@/i18n/navigation";
import { useCurrencyOptions } from "@/modules/system/hooks/use-currency-options";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { isApiError } from "@/shares/lib/api/api-error";
import { keysToCamel } from "@/shares/lib/api/case-conversion";
import { useActionLock } from "@/shares/hooks/use-action-lock";

import { useClassificationRules } from "../../../hooks/use-classification-rules";
import { useFinanceRoutes } from "../../../hooks/use-finance-routes";
import { useSavePlatform } from "../../../hooks/use-save-platform";
import { useCreatePlatformDraftRules } from "../../../hooks/use-create-platform-draft-rules";
import {
  PLATFORM_FORM_FIELDS,
  platformSchema,
  type PlatformFormValues,
} from "../../../schemas/platform.schema";
import type { DraftClassificationRule } from "../../../types/classification-rule.types";
import type { Platform } from "../../../types/platform.types";

/**
 * State form nền tảng (tạo = sửa) kèm state Dialog phím tắt `+` quản lý quy tắc phân loại (`Alt+R`).
 *
 * @param platform - Nền tảng đang sửa.
 * @param canReadRules - Có quyền xem danh sách quy tắc phân loại hay không.
 * @param options - Callback sau lưu/pending và nguồn tạo tùy chọn khi thêm nền tảng.
 * @param options.onSaved - Callback: đồng bộ dữ liệu và đóng trạng thái chỉnh sửa sau khi lưu thành công.
 * @param options.ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
 * @param options.onPendingChange - Callback cho tương tác `onPendingChange`, do component cha cung cấp.
 * @returns Form, submit, lựa chọn tiền tệ & state dialog quy tắc phân loại.
 */
export function usePlatformForm(
  platform?: Platform,
  canReadRules = true,
  options: {
    onSaved?: (platform: Platform) => void;
    ownerId?: string;
    onPendingChange?: (pending: boolean) => void;
  } = {},
) {
  const t = useTranslations("finance.validation");
  const tPlatform = useTranslations("finance.platforms");
  const router = useRouter();
  const routes = useFinanceRoutes();
  const createDraftRules = useCreatePlatformDraftRules();
  const [createdPlatform, setCreatedPlatform] = useState<Platform | null>(null);
  const save = useSavePlatform(platform?.id ?? createdPlatform?.id);
  const errorMessage = useApiErrorMessage();
  const runAction = useActionLock();
  const currencies = useCurrencyOptions();
  const schema = useMemo(() => platformSchema(t), [t]);
  const base = currencies.data?.find((currency) => currency.isBase);

  const [rulesDialogOpen, setRulesDialogOpen] = useState(false);
  const [draftRules, setDraftRules] = useState<DraftClassificationRule[]>([]);

  const existingRulesQuery = useClassificationRules(
    { platform: platform?.id, pageSize: 1 },
    { enabled: Boolean(platform?.id) && canReadRules },
  );

  const form = useForm<PlatformFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      code: "",
      defaultCurrencyId: base?.id ?? "",
      color: "",
      isActive: true,
      note: "",
    },
    values: platform
      ? {
          name: platform.name,
          code: platform.code,
          defaultCurrencyId: platform.defaultCurrencyId,
          color: platform.color ?? "",
          isActive: platform.isActive,
          note: platform.note,
        }
      : undefined,
  });

  const platformName = useWatch({ control: form.control, name: "name" });

  useEffect(() => {
    if (!platform && base?.id && !form.getValues("defaultCurrencyId")) {
      form.setValue("defaultCurrencyId", base.id, { shouldDirty: false });
    }
  }, [platform, base?.id, form]);

  useEffect(() => {
    if (!canReadRules) return;
    /**
     * Mở popup khi đúng Alt+R, không ghi dữ liệu hoặc gửi form nền tảng.
     *
     * @param event - Phím toàn cục.
     */
    function handleShortcut(event: KeyboardEvent) {
      if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "r") {
        event.preventDefault();
        setRulesDialogOpen(true);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [canReadRules]);

  const onSubmit = form.handleSubmit(async (values) => {
    let saved: Platform;
    try {
      saved = await save.mutateAsync({
        ...values,
        ...(!platform && !createdPlatform && options.ownerId ? { ownerId: options.ownerId } : {}),
      });
      if (!platform) setCreatedPlatform(saved);
    } catch (error) {
      const fields = isApiError(error)
        ? keysToCamel<Record<string, string>>(error.fieldErrors())
        : {};
      const matched = PLATFORM_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) form.setError(name, { message: fields[name] });
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
      return;
    }
    if (!platform && draftRules.length > 0) {
      try {
        await createDraftRules.mutateAsync({
          platformId: saved.id,
          drafts: draftRules,
          /**
           * Bỏ đúng quy tắc đã được API lưu, giữ các nháp còn lại để thử tiếp.
           *
           * @param id - ID nháp local.
           */
          onCreated: (id) =>
            setDraftRules((pending) => pending.filter((draft) => draft.localId !== id)),
        });
      } catch {
        form.setError("root", { message: tPlatform("draftRulesRetry") });
        return;
      }
    }
    if (options.onSaved) options.onSaved(saved);
    else if (!platform) router.push(routes.platformDetail(saved.id));
  });

  const currencyOptions = (currencies.data ?? [])
    .filter((currency) => currency.isActive || currency.id === platform?.defaultCurrencyId)
    .map((currency) => ({ value: currency.id, label: `${currency.code} · ${currency.name}` }));

  const onPendingChange = options.onPendingChange;
  useEffect(() => {
    onPendingChange?.(form.formState.isSubmitting);
  }, [form.formState.isSubmitting, onPendingChange]);

  return {
    form,
    /**
     * Chặn gửi lan sang form cha khi được ghép trong dialog.
     *
     * @param event - Sự kiện submit tùy chọn của form.
     * @returns Promise validate/lưu nền tảng và các quy tắc nháp.
     */
    onSubmit: (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      event?.stopPropagation();
      return runAction(() => onSubmit(event));
    },
    isSubmitting: save.isPending || createDraftRules.isPending,
    currencyOptions,
    platformName: platformName ?? platform?.name ?? "",
    rulesDialogOpen,
    setRulesDialogOpen,
    draftRules,
    setDraftRules,
    rulesCount: platform ? (existingRulesQuery.data?.pagination.total ?? 0) : draftRules.length,
  };
}
