# Ngày và giờ hệ thống

Mọi ngày mặc định, thời gian đếm, hạn dùng, bộ lọc và thống kê lấy **giờ server** và quy đổi theo
`DEFAULT_TIMEZONE = Asia/Ho_Chi_Minh` (UTC+7). Đồng hồ và múi giờ của thiết bị không quyết định giá trị nghiệp vụ.
Backend giữ timestamp UTC có timezone; API gửi ISO 8601.

## Nguồn thời gian

Server render truyền epoch bootstrap cho `AppProviders`. `useServerTimeSync` khởi tạo common `server-time.ts`
và làm mới qua `GET /api/time` khi mount, sau đó theo chu kỳ 30 phút. Endpoint không dùng DB.
Client neo mốc server vào `performance.now()` để đo khoảng đã trôi qua, không lấy `Date.now()` của thiết bị.
Request đồng thời được gộp; có timeout. Offline tiếp tục dùng mốc server đã biết. Client chưa có mốc server
thì báo chưa sẵn sàng, tuyệt đối không dự phòng về đồng hồ thiết bị hoặc offset cũ trong sessionStorage.

`getSyncedNow()` dùng cho instant, thời gian cache, kiểm hạn và timestamp. `useSystemNow()` cung cấp mốc server
cập nhật định kỳ cho phần đếm tương đối và trạng thái giao diện.

## Ngày thuần và ô nhập

- Ngày mặc định: `formatIsoDate(getSystemCalendarDate())`.
- Timestamp API sang ô datetime: `formatDateTimeLocal(getSystemCalendarDate(instant))`.
- Datetime nhập sang API: `parseSystemDateTime(value)` rồi `toISOString()` trên instant kết quả.
- Ngày người dùng tự chọn giữ nguyên `yyyy-MM-dd`; không dịch sang ngày khác chỉ vì timezone của thiết bị.

Date của `getSystemCalendarDate` là tọa độ lịch cho DatePicker/date-fns. Không gọi `toISOString()` trên Date
đại diện tọa độ lịch; phải chuyển qua `parseSystemDateTime`. Các parser/formatter trong `date-time-input.ts`
là adapter ô nhập, không cung cấp "bây giờ". Thời gian hiển thị dùng helper chuẩn tại `date-time-format.ts`.

## Kiểm hồi quy

Test không giả định runner ở UTC+7. Dùng cùng một instant server trên UTC, Việt Nam và Los Angeles; kiểm
biên 17:00 UTC, cuối năm và năm nhuận. Đặt đồng hồ thiết bị lệch nhiều năm vẫn phải nhận cùng ngày hệ thống.
Test quy ước chặn `Date.now()`, `Date()` và `new Date()` không đối số ở source client; module nguồn giờ
và endpoint server có kiểm riêng về bootstrap, gộp request, TTL, offline và nhánh chưa có mốc chuẩn.
