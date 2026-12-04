/** Ngân hàng phổ biến trong editor; chỉ dùng ánh xạ tên chính xác khi đọc cấu hình cũ. */
export const DONATION_POPULAR_BANKS = [
  { shortName: "MBBank", bin: "970422" },
  { shortName: "Vietcombank", bin: "970436" },
  { shortName: "Techcombank", bin: "970407" },
  { shortName: "BIDV", bin: "970418" },
  { shortName: "ACB", bin: "970416" },
  { shortName: "VPBank", bin: "970432" },
  { shortName: "Agribank", bin: "970405" },
  { shortName: "TPBank", bin: "970423" },
] as const;

/** Thiết kế tương thích của QR Donation; không chứa tài khoản hoặc dữ liệu người nhận mẫu. */
export const DONATION_QR_DEFAULT_DESIGN = {
  foreground: "#000000",
  background: "#ffffff",
  margin: 2,
  size: 512,
  errorCorrection: "M",
} as const;
