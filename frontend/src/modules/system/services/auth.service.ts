import { apiClient } from "@/shares/lib/api/api-client";
import { DEFAULT_LOCALE_CODE, ENGLISH_LOCALE_CODE } from "@/shares/constants/locale";

import { SYSTEM_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  AcceptInvitationPayload,
  CurrentUser,
  InvitationValidateResponse,
  LoginCredentials,
  PasswordResetConfirmPayload,
  PasswordResetRequestPayload,
  PasswordResetResponse,
  PasswordResetTokenValidResponse,
  PasswordResetValidatePayload,
  SocialAuthUrlResponse,
  UserSocialAccountSummary,
  VerifyEmailPayload,
} from "../types/auth.types";

const _INTERNAL_REDIRECT_ORIGIN = "https://app.invalid";
const _LOCALE_PREFIX_PATTERN = `${DEFAULT_LOCALE_CODE}|${ENGLISH_LOCALE_CODE}`;
const _DUPLICATE_LOCALE_PREFIX = new RegExp(
  `^/(${_LOCALE_PREFIX_PATTERN})/(?:${_LOCALE_PREFIX_PATTERN})(/.*|$)`,
);

/**
 * Kiểm tra `next` an toàn để chuyển hướng sau đăng nhập (chống open redirect).
 * Tự động loại bỏ các đoạn locale bị lặp ở đầu đường dẫn (ví dụ: `/vi/vi/quan-tri` -> `/vi/quan-tri`).
 *
 * @param next - Giá trị query `next`.
 * @returns Đường dẫn nội bộ hợp lệ đã chuẩn hóa hoặc null.
 */
export function sanitizeNextPath(next: string | null | undefined): string | null {
  if (!next || typeof next !== "string") return null;
  if (next !== next.trim() || /[\u0000-\u001f\u007f\\]/.test(next)) return null;
  if (!next.startsWith("/") || next.startsWith("//")) return null;
  try {
    const parsed = new URL(next, _INTERNAL_REDIRECT_ORIGIN);
    if (parsed.origin !== _INTERNAL_REDIRECT_ORIGIN) return null;
  } catch {
    return null;
  }
  let cleaned = next;
  while (_DUPLICATE_LOCALE_PREFIX.test(cleaned)) {
    cleaned = cleaned.replace(_DUPLICATE_LOCALE_PREFIX, "/$1$2");
  }
  return cleaned;
}

/** Service xác thực (BE `app/system/services/auth_service.py`): đăng nhập, phiên và tài khoản xã hội. */
export const authService = {
  /**
   * Đăng nhập bằng email hoặc tên người dùng; backend đặt cookie phiên.
   *
   * @param credentials - Identifier và mật khẩu; chỉ trim identifier, giữ nguyên mật khẩu.
   * @returns Người dùng hiện tại.
   */
  async login(credentials: LoginCredentials): Promise<CurrentUser> {
    const body = { identifier: credentials.identifier.trim(), password: credentials.password };
    return (await apiClient.post<CurrentUser>(SYSTEM_API_ENDPOINTS.login, body)).data;
  },

  /** Đăng xuất phiên hiện tại. */
  async logout(): Promise<void> {
    await apiClient.post(SYSTEM_API_ENDPOINTS.logout);
  },

  /** Đăng xuất mọi thiết bị. */
  async logoutAll(): Promise<void> {
    await apiClient.post(SYSTEM_API_ENDPOINTS.logoutAll);
  },

  /**
   * Yêu cầu gửi email đặt lại mật khẩu (chống user enumeration).
   *
   * @param payload - Email và ngôn ngữ mong muốn.
   * @returns Thông báo hướng dẫn.
   */
  async requestPasswordReset(payload: PasswordResetRequestPayload): Promise<PasswordResetResponse> {
    return (
      await apiClient.post<PasswordResetResponse>(
        SYSTEM_API_ENDPOINTS.passwordResetRequest,
        payload,
      )
    ).data;
  },

  /**
   * Kiểm tra tính hợp lệ của token đặt lại mật khẩu.
   *
   * @param payload - Uid và token.
   * @returns Trạng thái hợp lệ.
   */
  async validatePasswordResetToken(
    payload: PasswordResetValidatePayload,
  ): Promise<PasswordResetTokenValidResponse> {
    return (
      await apiClient.post<PasswordResetTokenValidResponse>(
        SYSTEM_API_ENDPOINTS.passwordResetValidate,
        payload,
      )
    ).data;
  },

  /**
   * Xác nhận đặt lại mật khẩu mới.
   *
   * @param payload - Uid, token và mật khẩu mới.
   * @returns Thông báo thành công.
   */
  async confirmPasswordReset(payload: PasswordResetConfirmPayload): Promise<PasswordResetResponse> {
    return (
      await apiClient.post<PasswordResetResponse>(
        SYSTEM_API_ENDPOINTS.passwordResetConfirm,
        payload,
      )
    ).data;
  },

  /**
   * Gửi email xác minh cho người dùng hiện tại.
   *
   * @returns Thông báo hướng dẫn sau khi API gửi thư thành công.
   */
  async sendVerificationEmail(): Promise<PasswordResetResponse> {
    return (await apiClient.post<PasswordResetResponse>(SYSTEM_API_ENDPOINTS.sendVerificationEmail))
      .data;
  },

  /**
   * Xác minh địa chỉ email qua token từ URL đã được trình duyệt giải mã.
   *
   * @param payload - Token xác minh được gửi nguyên trạng trong JSON.
   * @returns Thông báo kết quả xác minh của backend.
   */
  async verifyEmail(payload: VerifyEmailPayload): Promise<PasswordResetResponse> {
    return (await apiClient.post<PasswordResetResponse>(SYSTEM_API_ENDPOINTS.verifyEmail, payload))
      .data;
  },

  /**
   * Kiểm token lời mời trước khi cho nhập thông tin kích hoạt.
   *
   * @param token - Token lấy từ query URL, không tự giải mã thêm.
   * @param signal - Tín hiệu hủy chờ kết quả của React Query.
   * @returns Thông tin lời mời còn hợp lệ do backend trả về.
   */
  async validateInvitationToken(
    token: string,
    signal?: AbortSignal,
  ): Promise<InvitationValidateResponse> {
    return (
      await apiClient.get<InvitationValidateResponse>(SYSTEM_API_ENDPOINTS.invitation, {
        query: { token },
        signal,
      })
    ).data;
  },

  /**
   * Hoàn tất lời mời và nhận phiên đăng nhập mới.
   *
   * @param payload - Token, tên, username và mật khẩu theo contract kích hoạt.
   * @returns Người dùng vừa kích hoạt; backend đặt cookie của phiên.
   */
  async acceptInvitation(payload: AcceptInvitationPayload): Promise<CurrentUser> {
    return (await apiClient.post<CurrentUser>(SYSTEM_API_ENDPOINTS.acceptInvitation, payload)).data;
  },

  /**
   * Lấy URL OAuth đã được backend dựng theo cấu hình provider.
   *
   * @param provider - Mã provider được hệ thống hỗ trợ.
   * @param state - Nonce do client tạo và giữ để đối chiếu callback.
   * @param redirectUri - Callback của frontend; backend kiểm origin trước khi dùng.
   * @returns URL xác thực để caller kiểm tra rồi điều hướng trình duyệt.
   */
  async getSocialAuthUrl(
    provider: string,
    state: string,
    redirectUri: string,
  ): Promise<SocialAuthUrlResponse> {
    return (
      await apiClient.get<SocialAuthUrlResponse>(SYSTEM_API_ENDPOINTS.socialAuthUrl(provider), {
        query: { state, redirectUri },
      })
    ).data;
  },

  /**
   * Đổi code OAuth qua backend để đăng nhập.
   *
   * @param provider - Mã provider đã hoàn tất callback.
   * @param code - Mã dùng một lần nhận từ provider.
   * @param redirectUri - Callback giống lúc bắt đầu OAuth.
   * @returns Người dùng hiện tại sau khi backend đặt cookie phiên.
   */
  async socialLogin(provider: string, code: string, redirectUri: string): Promise<CurrentUser> {
    return (
      await apiClient.post<CurrentUser>(SYSTEM_API_ENDPOINTS.socialLogin(provider), {
        code,
        redirectUri,
      })
    ).data;
  },

  /**
   * Đọc trạng thái liên kết tài khoản xã hội của người dùng hiện tại.
   *
   * @param signal - Tín hiệu hủy chờ kết quả của React Query.
   * @returns Danh sách tài khoản/provider đã liên kết.
   */
  async listSocialAccounts(signal?: AbortSignal): Promise<UserSocialAccountSummary[]> {
    return (
      await apiClient.get<UserSocialAccountSummary[]>(SYSTEM_API_ENDPOINTS.socialAccounts, {
        signal,
      })
    ).data;
  },

  /**
   * Liên kết danh tính OAuth vào tài khoản đang đăng nhập.
   *
   * @param provider - Provider của danh tính cần liên kết.
   * @param code - Code dùng một lần đã đối chiếu state ở callback.
   * @param redirectUri - Callback giống lúc bắt đầu OAuth.
   * @returns Thông tin liên kết vừa được backend lưu.
   */
  async linkSocialAccount(
    provider: string,
    code: string,
    redirectUri: string,
  ): Promise<UserSocialAccountSummary> {
    return (
      await apiClient.post<UserSocialAccountSummary>(SYSTEM_API_ENDPOINTS.socialLink(provider), {
        code,
        redirectUri,
      })
    ).data;
  },

  /**
   * Hủy liên kết một provider của người dùng hiện tại.
   *
   * @param provider - Provider cần hủy; backend giữ các chốt bảo vệ cách đăng nhập cuối cùng.
   */
  async unlinkSocialAccount(provider: string): Promise<void> {
    await apiClient.delete(SYSTEM_API_ENDPOINTS.socialUnlink(provider));
  },
};
