import type { PROFILE_TABS } from "../constants/profile-tabs";

/** Tab của Hồ sơ cá nhân (`?tab=` trên URL), đồng bộ danh sách kiểm tra query. */
export type ProfileTab = (typeof PROFILE_TABS)[number];
