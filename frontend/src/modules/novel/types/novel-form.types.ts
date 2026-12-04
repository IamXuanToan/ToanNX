/** Hàm dịch các thông báo kiểm tra dữ liệu dùng chung trong form của module truyện. */
export type NovelFormTranslate = (
  key: "required" | "minNumber" | "maxLength",
  values?: { count: number },
) => string;
