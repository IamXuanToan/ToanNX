// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { unregisterPushDevice } from "@/modules/system/lib/unregister-push-device";
import { pushDeviceService } from "@/modules/system/services/push-device.service";
import { deletePushToken, getPushToken, isPushSupported } from "@/shares/lib/firebase-messaging";

vi.mock("@/shares/lib/firebase-messaging", () => ({
  isPushSupported: vi.fn(),
  getPushToken: vi.fn(),
  deletePushToken: vi.fn(),
}));
vi.mock("@/modules/system/services/push-device.service", () => ({
  pushDeviceService: { unregister: vi.fn() },
}));

beforeEach(() => {
  vi.mocked(isPushSupported).mockReturnValue(true);
  vi.mocked(getPushToken).mockResolvedValue("fake-device-token");
  vi.mocked(deletePushToken).mockResolvedValue();
  vi.mocked(pushDeviceService.unregister).mockResolvedValue();
  vi.stubGlobal("Notification", { permission: "granted" });
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

describe("Gỡ push trước đăng xuất", () => {
  it("API gỡ thiết bị lỗi vẫn phải xóa token Firebase local", async () => {
    vi.mocked(pushDeviceService.unregister).mockRejectedValue(new Error("offline"));
    await expect(unregisterPushDevice()).resolves.toBeUndefined();
    expect(deletePushToken).toHaveBeenCalledOnce();
  });
  it("không lấy được token vẫn cố xóa đăng ký Firebase có sẵn", async () => {
    vi.mocked(getPushToken).mockRejectedValue(new Error("token read failed"));
    await expect(unregisterPushDevice()).resolves.toBeUndefined();
    expect(deletePushToken).toHaveBeenCalledOnce();
    expect(pushDeviceService.unregister).not.toHaveBeenCalled();
  });
  it("đã mất quyền Notification vẫn phải dọn đăng ký cũ", async () => {
    vi.stubGlobal("Notification", { permission: "denied" });
    await expect(unregisterPushDevice()).resolves.toBeUndefined();
    expect(deletePushToken).toHaveBeenCalledOnce();
    expect(getPushToken).not.toHaveBeenCalled();
  });
  it("thành công gỡ đúng token rồi xóa Firebase, không truyền token sang lỗi", async () => {
    await unregisterPushDevice();
    expect(pushDeviceService.unregister).toHaveBeenCalledExactlyOnceWith("fake-device-token");
    expect(deletePushToken).toHaveBeenCalledOnce();
  });
  it("cả hai bước lỗi vẫn không ngăn đăng xuất", async () => {
    vi.mocked(pushDeviceService.unregister).mockRejectedValue(new Error("offline"));
    vi.mocked(deletePushToken).mockRejectedValue(new Error("firebase unavailable"));
    await expect(unregisterPushDevice()).resolves.toBeUndefined();
    expect(deletePushToken).toHaveBeenCalledOnce();
  });
  it("không hỗ trợ lấy token vẫn cố dọn local, bỏ qua API", async () => {
    vi.mocked(isPushSupported).mockReturnValue(false);
    await unregisterPushDevice();
    expect(getPushToken).not.toHaveBeenCalled();
    expect(deletePushToken).toHaveBeenCalledOnce();
    expect(pushDeviceService.unregister).not.toHaveBeenCalled();
  });
});
