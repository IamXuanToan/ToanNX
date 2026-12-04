# Kế hoạch Review & Nâng cấp Background Hoạt Cảnh Trang Home (Peaceful Diorama)

> **Đã được thay thế về hiện trạng và thứ tự triển khai** bởi [Kế hoạch cảnh Home, hiệu năng và ổn định](home-scene-performance-stability-plan.md), kiểm trên trình duyệt ngày 02/12/2026. Một phần đề xuất bên dưới đã có trong source (đồi, ghế, đèn, chim/bướm, khói). Không dùng các khẳng định “0 KB tăng thêm”, “0 request toàn trang”, giới hạn DPR 2 và cam kết 60 FPS trong bản cũ làm tiêu chí nghiệm thu.

Trạng thái: **Nháp — chờ review và chốt quyết định** | Ngày lập: `2026-12-02`
Cơ sở đối chiếu: `SYSTEM_CONTEXT.md`, `docs/rules/common.md`, `docs/rules/frontend.md`, `docs/common-catalog.md`, `docs/architecture/infrastructure.md`, `frontend/src/modules/home/components/landing/weather-canvas.tsx`, `frontend/src/modules/home/components/landing/hooks/use-weather-canvas.ts`.

Mục lục:

1. Kết quả review hiện trạng nền & nhân vật trang Home
2. Mục tiêu, phạm vi & ngoài phạm vi
3. Quyết định cần chốt & dependency
4. Kiến trúc module hóa Canvas (`use-weather-canvas.ts`)
5. Ngân sách hạ tầng Free-tier
6. Kế hoạch nâng cấp chi tiết từng lớp & nhân vật
7. Xử lý biên, hiệu năng & fallback
8. Kế hoạch kiểm thử & nghiệm thu giao diện thật
9. Lộ trình từng giai đoạn

---

## 1. Kết quả review hiện trạng nền & nhân vật trang Home

Đối chiếu trực tiếp từ ảnh chụp thực tế màn hình `1440×900` và mã nguồn `use-weather-canvas.ts` (`6.190` dòng):

| Hạng mục                          | Hiện trạng thực tế                                                                                                            | Vấn đề / Điểm chưa ổn                                                                                                                | Đề xuất xử lý                                                                                                                              |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Bố cục tổng thể & khoảng giữa** | Cụm bên trái (cây cổ thụ, hồ cá Koi, bạn nam) và cụm bên phải (cat tree, mèo, chuồng chó, chó Shiba, ngôi nhà) dồn sát 2 mép. | **Khoảng giữa (`35%–70%` chiều ngang) trống trơn**, chỉ có thảm cỏ phẳng và đường đá cuội thẳng tắp tạo cảm giác rời rạc giữa 2 bên. | Bổ sung lớp đồi xa mờ, hàng rào nối nhịp, vạt cỏ lau/hoa dại, đèn lồng sân vườn và ghế gỗ nhỏ ở khoảng giữa để nối liền mạch cảnh vật.     |
| **Tỷ lệ nhân vật & vật thể**      | Chuồng chó + cat tree bên phải rất to.                                                                                        | Chuồng chó cao gần bằng tầng 1 ngôi nhà; mèo trên cat tree to hơn cả đầu bạn nam ngồi câu cá bên trái.                               | Chuẩn hóa hệ số tỷ lệ (`BASE_SCALE`) thống nhất giữa Người – Nhà – Chó – Mèo – Cây.                                                        |
| **Bạn nam 22 tuổi (câu cá)**      | Nằm ở `section H` (dòng `2708–3686`), ngồi bờ hồ cầm cần câu, đeo tai nghe.                                                   | Tạo hình còn hơi cứng, thiếu biểu cảm khuôn mặt (chớp mắt, mỉm cười), thiếu phản ứng theo nhạc Lofi và thời tiết.                    | Cải thiện tỷ lệ đầu/vai/tay, thêm chớp mắt, gật nhịp nhẹ khi phát nhạc, giật cần câu khi cá đớp mồi, che ô/áo mưa khi trời mưa.            |
| **Chú chó Shiba & Mèo mướp**      | Nằm ở `section F, G, I` (dòng `2526–2707`, `3687–5920`), dồn ở góc phải.                                                      | Đứng/nằm quá sát nhà và cat tree gây rối mắt góc phải; thiếu tương tác tự nhiên với môi trường.                                      | Giãn khoảng cách cụm thú cưng với ngôi nhà, tinh chỉnh tỷ lệ gọn hơn, thêm cử động vẫy đuôi/ngáp/vươn vai và trú mưa vào hiên/chuồng.      |
| **Ngôi nhà Ghibli**               | Nhà 2 tầng có ống khói đá lớn, cửa sổ phát sáng.                                                                              | Có ống khói lớn nhưng **không có làn khói bốc lên**; thiếu chiều sâu ánh sáng phản chiếu lên mặt cỏ ban đêm.                         | Thêm hiệu ứng khói bếp bay nhẹ theo hướng gió (`windSpeed`), tăng quầng sáng ấm từ cửa sổ & đèn hiên vào ban đêm.                          |
| **Chiều sâu nền & sinh vật**      | Bầu trời gradient trơn nối thẳng xuống mép cỏ.                                                                                | Thiếu dãy đồi xa, mây nhiều tầng, chim bay ban ngày, bướm/chuồn chuồn quanh hoa & hồ cá.                                             | Bổ sung 2 lớp đồi parallax nhẹ, mây mềm trôi chậm, đàn chim bay xa, bướm/chuồn chuồn ban ngày và đom đóm quanh hồ ban đêm.                 |
| **Kiến trúc mã nguồn**            | Toàn bộ 6.190 dòng nằm trong 1 file `use-weather-canvas.ts`.                                                                  | Quá lớn, khó bảo trì, khó chỉnh từng nhân vật mà không ảnh hưởng phần khác.                                                          | Tách thành các module vẽ thuần TypeScript trong `components/landing/canvas/` (`sky`, `landscape`, `cottage`, `pond-tree`, `characters/*`). |

---

## 2. Mục tiêu, phạm vi & ngoài phạm vi

- **Mục tiêu**: Biến background trang Home thành một bức tranh diorama sống động, hài hòa tỷ lệ theo phong cách Studio Ghibli, có chiều sâu nền, đầy đủ chuyển động tự nhiên theo thời tiết/ngày-đêm và dễ bảo trì từng nhân vật.
- **Trong phạm vi**:
  - Tinh chỉnh tỷ lệ, dáng vẽ, biểu cảm và hoạt ảnh của bạn nam câu cá, chú chó Shiba và chú mèo mướp.
  - Bổ sung lớp nền xa (đồi, mây), chi tiết nối khoảng giữa sân (đèn lồng vườn, ghế gỗ, hoa dại/cỏ lau, hàng rào) và hiệu ứng sống (khói ống khói, chim bay, bướm/chuồn chuồn).
  - Tái cấu trúc `use-weather-canvas.ts` thành các module vẽ nhỏ gọn, tuân thủ quy chuẩn frontend của repo.
- **Ngoài phạm vi (Non-goals)**:
  - Không thay đổi layout 2 widget trung tâm (`ClockWidget`, `WeatherWidget`) và `ChillAudio`.
  - Không thêm Backend API hay DB; mọi hoạt cảnh chạy 100% ở Client.
  - Không bật `WeatherCanvas` trên mobile `< md` (giữ nguyên ẩn trên mobile để bảo vệ pin và hiệu năng).

---

## 3. Quyết định cần chốt & dependency

### 3.1 Quyết định kiến trúc (`D1`–`D4`)

| Mã  | Chủ đề                                     | Các phương án                                                                                                             | Đề xuất & lý do                                                                                                                       | Trạng thái |
| --- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| D1  | Công nghệ vẽ hoạt cảnh                     | A: Giữ thuần HTML5 Canvas 2D (tách module) / B: Chuyển sang Lottie/SVG                                                    | **Đề xuất A**: 0 dependency mới, 0 KB bundle tăng thêm, kiểm soát chính xác 60 FPS theo thời tiết & gió.                              | Chờ duyệt  |
| D2  | Lấp khoảng trống giữa sân                  | A: Thêm ghế gỗ + đèn lồng + vạt hoa/cỏ lau + đồi xa / B: Dời hẳn chuồng chó ra giữa                                       | **Đề xuất A**: Giữ bố cục 2 cụm cân đối nhưng có điểm nhấn trung tâm (đèn lồng, đồi xa, hoa cỏ) nối liền mạch từ hồ cá sang hiên nhà. | Chờ duyệt  |
| D3  | Tương tác theo trạng thái thời tiết & nhạc | A: Thêm trạng thái mưa (che ô/trú hiên), đêm (đèn sáng + khói + đom đóm), nhạc (gật nhịp + nốt nhạc) / B: Giữ tĩnh như cũ | **Đề xuất A**: Tạo điểm nhấn "có hồn" rõ rệt khi người dùng bấm đổi chế độ `Mưa / Bão / Nắng / Sương / Đêm` hoặc bật nhạc Lofi.       | Chờ duyệt  |
| D4  | Kiến trúc file                             | A: Tách `use-weather-canvas.ts` thành 7–8 file thuần hàm vẽ trong `canvas/` / B: Giữ 1 file lớn                           | **Đề xuất A**: Chuẩn rule repo, mỗi file < 400–600 dòng, dễ review và test từng nhân vật.                                             | Chờ duyệt  |

### 3.2 Dependency mới

- **Không cần cài thêm bất kỳ dependency nào** (`0` gói mới).

---

## 4. Kiến trúc module hóa Canvas (`frontend/src/modules/home/components/landing/`)

- Giữ nguyên `weather-canvas.tsx` (`WeatherCanvas`) và `hooks/use-weather-canvas.ts` (chỉ điều phối vòng lặp `requestAnimationFrame`, state hạt và gọi các lớp vẽ).
- Tách các hàm vẽ thuần Canvas 2D vào thư mục `components/landing/canvas/` (mỗi file 1 trách nhiệm rõ ràng, đủ JSDoc tiếng Việt):
  - `canvas/sky-atmosphere.ts`: Bầu trời, mặt trời, mặt trăng thiên văn, sao, sao băng, mây đa tầng, sương mù, sấm sét.
  - `canvas/landscape-layers.ts`: Dãy đồi xa 2 tầng, thảm cỏ chân trang, dải đất, đường đá cuội, vạt cỏ lau & hoa dại đung đưa theo gió.
  - `canvas/tree-and-pond.ts`: Cây cổ thụ tán 3 tầng, nấm gốc cây, hồ cá Koi, cá bơi + gợn sóng, bến gỗ.
  - `canvas/cottage-and-yard.ts`: Ngôi nhà Ghibli 2 tầng, khói bốc từ ống khói, đèn hiên/cửa sổ phát sáng ban đêm, ghế gỗ & đèn lồng sân vườn, hàng rào & hoa bụi.
  - `canvas/boy-angler.ts`: Nhân vật bạn nam ngồi câu cá (chớp mắt, nhịp thở, giật cần câu, che ô/áo mưa khi mưa bão, gật nhịp nhẹ khi phát nhạc).
  - `canvas/pets-and-housing.ts`: Chuồng chó + chú chó Shiba (thu nhỏ đúng tỷ lệ, vẫy đuôi, ngủ cuộn, trú mưa), cat tree + chú mèo mướp (liếm chân, vươn vai, nhìn bướm/đom đóm).
  - `canvas/ambient-creatures.ts`: Đàn chim bay xa ban ngày, bướm/chuồn chuồn quanh khóm hoa khi nắng, đom đóm ban đêm, lá bay & hạt mưa/giọt bắn.

_(Ghi chú: Tách tách file xong sẽ kiểm tra `tests/unit/module-structure.test.ts` và `tests/unit/code-conventions.test.ts` để đảm bảo đúng 100% quy ước thư mục module)._

---

## 5. Ngân sách hạ tầng Free-tier (`docs/architecture/infrastructure.md`)

- **Không áp dụng** (toàn bộ là đồ họa Canvas 2D phía Client, **0 request** tới Neon, Redis, Vercel Function hay R2).

---

## 6. Kế hoạch nâng cấp chi tiết từng lớp & nhân vật

### 6.1 Lớp nền xa & bầu trời (`sky-atmosphere.ts`, `landscape-layers.ts`)

1. **Dãy đồi xanh mờ phía xa**: 2 tầng đồi uốn lượn mềm mại dọc chân trời (`opacity 0.25–0.45`), tự đổi sắc độ theo ngày / hoàng hôn / đêm / sương mù.
2. **Mây bồng bềnh**: 3–5 cụm mây mềm trôi chậm theo tốc độ gió (`windSpeed`), ngả vàng cam lúc bình minh/hoàng hôn và xám đậm lúc mưa bão.
3. **Khoảng giữa sân (35%–70% chiều ngang)**:
   - Thêm **ghế gỗ nhỏ** hướng ra hồ cá + **đèn lồng sân vườn** bằng gỗ/sắt cổ điển (tự tỏa ánh sáng vàng ấm khi trời tối/hoàng hôn).
   - Thêm **bụi cỏ lau và cụm hoa cúc trắng/vàng** rải tự nhiên dọc đường sỏi cuội, đung đưa theo `windSpeed`.

### 6.2 Chuẩn hóa tỷ lệ & nâng cấp từng nhân vật

1. **Tỷ lệ chuẩn (`scale` tham chiếu chiều cao nhân vật)**:
   - Bạn nam ngồi câu cá: làm chuẩn chiều cao `~62–68px` (ở viewport `1440×900`).
   - Chuồng chó + chú chó Shiba: thu gọn từ mức quá khổ hiện tại xuống tương xứng (`~46–50px`), tách khoảng cách với ngôi nhà.
   - Cat tree + chú mèo mướp: thu gọn tỷ lệ tương ứng với chú chó (`chú mèo ~24–28px`), đặt hài hòa cạnh chuồng chó hoặc hiên nhà.
2. **Bạn nam 22 tuổi (`boy-angler.ts`)**:
   - Vẽ lại khuôn mặt có chiều sâu hơn (mắt chớp tự nhiên mỗi 3–5 giây, má hồng nhẹ, tóc bay nhẹ theo gió).
   - **Tư thế & hoạt ảnh**:
     - Khi trời nắng/tự động: ngồi chill buông cần, thỉnh thoảng phao động nhẹ làm tay nhấc nhẹ cần câu.
     - Khi trời mưa/bão: tự động bung **chiếc ô trong suốt** (hoặc mặc áo khoác mũ trùm) che mưa.
     - Khi `isPlayingAudio` (hoặc có thể truyền prop `isPlaying` từ `ChillAudio`): gật nhẹ đầu theo nhịp và có 1–2 nốt nhạc mờ bay lên tinh tế.
3. **Chú chó Shiba & Chú mèo mướp (`pets-and-housing.ts`)**:
   - **Shiba**: Nằm/ngồi trên thảm, tai vểnh nhẹ, đuôi vẫy chậm lúc ban ngày, cuộn tròn ngủ thở đều lúc ban đêm hoặc trời mưa chui vào trong mái chuồng.
   - **Mèo mướp**: Trên trụ cào móng hoặc ngồi trên thành hàng rào gỗ nhìn bướm; ban đêm cuộn tròn ngủ ấm áp.
4. **Ngôi nhà & Sinh vật phụ (`cottage-and-yard.ts`, `ambient-creatures.ts`)**:
   - **Khói ống khói**: Làn khói nhỏ mờ bay lên và tan dần theo hướng gió.
   - **Đàn chim & bướm**: 2–3 chú chim nhỏ bay ngang trời xa vào ban ngày nắng; 2–3 cánh bướm bay quanh khóm hoa cẩm tú cầu & hồ cá.

---

## 7. Xử lý biên, hiệu năng & fallback

- **Giới hạn `devicePixelRatio`**: Giữ `Math.min(window.devicePixelRatio || 1, 2)` để không ngốn GPU trên màn hình 4K/Retina.
- **Tạm dừng khi ẩn tab**: Lắng nghe `visibilitychange`, tạm dừng `requestAnimationFrame` khi `document.hidden` để tiết kiệm CPU/pin.
- **Tôn trọng `prefers-reduced-motion`**: Nếu hệ điều hành bật giảm chuyển động, giảm tần suất hạt mưa/lá/bướm và giữ cảnh tĩnh nhẹ nhàng.
- **Không che chữ trung tâm**: Mọi chi tiết nền/đồi/đèn lồng/khói giữ trong dải `25%` đáy màn hình và độ tương phản dịu để 2 card kính mờ (`ClockWidget`, `WeatherWidget`) và tiêu đề `Xuân Toàn` luôn nổi bật rõ ràng.

---

## 8. Kế hoạch kiểm thử & nghiệm thu giao diện thật

1. **Kiểm tra tĩnh & quy ước**:
   - `pnpm exec prettier --check`, `pnpm exec eslint`, `pnpm typecheck`.
   - `pnpm test tests/unit/module-structure.test.ts tests/unit/code-conventions.test.ts`.
   - `uv run --no-project python scripts/check-code-docs.py --files ...`.
2. **Kiểm tra UI thật bằng `playwright-cli` (`1440×900` & `1280×720`)**:
   - Kiểm tra cả 5 trạng thái thời tiết trên Home (`Tự động/Nắng`, `Mưa`, `Bão`, `Sương`, `Đêm`).
   - Chụp ảnh từng chế độ và soi trực quan: tỷ lệ Người – Chó – Mèo – Nhà, khoảng giữa sân, khói ống khói, đèn lồng ban đêm, không có lỗi console (`0` errors).

---

## 9. Lộ trình từng giai đoạn

- **Giai đoạn 1 (Tách module sạch)**: Tách `use-weather-canvas.ts` (`6.190` dòng) thành các file trong `components/landing/canvas/` giữ nguyên hành vi hiện tại và kiểm tra lint/typecheck.
- **Giai đoạn 2 (Cân đối tỷ lệ & lấp khoảng giữa)**: Chuẩn hóa tỷ lệ Nhà – Chó – Mèo – Người; thêm đồi xa, mây, ghế gỗ, đèn lồng, cỏ lau hoa dại và khói ống khói.
- **Giai đoạn 3 (Nâng cấp nhân vật & sinh vật)**: Tinh chỉnh nét vẽ & biểu cảm bạn nam, chó Shiba, mèo mướp theo thời tiết (ô che mưa, trú hiên) và thêm chim/bướm.
- **Giai đoạn 4 (Kiểm thử & tối ưu hiệu năng)**: Kiểm tra 5 chế độ thời tiết trên `playwright-cli`, kiểm tra `visibilitychange` & `prefers-reduced-motion`, cập nhật `docs/audit/code-audit-tracker.md`.
