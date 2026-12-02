# Cảnh vườn và thời tiết trang Home

Trang `/vi` và `/en` hiển thị đồng hồ, thời tiết, âm thanh tổng hợp và cảnh vườn Canvas 2D. Khách không cần đăng nhập; không thêm quyền, DB, cron, Redis, R2 hoặc API backend cho animation.

## Dữ liệu thật và mô phỏng

`WeatherWidget` dùng `useWeatherWidget` → `useCurrentWeather` → `weatherService`. Query theo địa điểm, cache public 15 phút trong React Query và localStorage, kiểm cấu trúc/chữ ký/timestamp khi đọc. Signal query gộp timeout 5 giây để hủy request khi không còn caller. Số liệu gió và điều kiện thời tiết không đổi khi người dùng chọn một cảnh mô phỏng.

Các trạng thái nguồn được hiển thị rõ: đang tải, snapshot mới nhất, dữ liệu cũ khi lỗi/hết TTL và số minh họa khi chưa có lần tải thành công. Refetch thất bại không xóa snapshot tốt trước đó. Nút làm mới có cooldown 30 giây; refetch định kỳ 15 phút chỉ khi tab hoạt động. Không cam kết SLA cho API thời tiết miễn phí.

Nút Khung cảnh mở Popover dùng được bằng bàn phím/mobile, gồm Tự động, Mưa, Bão, Nắng, Sương, Đêm, cường độ mưa và hệ số gió. “Mô phỏng” là trạng thái hiển thị riêng; cảnh báo nguồn chỉ dựa trên snapshot quan trắc.

## Renderer và bố cục

`HomeHero` tải động `WeatherCanvas` khi media query từ 768px khớp. `useWeatherCanvas` giữ snapshot props mới nhất, khởi tạo/hủy renderer khi mode/chất lượng đổi, giữ pose khi nhiệt độ/gió mới về. Renderer thuần trong `lib/canvas/weather-scene.ts`; người (`angler.ts`), thú cưng (`pets.ts`) và nhà (`cottage.ts`) tách thành module vẽ. Các helper đồi, vườn, chim/bướm và kịch bản sẵn có được tái sử dụng.

Canvas Home dùng fixed inset-0 phủ toàn viewport, phía sau nội dung; không tách thành dải panorama ở cuối trang. Bầu trời và thời tiết phủ màn hình, sân vườn/nhân vật neo ở đáy viewport. Khi chiều cao không đủ thì nội dung cuộn phía trên background cố định. Navigation desktop từ `lg`; dưới đó dùng thanh đáy. Trang tiện ích dùng cùng renderer cũng chỉ mount ở desktop/tablet.

Link trong header/navigation công khai tắt prefetch để không tải trước bốn trang tiện ích/RSC khi khách chỉ mở Home. Các trang con chỉ tải khi người dùng thực sự điều hướng, tránh request và function CPU không cần thiết trên gói miễn phí.

Simulation dùng delta giây từ timestamp RAF, clamp 50ms khi main thread treo. Vận tốc hạt cũ quy đổi theo delta, không cộng cố định 0.016/frame. Render tối đa 30 lần/giây; DPR ≤1.5, surface chính ≤2 triệu pixel. Chỉ cache nhà trong texture 240×260 CSS px để không nhân surface toàn màn hình. Tiết kiệm giảm DPR/mật độ mưa, không đổi tốc độ sinh hoạt.

Tạm dừng giữ cảnh tại pose hiện tại và ngừng scheduling; reduced-motion là cảnh tĩnh và theo dõi thay đổi hệ điều hành ngay khi đang mở trang. Ẩn tab hủy RAF, quay lại bỏ thời gian ẩn. Resize theo container và tính lại DPR. Không có context 2D thì giữ nền CSS cùng widget.

## Âm thanh

Web Audio tổng hợp nội bộ bốn track, không tải file âm thanh ngoài. Chỉ nút Phát được phép khởi động; UI báo phát sau khi `AudioContext.resume()` thành công. Dừng/đổi track quản lý node/timer riêng; unmount đóng context. Không có side effect tự phát từ pointerdown hoặc keydown toàn cửa sổ. Âm lượng và mute giữ preference sẵn có trên thiết bị.

## Kiểm chứng

Test liên quan: `home-scene-clock.test.ts`, `home-scene-lifecycle.test.ts`, `home-weather-logic.test.tsx`, `home-chill-audio.test.tsx`, `home-scene.spec.ts`. Test API ngoài dùng mock để không tiêu quota hoặc phụ thuộc mạng. Khi kiểm hiệu năng ghi rõ dev/production, thiết bị và cách đo; số RAF/callback không thay phép đo GPU/pin hoặc Core Web Vitals p75.
