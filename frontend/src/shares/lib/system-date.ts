import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";
import { getSyncedNow } from "@/shares/lib/server-time";

const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: DEFAULT_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/**
 * Dựng Date chứa tọa độ lịch hệ thống cho date-fns/DatePicker.
 * Date này chỉ dùng cho ô nhập, không dùng toISOString để gửi timestamp API.
 *
 * @param instant - Mốc tuyệt đối từ API/server; mặc định giờ server đã đồng bộ.
 * @returns Date có field lịch theo DEFAULT_TIMEZONE, độc lập múi giờ thiết bị.
 * @throws {RangeError} Khi instant không phải ngày hợp lệ.
 */
export function getSystemCalendarDate(instant: Date = getSyncedNow()): Date {
  const parts = new Map(formatter.formatToParts(instant).map((part) => [part.type, part.value]));
  return new Date(
    Number(parts.get("year")),
    Number(parts.get("month")) - 1,
    Number(parts.get("day")),
    Number(parts.get("hour")),
    Number(parts.get("minute")),
    Number(parts.get("second")),
  );
}

/**
 * Chuyển ngày giờ nhập theo múi giờ hệ thống thành mốc tuyệt đối.
 *
 * @param value - Chuỗi yyyy-MM-ddTHH:mm hoặc kèm giây, không kèm timezone thiết bị.
 * @returns Date tuyệt đối; undefined khi chuỗi không hợp lệ.
 */
export function parseSystemDateTime(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(value)) return undefined;
  const candidate = new Date(`${value}Z`);
  if (!Number.isFinite(candidate.getTime())) return undefined;
  const zone = new Intl.DateTimeFormat("en-GB", {
    timeZone: DEFAULT_TIMEZONE,
    timeZoneName: "longOffset",
  })
    .formatToParts(candidate)
    .find((part) => part.type === "timeZoneName")?.value;
  const offset = zone === "GMT" ? "+00:00" : zone?.replace("GMT", "");
  if (!offset) return undefined;
  const result = new Date(`${value}${offset}`);
  if (!Number.isFinite(result.getTime())) return undefined;
  const parts = new Map(formatter.formatToParts(result).map((part) => [part.type, part.value]));
  const normalized = `${parts.get("year")}-${parts.get("month")}-${parts.get("day")}T${parts.get("hour")}:${parts.get("minute")}:${parts.get("second")}`;
  // Loại ngày tự tràn (31/02), giờ 24 và các giá trị không tồn tại trong lịch hệ thống.
  return normalized.slice(0, Math.min(19, value.length)) === value.slice(0, 19)
    ? result
    : undefined;
}
