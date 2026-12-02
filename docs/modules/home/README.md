# Module Home (chỉ FE)

Trang công khai của toannx.com: trang chủ, header công khai, trang lỗi và 404. Không có module BE tương ứng.

- FE: `frontend/src/modules/home/`

## Thành phần

| View                              | Vai trò                                             |
| --------------------------------- | --------------------------------------------------- |
| `HomeView`                        | Trang chủ `/vi`                                     |
| `NotFoundView`                    | 404 (một ngôn ngữ, không lặp tiền tố locale)        |
| `AppErrorView`, `GlobalErrorView` | Lỗi trong trang / lỗi toàn cục (`global-error.tsx`) |

Header công khai và các thành phần trang chủ nằm ở `components/`.

## Quy định

- Trang công khai không kiểm quyền; không import gì từ `manage-app`.
- Metadata qua `createPageMetadata` (`shares/lib/seo.ts`).
- Widget thời tiết: `useWeatherWidget` → `useCurrentWeather` (React Query) → `weatherService` → Open-Meteo từ trình duyệt, timeout 5 giây và truyền signal hủy. `WeatherStore` persist dữ liệu public 15 phút; cache được kiểm cấu trúc/chữ ký trước khi hydrate query. Lỗi làm mới giữ snapshot thành công trước đó; lần đầu lỗi có nhãn số minh họa, không giả dữ liệu thật.
- Hiệu ứng chọn thủ công và gió mô phỏng tách khỏi dữ liệu quan trắc. Giao diện luôn giữ số gió/nhiệt độ thật; chọn Bão không sinh cảnh báo nguồn. Làm mới thủ công có cooldown 30 giây; tab mở có refetch 15 phút và không polling nền.
- Khung cảnh chỉ mount từ 768px và tải renderer động. Canvas fixed phủ toàn viewport phía sau nội dung; sân vườn neo ở đáy màn hình; bộ vẽ thuần ở `lib/canvas/`, hook React chỉ quản lý vòng đời. Trần 30 frame/giây, delta theo timestamp, DPR ≤1.5 và tối đa 2 triệu pixel cho surface chính. Nhà được cache trong một surface nhỏ; profile Tiết kiệm giảm mật độ mưa.
- Nút dừng cảnh và chất lượng lưu trên thiết bị (`home_scene_paused`, `home_scene_quality`); reduced-motion vẽ tĩnh, tab ẩn dừng scheduling. Âm thanh chỉ khởi động sau nút Phát, không tự phát khi click/keydown ngoài trình phát; cleanup đóng AudioContext khi unmount.
- Chi tiết hành vi, fallback và giới hạn: [Cảnh và thời tiết Home](../../features/home-scene.md).
