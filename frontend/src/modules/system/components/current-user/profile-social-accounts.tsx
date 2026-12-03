"use client";

import { Loader2 } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { LoadingState } from "@/shares/components/common/loading-state";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { ICON_PATHS } from "@/shares/lib/asset-paths";

import { SOCIAL_PROVIDERS } from "../../constants/social-providers";
import type { UserSocialAccountSummary } from "../../types/auth.types";

/** Trạng thái query và thao tác OAuth dùng chung giữa hai dạng màn hồ sơ. */
type ProfileSocialAccountsProps = {
  /** Danh sách provider do API trả về; lỗi tải không được diễn giải thành chưa cấu hình. */
  accounts: UserSocialAccountSummary[];
  /** Đang tải danh sách provider lần đầu. */
  isLoading: boolean;
  /** Lỗi lần tải gần nhất; hiện nút thử lại thay các thẻ chưa cấu hình giả. */
  error: unknown;
  /** Tải lại danh sách khi gặp lỗi mạng/máy chủ. */
  onRetry: () => void;
  /** Đang gỡ một liên kết, khóa mọi nút gỡ tới khi hoàn tất. */
  isUnlinking: boolean;
  /** Provider đang chờ URL OAuth; khóa khởi tạo OAuth khác trong lúc chờ. */
  connectingProvider: string | null;
  /** Mở xác nhận gỡ provider được chọn. */
  onRequestUnlink: (provider: string) => void;
  /** Bắt đầu liên kết qua OAuth; caller xử lý lỗi và điều hướng. */
  onLink: (provider: string) => Promise<void>;
};

/**
 * Hiển thị trạng thái OAuth thống nhất ở trang hồ sơ và dialog.
 *
 * @param props - Dữ liệu/trạng thái query cùng các thao tác đã được hook module điều phối.
 * @param props.accounts - Danh sách provider do API trả về; lỗi tải không được diễn giải thành chưa cấu hình.
 * @param props.isLoading - Đang tải danh sách provider lần đầu.
 * @param props.error - Lỗi lần tải gần nhất; hiện nút thử lại thay các thẻ chưa cấu hình giả.
 * @param props.onRetry - Tải lại danh sách khi gặp lỗi mạng/máy chủ.
 * @param props.isUnlinking - Đang gỡ một liên kết, khóa mọi nút gỡ tới khi hoàn tất.
 * @param props.connectingProvider - Provider đang chờ URL OAuth; khóa khởi tạo OAuth khác trong lúc chờ.
 * @param props.onRequestUnlink - Mở xác nhận gỡ provider được chọn.
 * @param props.onLink - Bắt đầu liên kết qua OAuth; caller xử lý lỗi và điều hướng.
 * @returns Khung chờ, lỗi có thử lại hoặc danh sách provider đã tải thành công.
 */
export function ProfileSocialAccounts({
  accounts,
  isLoading,
  error,
  onRetry,
  isUnlinking,
  connectingProvider,
  onRequestUnlink,
  onLink,
}: ProfileSocialAccountsProps) {
  const t = useTranslations("system.auth.profile");
  if (isLoading) return <LoadingState rows={2} />;
  if (error) return <QueryErrorState error={error} onRetry={onRetry} />;
  return (
    <div className="space-y-3">
      {SOCIAL_PROVIDERS.map((provider) => {
        const account = accounts.find((item) => item.provider === provider.id);
        const connected = account?.isConnected ?? false;
        const configured = account?.isConfigured ?? false;
        const enabled = account?.isEnabled ?? true;
        const connecting = connectingProvider === provider.id;
        return (
          <div
            key={provider.id}
            className="border-border/60 bg-background flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="bg-muted/40 border-border/50 flex size-10 shrink-0 items-center justify-center rounded-lg border">
                <Image
                  src={ICON_PATHS[provider.id]}
                  alt={provider.label}
                  width={20}
                  height={20}
                  className={provider.id === "github" ? "dark:invert" : undefined}
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-foreground text-sm font-semibold">{provider.label}</span>
                  {connected ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-500/30 bg-emerald-500/10 text-[10px] font-medium text-emerald-700 dark:text-emerald-400"
                    >
                      {t("connected")}
                    </Badge>
                  ) : !enabled ? (
                    <Badge
                      variant="outline"
                      className="border-amber-500/30 bg-amber-500/10 text-[10px] font-medium text-amber-700 dark:text-amber-400"
                    >
                      {t("temporarilyDisabled")}
                    </Badge>
                  ) : (
                    <Badge
                      variant={configured ? "outline" : "secondary"}
                      className="text-muted-foreground text-[10px]"
                    >
                      {configured ? t("notConnected") : t("notConfigured")}
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground truncate text-xs">
                  {connected
                    ? account?.email || account?.displayName || t("connected")
                    : !enabled
                      ? t("disabledByAdminDesc")
                      : configured
                        ? t("socialProviderHint", { provider: provider.label })
                        : t("notConfigured")}
                </p>
              </div>
            </div>
            <div className="shrink-0">
              {connected ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30 h-10 text-xs"
                  onClick={() => onRequestUnlink(provider.id)}
                  disabled={isUnlinking}
                >
                  {t("disconnect")}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 text-xs font-medium"
                  onClick={() => void onLink(provider.id)}
                  disabled={!configured || Boolean(connectingProvider) || !enabled}
                >
                  {connecting ? (
                    <Loader2
                      className="mr-1 size-3 animate-spin motion-reduce:animate-none"
                      aria-hidden
                    />
                  ) : null}
                  {connecting ? t("connecting") : t("connect")}
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
