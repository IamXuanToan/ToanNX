/**
 * Liên kết trang bảng giá chính thức của các thương hiệu vàng tại Việt Nam.
 * Những mã không thuộc thương hiệu bán lẻ cụ thể (như `XAUUSD`) không khai báo ở đây.
 */
export interface GoldBrandLink {
  brand: string;
  url: string;
}

const SJC_LINK: GoldBrandLink = {
  brand: "SJC",
  url: "https://sjc.com.vn/gia-vang-online",
};

const DOJI_LINK: GoldBrandLink = {
  brand: "DOJI",
  url: "https://giavang.doji.vn/",
};

const PNJ_LINK: GoldBrandLink = {
  brand: "PNJ",
  url: "https://giavang.pnj.com.vn/",
};

const BTMC_LINK: GoldBrandLink = {
  brand: "Bảo Tín Minh Châu",
  url: "https://btmc.vn/",
};

const VIETINBANK_GOLD_LINK: GoldBrandLink = {
  brand: "VietinBank Gold",
  url: "https://vietinbankgold.vn/",
};

/** Bản đồ mã giá vàng (`vang.today`) tới website chính thức của từng thương hiệu. */
export const GOLD_BRAND_LINKS: Readonly<Record<string, GoldBrandLink | undefined>> = {
  VNGSJC: SJC_LINK,
  SJ9999: SJC_LINK,
  SJL1L10: SJC_LINK,
  DOHCML: DOJI_LINK,
  DOHNL: DOJI_LINK,
  DOJINHTV: DOJI_LINK,
  PQHN24NTT: PNJ_LINK,
  PQHNVM: PNJ_LINK,
  BTSJC: BTMC_LINK,
  BT9999NTT: BTMC_LINK,
  VIETTINMSJC: VIETINBANK_GOLD_LINK,
};
