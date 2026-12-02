import { LunarCalendarView } from "@/modules/home/views/utilities/lunar-calendar-view";
import { createPageMetadata } from "@/shares/lib/seo";

export const generateMetadata = createPageMetadata({
  title: "common.nav.lunarCalendar",
  index: false,
});

/**
 * Trang tiện ích Lịch Âm Dương Việt Nam (noindex).
 *
 * @returns LunarCalendarView.
 */
export default function PublicLunarCalendarPage() {
  return <LunarCalendarView />;
}
