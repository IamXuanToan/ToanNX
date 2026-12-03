import { APP_NUMBER_LOCALE, formatVndText } from "@/shares/lib/number-format";

/**
 * Tách nhãn mô tả và số tiền của mốc ủng hộ để tránh hiển thị số tiền hai lần.
 *
 * @param opt - Số tiền và nhãn mốc ủng hộ.
 * @param numberLocale - Locale dùng để định dạng số tiền.
 * @param opt.amount - Số tiền dùng trong phép tính thu nhập hoặc khấu trừ.
 * @param opt.label - Nhãn hiển thị của trường hoặc thao tác.
 * @returns Nhãn riêng nếu có và số tiền đã định dạng.
 */
export function parsePresetAmount(
  opt: { amount: number; label: string },
  numberLocale = APP_NUMBER_LOCALE,
) {
  const formattedAmount = formatVndText(opt.amount, numberLocale);
  if (!opt.label || opt.label.trim() === "" || opt.label.trim() === formattedAmount) {
    return { title: null, amount: formattedAmount };
  }

  // Tách phần tên mô tả nếu nhãn có chứa tiền ở cuối dạng "(xxx đ)" hoặc "- xxx đ".
  const rawTitle = opt.label
    .replace(/\s*\(\s*\d+[\d.,]*\s*([₫đ]|VND|vnđ)?\s*\)\s*$/i, "")
    .replace(/\s*[-–—:]\s*\d+[\d.,]*\s*([₫đ]|VND|vnđ)?\s*$/i, "")
    .trim();

  if (
    rawTitle &&
    rawTitle !== formattedAmount &&
    !/^\d+[\d.,]*\s*([₫đ]|VND|vnđ)?$/i.test(rawTitle)
  ) {
    return { title: rawTitle, amount: formattedAmount };
  }

  return { title: null, amount: opt.label.trim() || formattedAmount };
}
