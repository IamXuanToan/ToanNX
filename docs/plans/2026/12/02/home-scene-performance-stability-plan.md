# Kế hoạch nâng cấp cảnh Home, hiệu năng animation và độ ổn định gói miễn phí

> **Đính chính theo người dùng:** background phải luôn phủ toàn viewport như ban đầu, nội dung nằm phía trên và sân vườn neo ở đáy màn hình. Không dùng dải panorama cuối trang. Các ảnh/đánh giá panorama ở mục 10 là lịch sử của lần triển khai sai bố cục; bằng chứng hiện tại ở mục 11.

Ngày lập: **02/12/2026**. Trạng thái: **Đã triển khai và kiểm chứng — xem kết quả tại mục 10**.

Phạm vi: `http://localhost:3001/vi`, đối chiếu thêm `/en`. Bản này thay phần hiện trạng và lộ trình của [plan diorama trước](home-background-diorama-upgrade-plan.md); không thay phạm vi menu/tiện ích trong [plan menu](home-menu-and-public-utilities-plan.md).

## 1. Kết luận và phạm vi

Trang có nhận diện cá nhân rõ, hai widget dễ đọc và cảnh vườn có nhiều chi tiết sống. Nên giữ phong cách kính mờ, cây/hồ/người bên trái và nhà/thú cưng bên phải. Vấn đề ưu tiên là vòng đời animation, tính đúng của thông tin và bố cục theo chiều cao; thêm nhiều chi tiết ngay sẽ làm cảnh nặng và khó kiểm hơn.

Trong phạm vi: nhân vật nam, Shiba, mèo mướp, cá Koi, cảnh vườn, thời tiết/ngày đêm, điều khiển âm thanh, vùng an toàn quanh nội dung, tải dữ liệu và ngân sách của chính trang Home. Không audit toàn hệ thống, không thêm module BE/model/migration/quyền/thông báo, không chuyển sang 3D, không thêm dependency. Các lỗi source được ghi thành đầu việc vì yêu cầu hiện tại là phân tích và lập plan.

## 2. Cách kiểm và giới hạn bằng chứng

- Mở Chromium thật bằng `playwright-cli.cmd`; viewport 1440×900, 1280×720, 768×1024, 375×812. Bấm Nắng/Mưa/Bão/Sương/Đêm, kiểm giao diện sáng/tối do cảnh điều khiển; mở `/en`; chụp và mở xem ảnh.
- Kiểm `prefers-reduced-motion`, tải trang ở mobile rồi mở rộng desktop, desktop → mobile → desktop. Chặn đúng request Open-Meteo bằng Playwright để kiểm nhánh lỗi; đây là giả lập lỗi nguồn, không phải nhà cung cấp thực sự ngừng hoạt động.
- Network ban đầu: `/api/time` 200 và Open-Meteo forecast 200. Console ban đầu không có lỗi ứng dụng, có cảnh báo preload CSS trong môi trường Next dev. Khi chủ động chặn Open-Meteo để kiểm fallback, console có một `net::ERR_FAILED` đúng với lỗi giả lập.
- Đọc source thật và common catalog; graphify CLI không có trên PATH nên đọc node trong `graphify-out/graph.json` rồi đối chiếu file thực. Không cập nhật graph vì chỉ viết tài liệu, graph còn chỉ tới source tồn tại.
- Không có công cụ trace chuyên dụng được cung cấp. Dùng PerformanceObserver và wrapper đo callback vẽ Canvas. Không có Lighthouse production, INP thực địa, CPU/GPU/pin trên điện thoại thật hay số usage dashboard cloud. Không kết luận đạt Core Web Vitals production.
- Chưa theo dõi đủ mọi nhánh của chu kỳ nhân vật 84 giây, toàn bộ chu kỳ kẻ trộm và mọi thời điểm ánh sáng. Chưa đo tương phản bằng công cụ, kiểm screen reader, nghe âm thanh thực hoặc kiểm Safari/iOS. Không coi các mục đó đã đạt.

### Hồ sơ bằng chứng

Ảnh và dữ liệu lưu ở [home-scene-evidence](home-scene-evidence/):

| Trường hợp                          | Bằng chứng                                                                                                                                                                                                          | Kết quả                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Nắng, mưa, bão, sương, đêm 1440×900 | [Nắng](home-scene-evidence/home-sun.png), [Mưa](home-scene-evidence/home-rain.png), [Bão](home-scene-evidence/home-storm.png), [Sương](home-scene-evidence/home-fog.png), [Đêm](home-scene-evidence/home-night.png) | Đã mở và xem; có vấn đề bên dưới                |
| Desktop thấp / tablet               | [1280×720](home-scene-evidence/home-1280.png), [768×1024](home-scene-evidence/home-768.png)                                                                                                                         | Không tràn ngang; header/hero và nhãn cần chỉnh |
| Mobile                              | [375×812](home-scene-evidence/home-mobile-load.png)                                                                                                                                                                 | Không vẽ Canvas; cụm chọn hiệu ứng/track bị ẩn  |
| Mobile tải mới rồi mở rộng desktop  | [Mất cảnh](home-scene-evidence/home-mobile-load-to-desktop.png), [số đo](home-scene-evidence/measurements.json)                                                                                                     | Lỗi xác nhận: 0 lượt vẽ trong cửa sổ quan sát   |
| Tiếng Anh                           | [English](home-scene-evidence/home-en.png)                                                                                                                                                                          | Đã mở; chưa kiểm mọi biến thể tiếng Anh         |
| Open-Meteo thất bại                 | [Fallback](home-scene-evidence/home-weather-failure.png), [kết quả DOM](home-scene-evidence/layout-and-fallback-results.txt)                                                                                        | Vẫn có số dự phòng nhưng không nhãn phân biệt   |

## 3. Hiện trạng source và vấn đề cần xử lý

`HomeView → HomeHero → WeatherCanvas → useWeatherCanvas`; các helper đã có ở `lib/canvas/{far-landscape,midground-props,ambient-creatures,random-events}.ts`. Không xây lại các lớp này từ đầu. Hook Canvas vẫn khoảng 6.300 dòng, chứa phần lớn nét vẽ và nhiều state machine.

| Mã / mức | Bằng chứng hiện tại                                                                                                                            | Hậu quả và hướng xử lý                                                                                                                                                              |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F01 / P0 | `use-weather-canvas.ts`: trả về trước khi đăng ký resize nếu lúc mount `<768`; resize xuống mobile cancel RAF, khi mở rộng không khởi động lại | Cảnh biến mất/đứng. Gom lifecycle theo media query; mount/unmount renderer theo breakpoint, đảm bảo chỉ một loop, restart idempotent                                                |
| F02 / P0 | `time += 0.016`, timer và `randomDirector` dùng `dt: 0.016`; nhiều hạt cập nhật theo frame                                                     | Máy 30/60/120Hz có tốc độ khác; bỏ frame làm chậm hành động. Dùng timestamp và delta giây, đổi mọi vận tốc/timer/xác suất về đơn vị thời gian                                       |
| F03 / P0 | Reduced motion chỉ truyền vào helper sinh vật/sự kiện; vòng chính, mưa, lá, cây và sét vẫn chạy; đọc matchMedia một lần                        | Giảm chuyển động chưa đầy đủ. Chế độ tĩnh phải chặn loop, sét và sự kiện lớn; lắng nghe thay đổi media khi đang mở                                                                  |
| F04 / P0 | Bấm Bão thấy “Cảnh báo bão”, mô tả thật vẫn nhiều mây; icon/ngày đêm cùng bị đổi theo hiệu ứng                                                 | Dễ hiểu nhầm cảnh mô phỏng là dữ liệu thật. Tách `observedWeather` khỏi `sceneMode`, nhãn “Mô phỏng: Bão”; không dùng cảnh mô phỏng để phát cảnh báo thật                           |
| F05 / P0 | Chặn forecast, bấm Làm mới: số chuyển thành fallback nhưng vẫn chỉ ghi nguồn Open-Meteo                                                        | Không biết đâu là số thật. Giữ lần thành công gần nhất + thời gian lấy; nhãn Đang cập nhật/Cũ/Dự phòng/Không có dữ liệu; lần đầu chưa có số thật dùng placeholder hoặc ghi rõ ví dụ |
| F06 / P1 | Hero dùng min-h-svh, my-auto và translate âm; ảnh 1280×720 lời chào nằm sát/dưới nav; widget chiếm phần lớn chiều cao                          | Dùng layout có vùng header/content/scene riêng, bỏ dịch âm cứng; cho cuộn dọc khi không đủ chỗ                                                                                      |
| F07 / P1 | Tablet 768px nav xuống hai dòng, “Tự động” bị rút thành “Tự đ…”; nhiều nút cao 18–30px                                                         | Đổi breakpoint navigation, wrap nhóm điều khiển hoặc dùng Popover; mục tiêu primitive h-10 theo repo, không thu chữ để nhét                                                         |
| F08 / P1 | Mặt trời đi sau tiêu đề; lá/chim/gió đi qua vùng chữ; cảnh bão dày; sương làm mất chi tiết dưới                                                | Cần vùng tránh chữ và ngân sách tương phản; giảm mật độ gần widget, giữ chuyển động ở biên và sân                                                                                   |
| F09 / P1 | Tỷ lệ dùng tọa độ rời: `treeScale=0.68`, `guyScale=1.38`, nhà 155px; cat tree/chuồng và người không chung hệ quy chiếu                         | Cần hệ tọa độ cảnh, anchor và bbox; giữ nhân vật/pets cùng một ngôn ngữ tạo hình, chân chạm mặt đất, không đổi scale giữa pose                                                      |
| F10 / P1 | Đã có ghế, đèn, đồi, khói, chim/bướm, Koi nhảy, cú đêm; phần lớn cảnh tĩnh vẫn được vẽ lại mỗi frame                                           | Ưu tiên cache nền tĩnh theo size/theme, không tiếp tục thêm đồ trang trí để “lấp trống”                                                                                             |
| F11 / P1 | Effect audio đăng ký phát ở pointerdown/keydown toàn cửa sổ; cleanup dừng node mỗi khi dependency như `isPlaying` đổi                          | Rủi ro giao diện báo phát nhưng node đã dừng, tự phát sau thao tác không liên quan. Tách cleanup unmount khỏi đổi state; đối chiếu AudioContext thực; chỉ phát sau nút Phát rõ ràng |
| F12 / P1 | Weather fetch nằm trong useEffect, dùng cờ bỏ response nhưng không hủy theo React Query; TTL chỉ kiểm khi effect chạy                          | Cache hết hạn không tự làm mới khi để trang mở; đổi địa điểm có thể hiện dữ liệu cũ tạm thời. Chuẩn hóa hook query/service, key theo địa điểm, status/source/timestamp rõ           |

Các mức P0/P1 là ưu tiên cho lần triển khai; chưa sửa code trong lượt lập plan.

## 4. Nhân vật, bối cảnh và bố cục đề xuất

### Hướng nghệ thuật

Giữ vườn thư giãn có chất minh họa thủ công. Hiện cây nhiều mảng lá, nhà nhiều nét kiến trúc, người khá phẳng và thú cưng kiểu mascot; cần đồng bộ độ dày nét, bóng tiếp xúc và bảng màu hơn là tăng số chi tiết. Người hiện đọc được là một nhân vật trẻ; không thể xác minh tuổi “22” chỉ bằng hình.

| Thành phần      | Hướng nâng cấp                                                                                                                           | Điều kiện nghiệm thu                                                                                          |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Người câu cá    | Khóa model sheet đầu/thân/tay/chân và góc nhìn; cần nối tay, phao, dây câu; chớp mắt/thở nhỏ, chuyển ngồi → đứng → đi có bước trung gian | Pose không giật/vỡ tay; chân không trượt; dùng cùng kích thước cho mọi state, không tự di chuyển xuyên hồ/nhà |
| Shiba           | Giữ silhouette tai nhọn/đuôi cuộn; đi theo tốc độ thật, vẫy đuôi chậm; bóng nằm dưới thân                                                | Chân tiếp đất, không lẫn tỷ lệ với mèo; đổi ngủ/đi/trú mưa liên tục                                           |
| Mèo             | Giữ vằn/mõm/đuôi nhất quán khi ngồi, đi, nhảy, nằm                                                                                       | Có quỹ đạo lên/xuống cat tree, không teleport; bounding box không đụng mái chuồng                             |
| Cá Koi/hồ       | Giảm cá/splash nếu rối; đồng bộ phao và sự kiện cá đớp, không cho hai sự kiện mâu thuẫn                                                  | Cá bơi nằm trong mask hồ; cá nhảy chạm lại mặt nước đúng vị trí                                               |
| Nhà/cây         | Giữ điểm neo; cache nét nhà, thân cây và ván sàn; chỉ khói/cửa sáng/lá cần động                                                          | Nhà có scale gắn mặt đất; cây không che card trên màn thấp; không mất nhà khi resize                          |
| Khoảng sân giữa | Ghế/đèn hiện đã nối cảnh; giữ khoảng thở, đường đá cong có nhịp; không thêm mọi chi tiết cùng lúc                                        | Tập trung nhìn vẫn vào tên và widget; không bắt buộc lấp 35–70% chiều ngang                                   |

### Hai phương án bố cục để triển khai

| Phương án         | Mô tả                                                                                                                                                           | Đánh đổi                                                              |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| A — đề xuất       | Header riêng, hero theo luồng tài liệu, sân chiếm dải dưới khoảng 180–240px trên desktop đủ cao; mây/mặt trời ở nền trời tránh bbox nội dung; màn thấp cho cuộn | Giữ đặc trưng hiện có; cần resize theo container và quy tắc chiều cao |
| B — tiết kiệm hơn | Cụm thông tin ở trên, cảnh thu trong một dải panorama riêng phía dưới; không vẽ xuyên toàn màn                                                                  | Dễ kiểm bố cục, giảm diện tích vẽ; cảm giác đắm chìm ít hơn           |

Khuyến nghị A, nhưng không dùng chiều cao dải sân như hằng cứng cho mọi viewport. Hệ tọa độ thiết kế tham chiếu rộng 1440, mặt đất riêng; scale từ bề rộng và khoảng trống chiều cao. Tính `sceneBounds`, vùng nội dung và đường đi trước khi vẽ. Ở tablet không đủ chỗ thì chuyển sang bố cục B hoặc một cột, không bóp các widget.

Mobile mặc định không chạy Canvas sống; dùng nền màu/cảnh tĩnh nhẹ. Nếu cần giữ nhân vật trên mobile, thêm poster public đã tối ưu trong phase hình ảnh riêng, tải lazy khi dưới fold; không tự thêm asset nặng. Hiện mobile không có chọn thời tiết/track vì bị ẩn; thêm nút “Khung cảnh”/“Âm thanh” mở điều khiển gọn nếu cần, dùng common Popover/Button/AppTooltip, đủ nhãn vi/en.

Theme của cảnh và theme hệ thống cần có quyết định rõ: nền cảnh đổi ngày đêm, header/navigation/overlay phải nhận cùng palette theo ngữ cảnh; không đổi lựa chọn theme toàn app chỉ vì người dùng thử cảnh đêm. Canvas trang trí `aria-hidden`; mọi chức năng cần điều khiển DOM có bàn phím. Easter egg click toàn cửa sổ hiện chỉ nên là trang trí, không phải đường truy cập duy nhất cho chức năng.

## 5. Kiến trúc triển khai

### Giữ lại và tái sử dụng

- `WeatherCanvas`, `HomeHero`, `useHomeHero`, `WeatherWidget`, `ChillAudio`, `ClockWidget`, `WeatherStore` và bốn helper Canvas hiện có.
- Common `useMediaQuery`, `useStoredPreference`, QueryClient, primitive `Button`, `Popover`, `Slider`, `AppTooltip`; token trong `globals.css`, constants locale/timezone có sẵn.
- Gói Canvas 2D/Web Audio tích hợp trình duyệt là đủ. `three` đã có trong package nhưng không đưa vào luồng Home.

### Tách từng bước, tên bên dưới là file đề xuất mới

| File/vùng                                                                               | Trách nhiệm                                                                                       |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `components/landing/hooks/use-weather-canvas.ts`                                        | Lifecycle canvas, media/visibility/context, cleanup; bỏ hàng nghìn dòng nét vẽ khỏi hook          |
| `lib/canvas/scene-clock.ts`                                                             | Delta theo timestamp, clamp khi resume, pause không cộng thời gian ẩn                             |
| `lib/canvas/scene-layout.ts`                                                            | Anchor, scale, bounds, đường đi, vùng tránh widget                                                |
| `lib/canvas/scene-quality.ts`                                                           | Chất lượng thấp/vừa/cao, FPS và mật độ hạt theo profile                                           |
| `lib/canvas/scene-director.ts`                                                          | State machine người/chó/mèo, random seed và chuyển cảnh; tái dùng logic từ random-events          |
| `lib/canvas/angler.ts`, `pets.ts`, `cottage.ts`, `tree-pond.ts`, `weather-particles.ts` | Hàm vẽ thuần theo snapshot; nếu khai nhiều class/component/hook thì tách tiếp một đơn vị mỗi file |
| `types/scene.types.ts`, `constants/scene-config.ts`                                     | Contract trạng thái/đơn vị thời gian, palette và giới hạn chung                                   |
| `services/weather.service.ts` + hook widget hiện có                                     | Query forecast có key địa điểm, signal, timeout ≤5s, trạng thái dữ liệu và cache đã xác minh      |

Rà caller bằng `rg` trước khi đổi export/import. Không chuyển mọi helper sang `components/landing/canvas/` như plan cũ vì đã có vùng hàm thuần `lib/canvas/`. Không tạo API/serializer chỉ để phục vụ animation. Nếu đổi common thì cập nhật common catalog; nếu đổi point gọi ngoài thì cập nhật external-api-inventory.

### Thuật toán vòng lặp và chất lượng

1. Dùng timestamp RAF; `dt = clamp((now - previous)/1000, 0, 0.05)` giây là phương án ban đầu, đặt constant có tên. Mọi di chuyển dùng px/giây; timer giây; chuyển xác suất theo thời gian, không giữ Math.random theo từng frame cho sự kiện. Test thời điểm 30/60/120Hz và 1 giây bị treo.
2. Giữ state khi nhiệt độ/gió đổi; không hủy toàn cảnh chỉ vì props thời tiết nhỏ thay đổi. Snapshot mới qua ref hoặc engine setter; mode đổi có transition ngắn và reset có chủ đích.
3. Media breakpoint/reduced-motion/visibility có subscribe và cleanup. Tab ẩn dừng scheduling; hiện lại reset previous timestamp. Resize qua một scheduler, DPR tính lại, chuyển breakpoint luôn có đường restart.
4. Mặc định mục tiêu 30 lượt vẽ/giây cho cảnh thư giãn; 60 chỉ là tùy chọn sau khi đo. Tốc độ simulation giữ nguyên khi giảm render rate. Reduced motion vẽ một cảnh tĩnh khi state/size đổi, không nháy sét.
5. DPR hiện đã cap **1.5**, không nâng lên 2 theo plan cũ. Với 1440×900, backing buffer RGBA xấp xỉ 5,18 MB ở DPR1 và 11,66 MB ở DPR1.5 cho mỗi surface; 3840×2160 DPR1.5 khoảng 74,65 MB/surface, chưa kể buffer/GPU. Cần giới hạn tổng pixel/bộ nhớ trước khi nhân nhiều layer.
6. Cache tĩnh bằng canvas ngoài màn hình thường trước, invalidate theo size/palette; có fallback một canvas. Không mặc định chuyển OffscreenCanvas sang Worker khi chưa đo nhu cầu. Chỉ cache 1–2 lớp hữu ích, giảm DPR khi vượt ngân sách; cây/nhà/path tĩnh không tạo gradient/path lại liên tục.
7. Giới hạn pool mưa/splash/lá; storm hiện có cấu hình 680 giọt. Profile thấp giảm mật độ, không chỉ giảm FPS. Giảm opacity quanh widget, không mưa/sét trắng phủ chữ. Bổ sung nút Tạm dừng cảnh và lựa chọn chất lượng Auto/Tiết kiệm, lưu preference theo common.
8. Nếu cảnh lỗi hoặc context không dùng được, giữ nền CSS và widget hoạt động. Cleanup RAF, listener, timeout sét và audio node; không để callback cũ tiếp tục sau unmount. Âm thanh không nối với số frame.

## 6. Đo hiệu năng hiện tại và mục tiêu

[Probe](home-scene-evidence/browser-probe.js) chạy trong một session Chromium sạch; mỗi mode lấy mẫu sau thao tác, chờ khoảng 2,5 giây. Dữ liệu [measurements.json](home-scene-evidence/measurements.json) là đo development, có instrumentation và tác vụ trình duyệt khác cùng máy. Số clearRect là lượt vẽ được quan sát, không phải FPS vật lý đã xác nhận; duration callback không bao gồm toàn bộ raster/GPU/compositor.

| Mode                      | Lượt vẽ trong mẫu | Callback trung bình |      p95 |
| ------------------------- | ----------------: | ------------------: | -------: |
| Nắng                      |               142 |             2,43 ms |  3,70 ms |
| Mưa                       |               143 |             2,71 ms |  3,70 ms |
| Bão                       |                48 |             7,31 ms | 12,90 ms |
| Sương                     |               110 |             2,50 ms |  3,70 ms |
| Đêm                       |                83 |             2,84 ms |  4,60 ms |
| Reduced motion sau reload |               142 |             2,52 ms |  3,70 ms |

Nhãn `reduced-night` trong JSON là tên kịch bản probe; sau reload effect trở về Auto và hình ngày tại thời điểm kiểm, không phải chứng cứ đo đêm reduced-motion. Số liệu cho thấy bão đáng đo riêng và reduced-motion không dừng render; không suy từ đây ra tốc độ máy người dùng.

PerformanceObserver lượt reload đầu của session sạch ghi nhận LCP khoảng 452ms, các dịch chuyển không do thao tác trước mẫu Nắng tổng khoảng 0,0111; đây là mẫu local warm/dev, không phải p75 production hoặc điểm Lighthouse. INP/TBT/GPU/pin chưa có phép đo đáng tin cậy. Resource decoded của lượt cuối khoảng 8,40 MB gồm Next dev/HMR; không dùng làm dung lượng tải production hoặc ngân sách băng thông thực.

Mục tiêu nghiệm thu đề xuất: không mất cảnh khi resize; tốc độ chu kỳ chênh <5% giữa simulation 30/60/120Hz; hidden/reduced tĩnh không có lượt vẽ lặp ổn định; quality thấp có p95 callback <8ms trên máy kiểm được ghi cấu hình; không loop dài >50ms do scene trên trace production. Target LCP ≤2,5s, CLS ≤0,1, INP ≤200ms ở p75 thực địa khi có đủ dữ liệu; số đo lab phải ghi thiết bị, network/CPU throttle và không đồng nhất với p75.

## 7. Hạ tầng miễn phí: khả năng dùng ổn định

Canvas/Web Audio hiện không gọi DB/Redis/R2 theo frame. Tuy nhiên cả trang vẫn tải JS/CSS/font, render route Next, gọi `/api/time` động và gọi Open-Meteo. Không thể kết luận “hạ tầng không áp dụng / 0 request toàn trang” như bản cũ.

| Dịch vụ       | Tác động riêng của nâng cấp Home                                                                                               | Kiểm soát và fallback                                                                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Neon Free     | Không thêm query hoặc wake-up từ animation; 100 CU-h/tháng, 1GB/project theo trang giá đã tra                                  | Không tạo endpoint lưu từng trạng thái; không polling DB; không kết luận toàn site 0 query vì chưa đo toàn hệ thống                                                                       |
| Upstash Redis | Không cần thêm lệnh; free 500k lệnh/tháng; trang giá hiện ghi 250MB (tài liệu repo đang ghi 256MB)                             | Không chuyển cache local thành Redis chỉ để giảm request nhỏ; không thêm key/TTL mới trong phase Canvas                                                                                   |
| QStash/FCM    | Không thêm message/job/push                                                                                                    | Không dùng worker/cron cho di chuyển nhân vật                                                                                                                                             |
| R2            | Cảnh đang vẽ bằng code, không cần asset/operation mới                                                                          | Poster nếu có là public; nếu dùng R2 kiểm cache và lượt GET. Free Standard 10GB-month, 1M Class A và 10M Class B/tháng                                                                    |
| Vercel Hobby  | Static transfer, CDN requests, route render, `/api/time`; free 100GB Fast Data Transfer, 1M invocations và 4h Active CPU/tháng | Lazy-load engine khi desktop đủ điều kiện; cache static theo content hash; không gọi function theo frame; không quy đổi callback CPU trình duyệt thành Vercel CPU                         |
| Open-Meteo    | Forecast gọi trực tiếp browser; 15 phút cache theo từng browser/location, không cache chung toàn người dùng                    | Free phi thương mại, 600/phút, 5.000/giờ, 10.000/ngày và 300.000/tháng được công bố; không SLA. Timeout, dedupe, cooldown refresh, last-good, stale label; không hứa luôn có dữ liệu thật |

Ước lượng minh họa, không phải traffic/usage đã đo: 10.000 phiên mới/ngày ≈10.000 HTTP forecast/ngày và 300.000 `/api/time`/tháng nếu mỗi phiên một lần. Open-Meteo có cách tính nhiều đơn vị khi chọn >10 biến; query hiện có 10 current + 2 daily fields nên không được đồng nhất 1 HTTP = 1 đơn vị quota, phải kiểm calculator của request cụ thể trước khi chốt tải tối đa. Cache 15 phút chỉ giảm F5 trong cùng browser, không bảo vệ trước 10.000 browser mới. Không có polling forecast mỗi 15 phút hiện tại; TTL không đồng nghĩa tự refresh.

Nếu sau nâng cấp tải production nén tổng 0,5MB/phiên, 100.000 lượt tải lạnh/tháng ≈50GB; ở 1MB là ≈100GB, chưa cộng các trang khác. Đây là phép tính kịch bản; cần đo build production, tỷ lệ cache hit, assets và usage thực trước khi công bố ngưỡng chịu tải. `/api/time` có session TTL 30 phút, không phải request mỗi giây; đồng hồ giây là local. Function render trang và proxy có thể phát sinh thêm, không chỉ time route.

Kết luận có điều kiện: phù hợp site cá nhân ít lượt truy cập nếu giữ engine phía client, không thêm polling/cloud job, có fallback thời tiết và kiểm usage. Chưa cần đổi gói trả phí hoặc thêm hạ tầng. Không có bằng chứng đủ để cam kết SLA/tải tối đa. Khi lượt mới tăng, chọn giảm biến forecast/tần suất và lượng JS trước; proxy cache chung là phương án riêng phải tính Vercel/Redis, không tự thêm vào phase này.

Nguồn chính thức đối chiếu ngày 02/12/2026: [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Neon](https://neon.com/pricing), [Redis](https://upstash.com/pricing/redis), [R2](https://developers.cloudflare.com/r2/pricing/), [Open-Meteo và cách tính API calls](https://open-meteo.com/en/pricing). Hướng kỹ thuật: [MDN Canvas optimization](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas), [RAF timestamp](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame), [Core Web Vitals](https://web.dev/articles/vitals).

## 8. Quyết định, dữ liệu và ranh giới

| Mã          | Các phương án                                           | Đề xuất cho lần triển khai                                                      |
| ----------- | ------------------------------------------------------- | ------------------------------------------------------------------------------- |
| D1 Renderer | Giữ Canvas2D / đổi Three/Lottie/video                   | Canvas2D, không dependency mới; tối ưu sau số đo, không cam kết bundle tăng 0KB |
| D2 Bố cục   | A không gian toàn trang có safe zone / B panorama riêng | A desktop đủ cao, B hoặc một cột khi thiếu chiều cao                            |
| D3 Mobile   | Cảnh sống / tĩnh / chỉ nền CSS                          | CSS hoặc poster nhẹ; không chạy full animation mặc định                         |
| D4 Motion   | 60 mọi máy / 30 mặc định + profile / tĩnh               | 30 mặc định, reduced-motion tĩnh, nút pause độc lập âm thanh                    |
| D5 Weather  | Simulation ghi đè dữ liệu / tách state                  | Tách dữ liệu thật, trạng thái nguồn và cảnh mô phỏng                            |
| D6 Audio    | Phát từ mọi tương tác / chỉ nút Phát                    | Phát rõ ràng; nhớ track/volume nếu có preference, không tự đánh thức audio      |

Các lựa chọn là đề xuất có thể duyệt cùng plan, không phải thay đổi đã thực hiện. Dependency mới: **không có**. Không thay model/API BE/RBAC, không cần migration hoặc `api:types` nếu chỉ sửa đúng phạm vi FE. Khi triển khai thật phát sinh thay contract thì bổ sung các bước sinh kiểu/test tương ứng.

Weather service nhận location enum đã có, không nhận URL tùy ý; không thêm khóa API vào browser. Persist chỉ dữ liệu công khai đã validate, schema version và timestamp; storage bị chặn vẫn dùng memory, lỗi nguồn không thay last-good bằng số mặc định giả. Request tải dữ liệu qua Client React Query → service; adapter API ngoài giữ CORS/timeout/signal, API nội bộ qua apiClient theo rule repo. Không đưa backend proxy riêng vào chỉ để phục vụ animation. Không có notification/webhook/file riêng tư mới.

## 9. Test và lộ trình nghiệm thu

| Phase         | Công việc                                                                    | Hoàn tất khi                                                                                        |
| ------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1 — Tính đúng | F01–F05, scene clock/lifecycle, trạng thái dữ liệu; giữ nét vẽ               | Resize/motion không hỏng; simulation và weather tách rõ; API lỗi có nhãn và last-good               |
| 2 — Hiệu năng | Tách dần helper, static cache, profile, lazy-load engine, cleanup âm thanh   | Trace production có trước/sau, mobile không tải chunk engine khi không dùng; budget pixel kiểm được |
| 3 — Hiển thị  | Safe zones, header/hero thấp, tablet/mobile, đồng bộ model sheet và đường đi | 1440×900, 1280×720, 768×1024, 375×812 không che chữ/nhãn; mọi pose chạm mặt đất đúng                |
| 4 — Kiểm lại  | Ma trận thời tiết/locale/motion/failure/audio, tài liệu                      | Chụp và xem ảnh, test đúng phạm vi, ghi phần chưa đo rõ ràng                                        |

Test đề xuất mới (chưa tạo/chưa chạy trong lượt lập plan):

- Vitest `frontend/tests/unit/home-scene-clock.test.ts`: cùng hành động ở 30/60/120Hz, pause/resume, delta quá lớn, không phụ thuộc số frame.
- `home-scene-lifecycle.test.tsx`: mount mobile → desktop, desktop → mobile → desktop; media giảm motion thay đổi tại runtime; visibility và unmount không còn callback/listener.
- `home-scene-layout.test.ts`: anchor/bbox/path và safe zone ở các kích thước; seeded state để tái hiện screenshot, không test ngẫu nhiên không ổn định.
- Mở rộng `home-weather-logic.test.tsx`: last-good/stale/fallback/source, đổi địa điểm nhanh/response muộn, cooldown refresh, TTL/refocus, signal, manual scene không biến thành storm alert; test offline/429/timeout bằng mock.
- `home-chill-audio.test.tsx`: phát/dừng/đổi track/mute/unmount, ctx.resume bị chặn, trạng thái UI khớp node; cleanup không tự dừng sau setIsPlaying.
- E2E đề xuất `frontend/tests/e2e/home-scene.spec.ts`: resize xuyên breakpoint, pause/reduced, chọn mode, reload/cache/failure, keyboard/aria, 12H/24H, vi/en, mobile điều khiển gọn; deterministic scene snapshot ở thời điểm định trước. Theo dõi đủ ≥2 chu kỳ 84 giây và kẻ trộm riêng khi nghiệm thu, không chỉ ảnh mới tải.
- Kiểm thật: Nắng/Tự động/Mưa nhẹ-vừa-to/Bão/Sương/Đêm × các viewport; themes phù hợp cảnh và light/dark hệ thống; hai địa điểm; bình minh/hoàng hôn, đổi tab ẩn/hiện, context lỗi, browser autoplay policy. Khách công khai là vai trò chính; xác nhận đăng nhập không kéo API admin vào Home.
- Chỉ chạy Prettier/ESLint các file sửa, `pnpm typecheck`, test Vitest/spec liên quan và `check-code-docs.py --files ...`. Đổi page/layout/config thì build production riêng không làm hỏng dev hiện tại. Không chạy full suite, full E2E hay thao tác Git.

Tài liệu cập nhật cùng lần code: `docs/modules/home/README.md`, plan này và bằng chứng trước/sau; common catalog nếu đổi common; external-api-inventory nếu đổi outbound. Không cần biến env mới, không đổi `.env.example`/deployment trừ khi phạm vi triển khai thực sự thay cấu hình. Nếu tách/di chuyển khoảng ≥10 file hoặc đổi kiến trúc lớn thì thực hiện graphify update theo rule; nếu công cụ thiếu ghi rõ chặn đó, không giả báo đã chạy.

Điều kiện giao: mọi F có trạng thái Đã sửa/Chưa sửa/Chưa kiểm và bằng chứng; không tuyên bố “60 FPS ổn định trên mọi máy” hoặc “free không giới hạn”.

## 10. Kết quả triển khai ngày 02/12/2026

Đã triển khai các sửa lỗi và tối ưu trên nhánh hiện tại. Đính chính theo người dùng: background bắt buộc phủ toàn viewport (phương án A), không tách thành dải panorama. Màn thấp cho phép nội dung cuộn trên background cố định. Giữ nét vẽ có sẵn, điều chỉnh tỷ lệ người/cây, mốc mặt đất và khoảng cách giữa thú cưng/nhà; không thay bằng bộ ảnh hoặc engine 3D mới.

| Finding | Kết quả                                                                                                     | Bằng chứng                                                                               |
| ------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| F01     | Đã sửa mount/unmount theo media query, resize container và một RAF                                          | `home-scene-lifecycle.test.ts`, E2E resize mobile ↔ desktop đạt                          |
| F02     | Đã sửa delta/timer/vận tốc theo thời gian, giới hạn render 30Hz                                             | `home-scene-clock.test.ts`: cùng chu kỳ 84 giây ở 30/60/120Hz                            |
| F03     | Đã sửa reduced-motion tĩnh và thay đổi runtime; hidden hủy RAF                                              | Unit lifecycle + E2E; probe sau khi bật reduced-motion có 0 lượt vẽ trong mẫu            |
| F04     | Đã tách dữ liệu quan trắc và mô phỏng, không cảnh báo giả khi chọn Bão                                      | Unit + E2E mô phỏng; số gió hiển thị là quan trắc, hệ số mô phỏng ghi riêng              |
| F05     | Đã thêm last-good, trạng thái cũ/số minh họa và thời điểm lấy                                               | Unit fetch thất bại lần đầu/làm mới + E2E nguồn lỗi giữ số 23°C                          |
| F06–F08 | Đã đổi layout, control h-10, Popover, breakpoint nav, palette đêm và vùng tránh chữ                         | Các ảnh sau bên dưới, không tràn ngang ở 375/768/1280/1440                               |
| F09     | Đã đưa anchor/scale vào scene-layout; scale người thống nhất giữa pose ngày/mưa/đêm, giữ phong cách hiện có | Ảnh ngày/đêm; chưa nghiệm thu nghệ thuật từng pose trong mọi nhánh kịch bản              |
| F10     | Đã tách hook/renderer/người/thú cưng/nhà, cache một texture nhà nhỏ; giảm mật độ mưa, trần pixel và quality | Source `lib/canvas/`, test ngân sách pixel; chưa cache toàn bộ cây/hồ vì còn chuyển động |
| F11     | Đã bỏ autoplay toàn cửa sổ, chặn start song song, stop voice cũ, cleanup khi unmount                        | `home-chill-audio.test.tsx`: play/pause/rerender/unmount/resume bị từ chối đạt           |
| F12     | Đã dùng query/service/signal, cache kiểm cấu trúc, refetch foreground 15 phút và cooldown refresh 30 giây   | `home-weather-logic.test.tsx`; E2E stale/cooldown đạt                                    |

Trace local còn phát hiện header tự prefetch bốn trang tiện ích qua RSC. Đã tắt prefetch trên navigation công khai; kiểm lại Network ghi nhận không có request `_rsc=` trong lượt mở Home được quan sát. Không thêm DB, Redis, QStash, R2, secret hoặc dependency.

### Kiểm tra đã hoàn tất

- **18/18 test hành vi Home đạt**: bốn file clock/lifecycle/weather/audio. [Kết quả JSON](home-scene-evidence/after/unit-results.json).
- **568/568 kiểm tra quy ước đạt** trong đúng năm file one-unit-per-file/module-structure/code-conventions/messages/theme-tokens; không chạy toàn suite. [Kết quả JSON](home-scene-evidence/after/conventions-results.json).
- **3/3 E2E đạt trong một lượt** trên local 3001: resize/pause/reduced, mô phỏng/stale, mobile/English. Nạp fixture cache public hợp lệ để không gọi nguồn ngoài khi bootstrap; lỗi nguồn là mock và được ghi rõ trong spec. Chạy spec bằng config kiểm riêng, không khởi động DB/E2E backend.
- ESLint các source/test đã sửa đạt; Prettier các file thay đổi đã định dạng, TypeScript `tsc --noEmit` đạt, check-code-docs các source sửa không còn thiếu khai báo tài liệu.
- Production build riêng `.next-home-check` hoàn tất cả compile/TypeScript/223 trang. Sau đó có sửa nhỏ về màu/header/spacer và chúng đã qua typecheck/E2E/UI thật. Các ảnh bàn giao là **Next dev trên 3001**, không gắn nhãn production. Include build tạm đã bỏ khỏi tsconfig, next-env đã sinh lại cho `.next`, server preview 3003 đã dừng; server dev 3001 giữ hoạt động.

### Ảnh sau và đo trên trình duyệt

- [Ngày 1440](home-scene-evidence/after/home-final-1440.png), [Đêm 1440](home-scene-evidence/after/home-final-night.png), [Popover đêm](home-scene-evidence/after/home-final-night-controls.png).
- [1280×720 đã cuộn tới cảnh](home-scene-evidence/after/home-final-1280-scrolled.png), [Tablet 768](home-scene-evidence/after/home-final-768.png), [Mobile 375](home-scene-evidence/after/home-final-375.png), [English](home-scene-evidence/after/home-final-en.png).
- [Mưa](home-scene-evidence/after/home-release-Mưa.png), [Bão](home-scene-evidence/after/home-release-Bão.png), [Sương](home-scene-evidence/after/home-release-Sương.png). Ảnh này chụp trước chỉnh cuối màu header/đêm, dùng làm bằng chứng lớp cảnh thời tiết.

Đã mở xem ảnh, sửa các lỗi nhìn thấy: nền đêm bị sáng do alpha của token, chữ logo/header tối trên nền tối, Popover không nhận palette của cảnh, khoảng chừa cho nav tablet. Ảnh full-page giữ thanh điều hướng fixed ở vị trí viewport lúc chụp; không coi vị trí giữa ảnh dài là lỗi layout. Khi kiểm cảnh dưới fold, cuộn tới cảnh trước khi chụp để tránh ảnh canvas ngoài viewport bị trình duyệt bỏ raster.

[Probe sau](home-scene-evidence/after/measurements.json) trên cùng máy trong môi trường dev/HMR: mẫu khoảng 2 giây ghi nhận 60/60/33/57/61 lượt vẽ cho Nắng/Mưa/Bão/Sương/Đêm; reduced-motion 0 lượt vẽ lặp. p95 callback khoảng 2,8/2,9/4,9/2,5/2,6ms. Bão có nhịp vẽ giảm trong mẫu; không công bố FPS ổn định hay dùng mẫu này để suy ra p75 production. Không so trực tiếp thành % tiết kiệm CPU vì diện tích cảnh, HMR và điều kiện máy đã thay đổi.

### Giới hạn còn lại

- Chưa đo GPU/pin trên điện thoại thật, Safari/iOS, p75 thực địa, traffic/quota thực trong dashboard cloud hoặc SLA. Chưa đưa ra ngưỡng người dùng tối đa.
- Probe có thử tiến thời gian bằng Playwright Clock nhưng ảnh một số bước chịu ảnh hưởng HMR/clock giả; **không dùng thử đó để đánh dấu đã nghiệm thu đủ hai chu kỳ hình ảnh 84 giây**. Tính đúng thời lượng được khóa bằng unit clock, các thao tác chính được khóa bằng E2E. Toàn bộ pose hiếm/kẻ trộm và nghiệm thu nghệ thuật chi tiết vẫn chưa kiểm hết.
- Graph đã được dùng để định vị source, nhưng chưa cập nhật sau tách renderer vì máy không có CLI/package graphify (`graphify` không có trên PATH, `python -m graphify` không có module). Không cài dependency mới chỉ để vượt kiểm này.

## 11. Sửa lại background toàn màn hình theo người dùng

Đã bỏ container `h-64` ở cuối luồng tài liệu. `WeatherCanvas` dùng `fixed inset-0 size-full`; wrapper cảnh cũng fixed, không chiếm chiều cao. Nội dung có z-index cao hơn và khoảng đệm đáy để giữ chỗ cho sân vườn. Giữ các sửa lifecycle, delta, reduced-motion, chất lượng, cache nhà, thời tiết và âm thanh.

Đã kiểm trực tiếp ở 1440×900 và 1280×720. E2E bổ sung kiểm bounding rect của canvas phải đúng `{ x: 0, y: 0, width: 1440, height: 900 }`, đồng thời vẫn kiểm resize/pause/reduced-motion; ca này đạt sau sửa. Ảnh hiện tại: [1440×900](home-scene-evidence/fullscreen/home-fullscreen-1440.png), [1280×720](home-scene-evidence/fullscreen/home-fullscreen-1280.png).

Số đo callback ở mục 10 thuộc phiên bản panorama, không đại diện cho chi phí renderer toàn viewport sau đính chính. Ngân sách 2 triệu pixel và DPR ≤1.5 vẫn áp dụng cho canvas toàn màn hình.
