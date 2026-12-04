# Kế hoạch nâng cấp Trang Home & Menu Tiện ích cá nhân (Chuẩn Free-Tier, Không Index)

Ngày lập: `2026-12-02`  
Trạng thái: **Chờ duyệt wireframe & phạm vi trước khi code**

---

## 1. Mục tiêu & Nguyên tắc thiết kế

1. **Giữ đúng chất "Base cơ bản" cho trang Home (`/`):**
   - Duy trì không gian thư giãn hiện tại (Lời chào, Đồng hồ GMT+7 + Âm lịch, Thời tiết Đà Nẵng/Quảng Trị, Thanh âm thư giãn).
   - Nâng cấp `PublicHeader` thành thanh điều hướng gọn: có menu truy cập nhanh các tiện ích cá nhân (**Thời tiết & AQI**, **Giá vàng**, **Tỷ giá**), đường dẫn **Truyện** (`/novels`), nút **Đăng nhập** (`/login`) và chuyển ngôn ngữ (`VI/EN`).
2. **Chuẩn hóa 100% theo ngân sách gói Free (`docs/architecture/infrastructure.md`):**
   - **0 đánh thức Neon PostgreSQL:** Toàn bộ dữ liệu tiện ích công khai tuyệt đối không query DB.
   - **Ưu tiên gọi trực tiếp từ trình duyệt (Client-side + `localStorage` cache 15–30 phút)** đối với các API có CORS để không tốn Vercel Active CPU / Function invocations và không bị gộp IP rate-limit trên Vercel.
   - **Backend Proxy + Redis Cache (`TTL 1800s`)** chỉ dùng cho API chính thống không có CORS (như Vietcombank). Nếu Redis lỗi hoặc tắt, trả fallback an toàn, không chạm DB.
   - Mọi `fetch` đều bắt buộc có timeout chủ động (`AbortSignal.timeout(5000)` / `timeout=5–10s`) và hiển thị trạng thái fallback rõ ràng khi mất mạng.
3. **Tuyệt đối không cho phép Search Engine Index các trang menu con:**
   - Áp dụng đồng thời 3 lớp: `meta robots: noindex, nofollow` + `robots.txt` disallow + loại khỏi `sitemap.xml`.
4. **Dễ tháo gỡ ("Plug & Play / Làm biến mất gọn"):**
   - Gom toàn bộ route, menu, hook, component của cụm tiện ích về cấu trúc tách biệt, ghi rõ bảng tham chiếu ở Mục 6 để khi muốn ẩn hoặc xóa hoàn toàn chỉ cần gỡ đúng danh sách file/dòng đã đánh dấu.

---

## 2. Danh mục API miễn phí & chính thống (Đã kiểm chứng thực tế)

| Dữ liệu | Nguồn & Tính chính thống | Endpoint | Giới hạn & Điều khoản | Kiến trúc tích hợp |
| :--- | :--- | :--- | :--- | :--- |
| **Thời tiết** | **Open-Meteo** *(Chính thống khí tượng quốc tế: WMO, ECMWF, NOAA, DWD)* | `https://api.open-meteo.com/v1/forecast` | Miễn phí phi thương mại, không cần key; 10.000 req/ngày, 600 req/phút/IP; **CC-BY 4.0 (bắt buộc ghi nguồn)** | Gọi từ **Client**, cache `localStorage` `15p`, thêm `AbortSignal.timeout(5000)` và hiển thị dòng nguồn `Open-Meteo`. |
| **Chất lượng không khí (AQI & UV)** | **Open-Meteo Air Quality** *(Chính thống CAMS / Copernicus Châu Âu)* | `https://air-quality-api.open-meteo.com/v1/air-quality` | Miễn phí phi thương mại, không cần key; 10.000 req/ngày/IP; **CC-BY 4.0** | Chỉ gọi ở trang con **Thời tiết** (khi người dùng mở), cache `localStorage` `30p`, timeout `5s`. Ghi nguồn `Open-Meteo (CAMS)`. |
| **Tỷ giá ngoại tệ VN** | **Vietcombank** *(Chính thống NHTM Việt Nam — đã có sẵn `VietcombankRateClient` trong repo)* | `https://www.vietcombank.com.vn/api/exchangerates?date=YYYY-MM-DD` | Miễn phí, không cần key; đã kiểm chứng `200 OK` trả 20 ngoại tệ (`USD`, `EUR`, `GBP`, `JPY`, `AUD`, `SGD`...) | Tạo 1 endpoint public BE nhẹ tái sử dụng `VietcombankRateClient` + **Redis cache `TTL 1800s`**, **0 query DB**. Ghi nguồn `Vietcombank`. |
| **Tỷ giá chéo quốc tế (tùy chọn)** | **Frankfurter / ECB** *(Chính thống Ngân hàng Trung ương Châu Âu)* | `https://api.frankfurter.dev/v1/latest` | Miễn phí, mã nguồn mở, không cần key, có CORS | Chỉ dùng nếu cần quy đổi nhanh các đồng tiền không có trong bảng VCB; cache `localStorage` `60p`. |
| **Giá vàng (VN + XAU/USD)** | **Vang.today** *(Nguồn tổng hợp công khai — đã kiểm chứng `200 OK`)* | `https://www.vang.today/api/prices` | Miễn phí, không cần key, có CORS; trả 12 mã (`VNGSJC`, `SJL1L10`, `SJ9999`, `DOHCML`, `PQHN24NTT`, `BTSJC`, `XAUUSD`) | Gọi từ **Client**, cache `localStorage` `15p`, timeout `5s`, fallback an toàn. Ghi nguồn `vang.today`. *(Lưu ý: XML chính thức `sjc.com.vn/xml/tygiavang.xml` đang bật Cloudflare Challenge, `btmc.vn` không có API công khai nên không dùng trực tiếp được).* |
| **Tài sản số (Crypto)** | **CoinGecko Public API** *(đã kiểm chứng `200 OK`)* | `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd,vnd&include_24hr_change=true` | Miễn phí, không cần key, có CORS; giới hạn công khai ~10–30 req/phút/IP | Gọi từ **Client**, cache `localStorage` `15p`, timeout `5s`. Ghi nguồn `CoinGecko`. |
| **Giờ GMT+7 & Âm lịch** | **Nội bộ** | `Intl.DateTimeFormat` (`u-ca-chinese`) / `lunar-vn` | Miễn phí `100%`, `0` request mạng | Giữ nguyên ở `use-clock.ts`. *(Lưu ý: Đã loại bỏ hiển thị lịch nghỉ lễ Việt Nam vì Chính phủ/Bộ Nội vụ chưa có REST API công khai chính thức; các nguồn ngoài như `Nager.Date` bị thiếu Tết Âm lịch & Giỗ Tổ Hùng Vương nên không dùng để tránh hiển thị sai).* |

---

## 3. Wireframe đề xuất (Chọn 1 trong 3 phương án cho Trang Home)

### Phương án A — Header Menu + Bento Hub 2×2 trên Home *(Khuyên dùng)*
Người dùng vào Home thấy ngay 4 thẻ tóm tắt (Giờ/Âm lịch, Thời tiết, Giá vàng nổi bật, Tỷ giá USD/EUR) và có menu đầu trang để bấm vào trang chi tiết từng mục.

```text
Desktop (1440px):
+---------------------------------------------------------------------------------+
| [Logo ToanNX]   Trang chủ · Thời tiết · Giá vàng · Tỷ giá · Truyện   [VI] [Đăng nhập] |
+---------------------------------------------------------------------------------+
|                                 HELLO, I AM                                     |
|                                  Xuan Toan                                      |
|                                                                                 |
|  +-----------------------------------+  +------------------------------------+  |
|  | Đồng hồ GMT+7 · Âm lịch           |  | Thời tiết · Đà Nẵng / Quảng Trị   |  |
|  | 09:05:12 AM · 24/10 Bính Ngọ      |  | 26°C · Mưa nhẹ · Nguồn: Open-Meteo|  |
|  +-----------------------------------+  +------------------------------------+  |
|  +-----------------------------------+  +------------------------------------+  |
|  | Giá vàng hôm nay        [Chi tiết]|  | Tỷ giá Vietcombank       [Chi tiết]|  |
|  | SJC: 130.0 - 134.5 tr (-800k)     |  | USD: 25.860 / 26.240 VND          |  |
|  | XAU/USD: $3,582.93 · vang.today   |  | EUR: 27.824 / 28.998 · Vietcombank|  |
|  +-----------------------------------+  +------------------------------------+  |
|                                                                                 |
|             [ ▶ Cozy Rain  |  Lofi · Rain · Storm · Waves  |  🔊 70% ]          |
+---------------------------------------------------------------------------------+

Mobile (375px):
- Header: [Logo]                        [☰ Menu] [VI]
  (Bấm ☰ mở Sheet/Drawer gồm: Trang chủ, Thời tiết, Giá vàng, Tỷ giá, Truyện, Đăng nhập)
- Thân: 4 card xếp dọc 1 cột + ChillAudio gọn phía dưới.
```

### Phương án B — Header Menu + Giữ nguyên 2 Card trên Home (Dữ liệu vàng/tỷ giá nằm ở trang con hoặc chuyển tab)
Giữ nguyên đúng giao diện 2 card Đồng hồ + Thời tiết trên trang chủ để không gian nền thoáng tối đa; Giá vàng & Tỷ giá truy cập qua menu đầu trang (hoặc tab nhỏ trên card phải).

```text
+---------------------------------------------------------------------------------+
| [Logo ToanNX]   Trang chủ · Thời tiết · Giá vàng · Tỷ giá · Truyện   [VI] [Đăng nhập] |
+---------------------------------------------------------------------------------+
|                                  Xuan Toan                                      |
|  +-----------------------------------+  +------------------------------------+  |
|  | Đồng hồ GMT+7 · Âm lịch           |  | [Thời tiết] [Giá vàng] [Tỷ giá]    |  |
|  |                                   |  | (Nội dung theo tab đang chọn)      |  |
|  +-----------------------------------+  +------------------------------------+  |
|             [ ▶ Cozy Rain  |  Lofi · Rain · Storm · Waves  |  🔊 70% ]          |
+---------------------------------------------------------------------------------+
```

### Phương án C — Header Menu + Dải Ticker mỏng trên Home + 2 Card chính
Giữ 2 card Đồng hồ + Thời tiết, thêm 1 dải bar kính mờ mảnh hiển thị lướt `SJC 130.0–134.5tr | XAU $3,582 | USD 26.240` (bấm vào từng mục sẽ điều hướng sang trang con chi tiết).

### Cấu trúc chung của 3 trang menu con (Không Index)
- `/vi/tien-ich/thoi-tiet` (`/en/utilities/weather`): Chọn tỉnh thành (Đà Nẵng, Quảng Trị, Hà Nội, TP.HCM), nhiệt độ hiện tại, biểu đồ/dự báo 24h & 7 ngày (Open-Meteo), chỉ số AQI/PM2.5/UV (Open-Meteo Air Quality), ghi nguồn rõ ràng.
- `/vi/tien-ich/gia-vang` (`/en/utilities/gold-price`): Bảng giá vàng trong nước (SJC, DOJI, PNJ, BTMC, Nhẫn 9999) + Vàng thế giới (XAU/USD), cột Mua / Bán / Chênh lệch, nút làm mới (tôn trọng cache 15p), ghi nguồn `vang.today`.
- `/vi/tien-ich/ty-gia` (`/en/utilities/exchange-rates`): Bảng 20 ngoại tệ Vietcombank (Mua tiền mặt / Mua chuyển khoản / Bán ra) + ô quy đổi nhanh ngoại tệ ↔ VND trên client, ghi nguồn `Vietcombank`.

---

## 4. Chính sách chặn Index (`noindex`) cho các trang menu con

1. **Metadata từng trang (`page.tsx`):**
   - Dùng `createPageMetadata({ title: "...", index: false })` → Next.js tự sinh `<meta name="robots" content="noindex, nofollow" />`.
   - Không truyền `alternates` nếu muốn tránh bot phát hiện cụm URL song ngữ (hoặc giữ canonical không index).
2. **`frontend/src/app/robots.ts`:**
   - Thêm `/vi/tien-ich`, `/en/utilities` vào danh sách `disallow` của `userAgent: "*"`.
   - Nhóm `AI_BOT_USER_AGENTS` hiện tại đã chặn toàn bộ trừ `/`, `/vi`, `/en` → tự động chặn luôn các trang menu con.
3. **`frontend/src/app/sitemap.ts`:**
   - Chỉ giữ `PUBLIC_PATHS = ["/"]` (không thêm bất kỳ route menu con nào vào `sitemap.ts`).

---

## 5. Kế hoạch triển khai chi tiết từng bước

### Giai đoạn 1 — Backend (Chỉ 1 endpoint tỷ giá công khai, 0 chạm DB)
1. Tạo `PublicExchangeRateService` (hoặc mở rộng `ExchangeRateService` ở `app/system/services/`):
   - Đọc cache Upstash Redis theo key `system:exchange_rates:vcb:<YYYY-MM-DD>` với `TTL = 1800` giây (30 phút).
   - Nếu miss cache → gọi `VietcombankRateClient` lấy toàn bộ bảng `Data` (20 ngoại tệ) trong ngày hiện tại theo `Asia/Ho_Chi_Minh`. Không gọi ORM/Neon DB.
   - Nếu Vietcombank lỗi/timeout → trả trạng thái lỗi nhẹ (503 hoặc fallback rỗng có cờ `stale`), không 500.
2. Tạo `PublicExchangeRateView` (AllowAny, `@rate_limit` dùng `StrEnum` thuộc `CoreRateLimitKey` / `SystemRateLimitKey`, không cần auth).
3. Chạy `pnpm api:types` cập nhật `frontend/src/shares/types/api-schema.gen.ts`.
4. Kiểm tra: `ruff format`, `ruff check`, `mypy`, viết test `backend/app/system/tests/test_public_exchange_rates_api.py` (test cache hit/miss, mock `VietcombankRateClient`, kiểm tra 0 DB query).

### Giai đoạn 2 — Frontend: Chuẩn hóa API & Hook (Module `home`)
1. Chuẩn hóa `use-weather-widget.ts`:
   - Thêm `AbortSignal.timeout(5000)` cho `fetch` Open-Meteo.
   - Bổ sung trường/UI ghi nguồn `Open-Meteo (CC-BY 4.0)`.
   - Thêm hỗ trợ Open-Meteo Air Quality (`use-air-quality.ts`) với cache `localStorage` 30 phút và timeout `5s`.
2. Tạo `use-gold-prices.ts` + `gold-price.service.ts` (hoặc client fetch có timeout `5s` + cache `localStorage` 15 phút) gọi `https://www.vang.today/api/prices`, có dữ liệu fallback an toàn.
3. Tạo `exchange-rate.service.ts` + `use-exchange-rates.ts` gọi endpoint public BE qua `apiClient` + React Query (`staleTime: 30 * 60 * 1000`, truyền `signal`).

### Giai đoạn 3 — Frontend: Header Menu, Widget & 3 Trang con (`noindex`)
1. Cập nhật `HOME_ROUTES` & `HOME_PATHNAMES` trong `frontend/src/modules/home/constants/routes.ts` (khai báo tập trung).
2. Thêm segment `"tien-ich"` và `"utilities"` vào `RESERVED_SEGMENTS` (`frontend/src/modules/utilities/constants/routes.ts`) và `PUBLIC_RESERVED_SEGMENTS` (BE) để `proxy.ts` không rewrite nhầm thành Custom Page.
3. Nâng cấp `PublicHeader` (`frontend/src/modules/home/components/layout/public-header.tsx`):
   - Desktop: hiển thị menu ngang gọn từ mảng cấu hình `HOME_NAV_ITEMS`.
   - Mobile (`< md`): dùng `Sheet` / `Drawer` của shadcn cho menu, giữ `Logo` + `LanguageSwitcher` gọn trên 1 hàng.
4. Dựng card/widget trên `HomeHero` theo phương án Wireframe được chọn (hỗ trợ Light/Dark theo ngày/đêm).
5. Dựng 3 route page trong `frontend/src/app/[locale]/(public)/utilities/`:
   - `weather/page.tsx`
   - `gold-price/page.tsx`
   - `exchange-rates/page.tsx`
   (Tất cả đều khai `createPageMetadata({ ..., index: false })`).
6. Cập nhật `robots.ts`, `vi.json` / `en.json` (i18n đầy đủ, không hardcode chữ).

### Giai đoạn 4 — Tài liệu & Kiểm chứng
1. Cập nhật `docs/architecture/external-api-inventory.md` (ghi rõ `vang.today`, `air-quality-api.open-meteo.com`, timeout của `api.open-meteo.com`, endpoint public Vietcombank).
2. Cập nhật `docs/modules/home/README.md` (hoặc tạo mới nếu chưa có) và `docs/architecture/infrastructure.md` (xác nhận 0 tăng CU-giờ Neon).
3. Chạy kiểm tra: `eslint`, `prettier --check`, `typecheck`, unit test FE liên quan, `pytest` cho endpoint mới ở BE.
4. Dùng `playwright-cli` chụp ảnh desktop (`1440×900`) và mobile (`375×812`) cho Trang Home + 3 trang con, kiểm tra thẻ `<meta name="robots" content="noindex, nofollow">` và console/network.

---

## 6. Bản đồ tham chiếu (Để sau này tháo gỡ / "biến mất" sạch sẽ)

Khi muốn gỡ bỏ menu tiện ích & 3 trang con này trong tương lai, chỉ cần xử lý đúng các điểm sau:

| Thành phần | Đường dẫn tham chiếu | Hành động khi gỡ |
| :--- | :--- | :--- |
| **Route & Nav config** | `frontend/src/modules/home/constants/routes.ts` | Xóa các key tiện ích trong `HOME_ROUTES`, `HOME_PATHNAMES` và `HOME_NAV_ITEMS` |
| **Segment bảo vệ Custom Page** | `frontend/src/modules/utilities/constants/routes.ts` (`RESERVED_SEGMENTS`) & BE `PUBLIC_RESERVED_SEGMENTS` | Xóa `"tien-ich"`, `"utilities"` |
| **Header Menu** | `frontend/src/modules/home/components/layout/public-header.tsx` | Gỡ block render `HOME_NAV_ITEMS` & mobile menu drawer |
| **3 trang con `noindex`** | `frontend/src/app/[locale]/(public)/utilities/{weather,gold-price,exchange-rates}/page.tsx` | Xóa thư mục `utilities/` này |
| **Views/Components/Hooks tiện ích** | `frontend/src/modules/home/views/utilities/*`, `components/utilities/*`, `hooks/*` | Xóa các file tương ứng |
| **Chặn bot (`robots.txt`)** | `frontend/src/app/robots.ts` | Xóa `/vi/tien-ich`, `/en/utilities` khỏi `disallow` |
| **Endpoint công khai Tỷ giá (BE)** | `PublicExchangeRateView` / `PublicExchangeRateService` & URL route tương ứng | Xóa route/view/service và chạy lại `pnpm api:types` |
| **Tài liệu kiểm kê API** | `docs/architecture/external-api-inventory.md` | Xóa dòng `vang.today` & `air-quality-api.open-meteo.com` |
