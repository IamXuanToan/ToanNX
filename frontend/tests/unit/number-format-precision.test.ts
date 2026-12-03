import { expect, it } from "vitest";
import {
  formatCompactDisplayNumber,
  formatDisplayMoney,
  formatDisplayNumber,
  formatVndText,
} from "@/shares/lib/number-format";

it.each([
  ["9007199254740993.00", "9.007.199.254.740.993"],
  ["123456789012.123456", "123.456.789.012,123456"],
  ["1.00000000000000005", "1,00000000000000005"],
  ["-9007199254740993.50", "-9.007.199.254.740.993,5"],
])("hiển thị Decimal %s không qua số thực", (value, expected) => {
  expect(formatDisplayNumber(value, { maximumFractionDigits: 17 })).toBe(expected);
});

it("tiền USD giữ chữ số lớn và số lẻ, VND theo quy tắc không phần lẻ", () => {
  expect(formatDisplayMoney("9007199254740993.25", { locale: "en-US", currency: "USD" })).toBe(
    "$9,007,199,254,740,993.25",
  );
  expect(formatDisplayMoney("9007199254740993.00")).toBe("9.007.199.254.740.993\u00a0₫");
  expect(formatVndText("9007199254740993.00")).toBe("9.007.199.254.740.993 ₫");
});

it("BigInt giữ nguyên mọi chữ số", () => {
  expect(formatDisplayNumber(BigInt("9007199254740993"))).toBe("9.007.199.254.740.993");
});

it.each([
  [undefined, ""],
  [null, "0"],
  ["", "0"],
  ["  ", "0"],
  ["abc", "abc"],
  [Infinity, "Infinity"],
  [NaN, "NaN"],
])("giữ fallback cũ với đầu vào %s", (value, expected) => {
  expect(formatDisplayNumber(value)).toBe(expected);
});

it("giữ locale, khoảng trắng, cách làm tròn và số đầu vào cũ", () => {
  expect(formatDisplayNumber(" 1234.50 ", { locale: "en-US", minimumFractionDigits: 2 })).toBe(
    "1,234.50",
  );
  expect(formatDisplayMoney(12.34, { locale: "en-US", currency: "USD" })).toBe("$12.34");
  expect(formatDisplayNumber("-1.005", { maximumFractionDigits: 2 })).toBe("-1,01");
  expect(formatCompactDisplayNumber("1000000", "en-US")).toBe("1M");
});
