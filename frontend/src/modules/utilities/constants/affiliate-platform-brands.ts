/** Nhận diện các sàn thông dụng; logo lưu local để không phụ thuộc dịch vụ favicon. */
export const AFFILIATE_PLATFORM_BRANDS: Record<
  string,
  { color: string; iconUrl: string; hostname: string }
> = {
  shopee: { color: "#EE4D2D", iconUrl: "/platforms/shopee.png", hostname: "shopee.vn" },
  lazada: { color: "#0F146D", iconUrl: "/platforms/lazada.png", hostname: "lazada.vn" },
  tiktok: { color: "#111111", iconUrl: "/platforms/tiktok.png", hostname: "tiktok.com" },
  tiki: { color: "#0B74E5", iconUrl: "/platforms/tiki.png", hostname: "tiki.vn" },
  amazon: { color: "#FF9900", iconUrl: "/platforms/amazon.png", hostname: "amazon.com" },
};
