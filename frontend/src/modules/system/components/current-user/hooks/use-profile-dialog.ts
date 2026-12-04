"use client";

import type { ProfileTab } from "../../../types/profile-tab.types";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { getUserDisplayName, getUserInitials } from "@/shares/components/common/user-avatar";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useTabState } from "@/shares/hooks/use-tab-state";
import { isCancelledError } from "@/shares/lib/api/api-error";
import { toSafeHttpUrl } from "@/shares/lib/safe-url";

import {
  OAUTH_MODE,
  OAUTH_STORAGE_KEYS,
  PROFILE_DIALOG_QUERY,
} from "../../../constants/auth-storage";
import { PROFILE_TABS, PROFILE_VERIFICATION_RESEND_SECONDS } from "../../../constants/profile-tabs";
import { useRequestVerificationEmail } from "../../../hooks/use-request-verification-email";
import { useSocialAccounts } from "../../../hooks/use-social-accounts";
import { useSocialAuthUrl } from "../../../hooks/use-social-auth-url";
import { useUnlinkSocialAccount } from "../../../hooks/use-unlink-social-account";
import { useUpdateProfile } from "../../../hooks/use-update-profile";
import {
  createProfileInfoSchema,
  createProfilePasswordSchema,
  type ProfileInfoFormValues,
  type ProfilePasswordFormValues,
} from "../../../schemas/profile.schema";
import type { AuthRole, AuthUser } from "../../../types/auth.types";

/**
 * Hook điều khiển toàn bộ logic cho dialog hồ sơ cá nhân:
 * - Form thông tin chung (Họ tên, username, email)
 * - Form đổi mật khẩu riêng biệt
 * - Chọn ảnh đại diện từ Thư viện hoặc gỡ ảnh
 * - Hiển thị vai trò và hoạt động đăng nhập
 *
 * @param params - Danh tính, vai trò, trạng thái mở, dạng URL và quyền xem thông báo (mặc định có).
 * @param params.user - Thông tin người dùng cần hiển thị hoặc thao tác.
 * @param params.roles - Các vai trò được chọn để xử lý hàng loạt. Mặc định `[]`.
 * @param params.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param params.urlMode - Chế độ đồng bộ hoặc biểu diễn URL khi mở dạng trang hay dialog. Mặc định `"dialog"`.
 * @param params.canNotifications - Cờ quyền `canNotifications` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `true`.
 * @returns Toàn bộ state và handler cho dialog.
 */
export function useProfileDialog({
  user,
  roles = [],
  open,
  urlMode = "dialog",
  canNotifications = true,
}: {
  user: AuthUser | undefined;
  roles?: AuthRole[];
  open: boolean;
  urlMode?: "dialog" | "page";
  canNotifications?: boolean;
}) {
  const t = useTranslations("system.auth.profile");
  const searchParams = useSearchParams();
  const isProfileOpenInUrl =
    urlMode === "page" ||
    searchParams?.get(PROFILE_DIALOG_QUERY.openParam) === PROFILE_DIALOG_QUERY.openValue;
  const rawTabParam = isProfileOpenInUrl
    ? urlMode === "page"
      ? (searchParams?.get("tab") ?? searchParams?.get(PROFILE_DIALOG_QUERY.tabParam))
      : searchParams?.get(PROFILE_DIALOG_QUERY.tabParam)
    : null;
  const tabParam = rawTabParam === "password" ? "security" : rawTabParam;
  const validTabs: readonly ProfileTab[] = canNotifications
    ? PROFILE_TABS
    : PROFILE_TABS.filter((tab) => tab !== "notifications");
  const validTab =
    tabParam && validTabs.includes(tabParam as ProfileTab) ? (tabParam as ProfileTab) : "info";
  const [activeTab, setTab] = useTabState<ProfileTab>({
    validTabs,
    defaultTab: validTab,
    paramName: urlMode === "page" ? "tab" : PROFILE_DIALOG_QUERY.tabParam,
  });

  /**
   * Chọn tab và giữ query riêng của dialog, không ghi đè tab trang bên dưới.
   *
   * @param tab - Tab hồ sơ cần hiển thị.
   */
  const setActiveTab = (tab: ProfileTab) => {
    setTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (urlMode === "dialog") {
        url.searchParams.set(PROFILE_DIALOG_QUERY.openParam, PROFILE_DIALOG_QUERY.openValue);
      }
      if (urlMode === "page") url.searchParams.delete(PROFILE_DIALOG_QUERY.tabParam);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  };
  const [libraryOpen, setLibraryOpen] = useState(false);

  const updateProfile = useUpdateProfile();
  const unlinkSocialAccount = useUnlinkSocialAccount();
  const requestVerificationEmail = useRequestVerificationEmail();
  const socialAuthUrl = useSocialAuthUrl();
  const errorMessage = useApiErrorMessage();

  const [verificationCooldown, setVerificationCooldown] = useState(0);

  const [unlinkProvider, setUnlinkProvider] = useState<string | null>(null);
  const [connectingProvider, setConnectingProvider] = useState<string | null>(null);

  const {
    data: socialAccounts = [],
    isLoading: isLoadingSocials,
    error: socialAccountsError,
    refetch: refetchSocialAccounts,
  } = useSocialAccounts(open);

  /**
   * Mở bước xác nhận trước khi gỡ liên kết.
   *
   * @param provider - Nhà cung cấp cần gỡ.
   */
  const handleRequestUnlink = (provider: string) => {
    setUnlinkProvider(provider);
  };

  /** Đóng xác nhận gỡ liên kết khi chưa gửi request. */
  const handleCancelUnlink = () => {
    setUnlinkProvider(null);
  };

  /** Gỡ liên kết đã xác nhận; hook module chịu trách nhiệm toast và làm mới cache. */
  const handleConfirmUnlink = async () => {
    if (!unlinkProvider || unlinkSocialAccount.isPending) return;
    try {
      await unlinkSocialAccount.mutateAsync(unlinkProvider);
    } catch {
      // Mutation chung đã báo lỗi; callback của UI phải nhận rejection để không rò promise.
    } finally {
      setUnlinkProvider(null);
    }
  };

  /**
   * Tạo nonce cho lần liên kết và chỉ điều hướng tới URL HTTP(S) hợp lệ.
   *
   * @param provider - Mã nhà cung cấp được chọn trên hồ sơ.
   */
  const handleLink = async (provider: string) => {
    if (connectingProvider) return;
    setConnectingProvider(provider);
    let state: string;
    let redirectUri: string;
    try {
      state = crypto.randomUUID();
      sessionStorage.setItem(OAUTH_STORAGE_KEYS.state, state);
      sessionStorage.setItem(OAUTH_STORAGE_KEYS.mode, OAUTH_MODE.link);
      redirectUri = `${window.location.origin}/auth/callback/${provider}`;
    } catch (error) {
      // Lỗi storage/crypto xảy ra trước mutation nên cần thông báo ở lớp giao diện.
      toast.error(errorMessage(error));
      setConnectingProvider(null);
      return;
    }
    try {
      const res = await socialAuthUrl.mutateAsync({ provider, state, redirectUri });
      const safeAuthUrl = toSafeHttpUrl(res.authorizationUrl, { allowRelative: false });
      if (!safeAuthUrl) {
        setConnectingProvider(null);
        return;
      }
      window.location.href = safeAuthUrl;
    } catch {
      // Lỗi API được mutation chung dịch và thông báo đúng một lần.
      setConnectingProvider(null);
    }
  };

  useEffect(() => {
    if (verificationCooldown <= 0) return;
    const timer = setInterval(() => {
      setVerificationCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [verificationCooldown]);

  /** Gửi xác minh; chỉ bắt đầu thời gian chờ sau khi backend tiếp nhận thành công. */
  const handleSendVerificationEmail = async () => {
    if (requestVerificationEmail.isPending || verificationCooldown > 0) return;
    try {
      await requestVerificationEmail.mutateAsync();
      setVerificationCooldown(PROFILE_VERIFICATION_RESEND_SECONDS);
    } catch {
      // Giữ cooldown bằng 0 khi gửi lỗi để người dùng có thể thử lại.
    }
  };

  const infoSchema = useMemo(
    () =>
      createProfileInfoSchema((key) => {
        return t(key);
      }),
    [t],
  );

  const passwordSchema = useMemo(
    () =>
      createProfilePasswordSchema((key) => {
        return t(key);
      }),
    [t],
  );

  const infoForm = useForm<ProfileInfoFormValues>({
    resolver: zodResolver(infoSchema),
    defaultValues: {
      email: user?.email ?? "",
      username: user?.username ?? "",
      fullName: user?.fullName ?? "",
    },
    mode: "onTouched",
  });

  const passwordForm = useForm<ProfilePasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
    mode: "onTouched",
  });

  // Đồng bộ form khi mở dialog hoặc user thay đổi
  useEffect(() => {
    if (open && user) {
      infoForm.reset({
        email: user.email ?? "",
        username: user.username ?? "",
        fullName: user.fullName ?? "",
      });
      passwordForm.reset({
        password: "",
        confirmPassword: "",
      });
    }
  }, [open, user, infoForm, passwordForm]);

  const displayName = useMemo(() => getUserDisplayName(user), [user]);
  const initials = useMemo(() => getUserInitials(user), [user]);

  /** Gửi thông tin đã kiểm tra; lỗi hủy thuộc phiên cũ không gắn vào form mới. */
  const onSaveInfo = infoForm.handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync({
        email: values.email.trim(),
        username: values.username.trim(),
        fullName: values.fullName.trim(),
      });
    } catch (error) {
      if (isCancelledError(error)) return;
      infoForm.setError("root", { message: errorMessage(error) });
    }
  });

  /** Đổi mật khẩu và xóa nháp mật khẩu sau khi lưu thành công. */
  const onSavePassword = passwordForm.handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync({
        password: values.password,
      });
      passwordForm.reset({ password: "", confirmPassword: "" });
    } catch (error) {
      if (isCancelledError(error)) return;
      passwordForm.setError("root", { message: errorMessage(error) });
    }
  });

  /**
   * Lưu ảnh đại diện bằng ID thư viện, không gửi URL storage làm nguồn tin cậy.
   *
   * @param file - Tệp được chọn; mutation chỉ dùng ID của tệp.
   */
  const handleSelectAvatar = async (file: { id: string; url: string }) => {
    try {
      await updateProfile.mutateAsync({ avatarId: file.id });
    } catch (error) {
      if (isCancelledError(error)) return;
      infoForm.setError("root", { message: errorMessage(error) });
    }
  };

  /** Gỡ ảnh đại diện và giữ form nếu API từ chối. */
  const handleRemoveAvatar = async () => {
    try {
      await updateProfile.mutateAsync({ avatarId: null });
    } catch (error) {
      if (isCancelledError(error)) return;
      infoForm.setError("root", { message: errorMessage(error) });
    }
  };

  const isSaving = updateProfile.isPending;

  return {
    t,
    user,
    roles,
    displayName,
    initials,
    activeTab,
    setActiveTab,
    libraryOpen,
    setLibraryOpen,
    infoForm,
    passwordForm,
    onSaveInfo,
    onSavePassword,
    handleSelectAvatar,
    handleRemoveAvatar,
    isSaving,
    verificationCooldown,
    isSendingVerification: requestVerificationEmail.isPending,
    handleSendVerificationEmail,
    socialAccounts,
    isLoadingSocials,
    socialAccountsError,
    refetchSocialAccounts,
    unlinkProvider,
    isUnlinking: unlinkSocialAccount.isPending,
    connectingProvider,
    handleRequestUnlink,
    handleConfirmUnlink,
    handleCancelUnlink,
    handleLink,
  };
}
