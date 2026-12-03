import { enUS, vi } from "date-fns/locale";
import { describe, expect, it } from "vitest";

import { getDateDisplayFormat, getDateFnsLocale } from "@/shares/lib/date-fns-locale";

describe("locale ngày tháng", () => {
  it("giữ locale và định dạng ngày của hai ngôn ngữ được hỗ trợ", () => {
    expect(getDateFnsLocale("vi")).toBe(vi);
    expect(getDateFnsLocale("en")).toBe(enUS);
    expect(getDateDisplayFormat("vi")).toBe("dd/MM/yyyy");
    expect(getDateDisplayFormat("en")).toBe("MMM d, yyyy");
  });

  it.each(["fr", "", "toString", "constructor", "__proto__"])(
    "dùng tiếng Anh dự phòng cho mã không hỗ trợ %j",
    (locale) => {
      expect(getDateFnsLocale(locale)).toBe(enUS);
      expect(getDateDisplayFormat(locale)).toBe("MMM d, yyyy");
    },
  );
});
