import { beforeEach } from "vitest";
import { initializeServerTime } from "@/shares/lib/server-time";

// Giả lập mốc server cho unit test không render AppProviders; case lệch giờ tự cấp mốc riêng.
beforeEach(() => initializeServerTime(Date.now()));
