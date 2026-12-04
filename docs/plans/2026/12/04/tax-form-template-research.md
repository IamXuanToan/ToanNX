# Khảo sát mẫu thuế cho kho mẫu tài liệu

Ngày tra cứu: **04/12/2026**. Trạng thái: **Nghiên cứu phục vụ plan, chưa phải bộ mẫu pháp lý được kiểm chứng để phát hành**.

Plan chính: [Kho mẫu và xuất báo cáo](document-template-report-export-plan.md).

## 1. Kết luận phục vụ thiết kế

Mẫu theo năm là chưa đủ: cùng năm 2026 có các văn bản thay đổi mẫu, quy định chuyển tiếp và lộ trình hệ thống kê khai. Cần lưu **mã mẫu + căn cứ + phiên bản + kỳ tính thuế + đối tượng/phương pháp + cách nộp + trạng thái triển khai**, không tự chọn theo năm hiện tại hoặc tên nền tảng.

Đã tìm được nguồn chính thức có Thông tư 18/2026, Thông tư 50/2026 và Thông tư 89/2026, kèm bản đính chính ở trang văn bản. Thông tư 50 ban hành và có hiệu lực 13/05/2026; Thông tư 89 ban hành 30/06/2026, hiệu lực 01/07/2026. Cơ sở metadata: [Thông tư 50](https://vanban.chinhphu.vn/?docid=218092&pageid=27160&typegroupid=6), [Thông tư 89 và file đính chính](https://vanban.chinhphu.vn/?classid=1&docid=218974&orggroupid=4&pageid=27160).

Ngày hiệu lực văn bản không phải bằng chứng đủ để tự chuyển mọi hồ sơ điện tử sang mẫu mới. Trang thủ tục Cục Thuế có nội dung về việc tiếp tục sử dụng một số mẫu cũ trong giai đoạn chuyển tiếp. Trong lượt tra cứu, tìm kiếm đọc được nội dung này nhưng mở trực tiếp trang có lúc lỗi; vì vậy resolver phải giữ trạng thái `NEEDS_ROLLOUT_VERIFICATION`, không chốt cứng ngày chuyển mẫu cho mọi trường hợp. [Nguồn thủ tục Cục Thuế](https://gdt.mof.gov.vn/wps/portal/%21ut/p/z0/Jcq9DoIwFAXgV3HpSHpFaulIGPwhJjpAsAtpb4GipEgsxscXcDk538mhkpZUOvXpWuW7wal-9l3uq_SWpUVWAByOgsPpkrNrHiaQQEjPVLb9oP_X7jGOMqESB-frr6dla_xmhfME3qqaTQDRe4sElrR23Zda4YTeTjUBLQRo3ojAcIZB1HAe6FhFgQGzjcOG7ZDV9PWU9x_cDrdz/).

Các nhận định bên dưới chỉ xác lập danh mục và yêu cầu kiểm chứng, không chốt nghĩa vụ thuế/tỷ lệ/ngưỡng miễn thuế của người dùng. Source Finance hiện không có đủ phân loại doanh thu và khấu trừ theo sắc thuế để tự điền mọi chỉ tiêu.

## 2. Nguồn đã tra và chất lượng bằng chứng

| Mã | Nguồn chính thức | Đã xác nhận | Giới hạn |
| --- | --- | --- | --- |
| S1 | [Toàn văn giới thiệu TT18/2026](https://xaydungchinhsach.chinhphu.vn/thong-tu-18-2026-tt-btc-quy-dinh-ve-ho-so-thu-tuc-quan-ly-thue-voi-ho-ca-nhan-kinh-doanh-119260309174321852.htm) | Có các biểu mẫu cho hộ/cá nhân kinh doanh, trong đó 01/CNKD và 01/TKN-CNKD | Không dùng riêng TT18 để xác định mẫu mới nhất cuối năm |
| S2 | [TT50/2026](https://vanban.chinhphu.vn/?docid=218092&pageid=27160&typegroupid=6) | Sửa TT18, ban hành/hiệu lực 13/05/2026, có PDF ký | Cần đối chiếu từng mẫu thay thế, không coi là đổi toàn bộ danh mục |
| S3 | [VBHN24/2026](https://xaydungchinhsach.chinhphu.vn/van-ban-hop-nhat-24-2026-vbhn-tt-btc-ve-ho-so-thu-tuc-quan-ly-thue-119260814155824299.htm), [PDF hợp nhất 53 trang](https://xdcs.cdnchinhphu.vn/446259493575335936/2026/8/14/24-vbhn-btc-signed-178669777224871731503.pdf) | Hợp nhất biểu mẫu hộ/cá nhân kinh doanh; danh mục có 01/CNKD, 01/TKN-CNKD, 02/CNKD-TNCN-QTT và phụ lục | Văn bản hợp nhất không tự tạo hiệu lực mới; có thể chưa bao gồm đính chính sau ngày hợp nhất |
| S4 | [TT89/2026](https://vanban.chinhphu.vn/?classid=1&docid=218974&orggroupid=4&pageid=27160), [PDF gốc](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/89-btc.signed.pdf), [PDF đính chính](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/9/dinh-chinh-tt-89-2026-btc.signed.pdf) | Metadata và đường dẫn bản ký/đính chính xác nhận trên Cổng Chính phủ | Tool không mở được toàn bộ PDF gốc; chưa đọc sâu toàn bộ phụ lục. Phải tải/đọc khi chuẩn bị seed |
| S5 | [Cục Thuế thông tin đính chính](https://gdt.mof.gov.vn/wps/portal/%21ut/p/z1/vVNNc4IwFPwrXjgyeYYY8KjoAOJnFZRcnASp0paglSm1v77BcXrojNKO0-aSvMm-3c3HIoZWiEn-lm55keaSv6g6YnRtz3w79EMAK5j2wBuNzDDwegALE4WIIRbLYl_sULTdFI04l0UiCw2OfK3q8yyT8vi1WCcKkmcnDTBgqkGx43LbaGtgCEPwVkx0SATXiSkMnWMhdEpxUwgex4B5pbaP0w2KfoRe1tlnahuujA5c-oG0vaEVzidd6vfBCzp93J66hjMwzv036JeV3wridFxiDhWEOAAe6U7Grj1rgmdcADc8sG8i077qG81MSs0mtrxWDYASFKlTmFdtDghavqVJiQKZv2bqzee_vGQX6hTonQo36R0f_pYe30k_qPslKmTp0-HAOipJVXreC7T6hyjts8wyTqn-_OB-dMe6YwurXDxmajqVn06mmzA%21/dz/d5/L2dBISEvZ0FBIS9nQSEh/p0/IZ7_CQKCVKV008UPD0IMM7VUID00J4%3DCZ6_CQKCVKV008UPD0IMM7VUID00T7%3DMECTX%21QCPgdtQCAcontentQCPsa_gdtQCPsa_newsQCPsa_news_economyQCP2026QCPthangQCA9QCP3b3ba5c4-0eba-47b3-a2bb-6621bbacc02a%3D%3D/) | Có đính chính khoản 5 Điều 99, liên quan mã mẫu nhóm đại lý/môi giới | Không seed mã nhóm này từ tiêu đề bài báo; đối chiếu bản ký trước |
| S6 | [NĐ117/2025, bản ký Chính phủ](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/6/117-ndcp.signed.pdf) | Danh mục có 02/CNKD-TMĐT cho hộ/cá nhân; các mẫu khấu trừ/nộp thay của nền tảng là vai trò khác | Cần kiểm quan hệ với quy định/mẫu mới và rollout 2026 trước xuất hồ sơ chính thức |
| S7 | [Cổng DVC thủ tục 301342](https://vpcp.dichvucong.gov.vn/p/home/dvc-tthc-thu-tuc-hanh-chinh-chi-tiet.html?ma_thu_tuc=301342) | Có tên file DOCX mẫu 01/TKN-CNKD, 01/CNKD, 01/BK-STK, 01/BK-HTK | Trang hiển thị tên tệp, không suy ra đã tải được binary hoặc phiên bản mới nhất |
| S8 | [Cục Thuế thông báo HTKK 5.8.2 ngày 05/11/2026](https://gdt.gov.vn/wps/wcm/connect/gdt%2Bcontent/sa_gdt/htkk/info_sup_declare/a42f7b89-d840-451e-b25f-8165ed867a11) | Có thay đổi liên quan 02/KK-TNCN và các phụ lục giảm thuế gắn với 01/CNKD | Không ngoại suy rằng mọi biểu mẫu đã chuyển cùng đợt |
| S9 | [Cục Thuế thông báo HTKK 5.8.6 ngày 29/11/2026](https://gdt.gov.vn/wps/wcm/connect/gdt%2Bcontent/sa_gdt/htkk/info_sup_declare/d26a7bdf-eb55-48eb-9974-76c575cf6fad) | Nội dung đợt này nêu 05/QTT-TNCN | 05/QTT-TNCN của bên trả thu nhập, không dùng thay 02/QTT-TNCN cá nhân |
| S10 | [Cổng Chính phủ giới thiệu thay đổi TT89](https://xaydungchinhsach.chinhphu.vn/noi-dung-moi-tai-thong-tu-89-2026-tt-btc-giam-thu-tuc-rut-ngan-thoi-gian-tao-thuan-loi-cho-nguoi-nop-thue-119260812152419765.htm) | Phân biệt cá nhân trực tiếp khai, có thay đổi kỳ kê khai | Chưa đủ để mapping đầy đủ quyết toán tiền lương từng chỉ tiêu |

Không dùng nguồn sau 04/12/2026 để kết luận. Các trang được tìm có metadata thu thập khác ngày văn bản; khi seed phải lưu ngày ban hành/hiệu lực từ bản ký, không lấy ngày crawler làm ngày hiệu lực. Tra cứu có rủi ro bỏ sót văn bản/đợt rollout: **chưa chứng nhận danh mục đầy đủ tuyệt đối tại mốc yêu cầu**.

## 3. Danh mục bộ mẫu chuẩn bị khi triển khai

Các code nội bộ dưới là **đề xuất mới**, có thể đổi trước seed. Chúng không phải mã quyền/queryKey viết rải rác trong component. Mỗi bộ mẫu sau này có assets XLSX/DOCX/PDF riêng, schema chung và fixtures; bảng này chưa phải binary mẫu đã tạo.

| Mã nội bộ đề xuất | Mẫu/mục đích | Nguồn | Trạng thái seed đề xuất và cách điền |
| --- | --- | --- | --- |
| `income_summary_v1` | Báo cáo thu nhập nội bộ, tổng/tháng/nền tảng/chi tiết | Source Finance hiện tại | Ưu tiên triển khai đầu; đủ 3 định dạng, không nhãn mẫu cơ quan thuế |
| `income_platform_reconciliation_v1` | Bảng đối chiếu theo nền tảng/khấu trừ, gộp hoặc tách tệp | Source Finance hiện tại | Ưu tiên đầu; ghi rõ thực nhận/chưa rõ số tiền, không tự kết luận thuế phải nộp |
| `tax_business_01_cnkd_2026` | 01/CNKD — kê khai hộ/cá nhân kinh doanh | S1/S2/S3/S7, thay đổi phụ lục S8 | Có nhiều version cùng code mẫu theo văn bản; DRAFT đến khi xác minh bản gốc/kỳ/đối tượng; doanh thu và VAT/PIT còn thiếu nhập tay |
| `tax_business_01_tkn_cnkd_2026` | 01/TKN-CNKD — thông báo doanh thu/tờ khai năm | S2/S3/S4 | Tách version TT50 và TT89, chuyển tiếp chưa chốt; không auto chọn vì year=2026 |
| `tax_business_02_cnkd_tncn_qtt_2026` | 02/CNKD-TNCN-QTT — quyết toán nhóm cá nhân kinh doanh theo điều kiện của mẫu | S3/S4 | DRAFT; thiếu chi phí/phương pháp/thu nhập tính thuế/chứng cứ; UI hỏi rõ, không tự suy từ số ngân hàng |
| `tax_individual_02_kk_tncn_2026` | 02/KK-TNCN — cá nhân trực tiếp khai thuế tiền lương, tiền công | S4/S8/S10 | Bộ mẫu cho loại thu nhập khác Finance hiện tại; dùng input có cấu trúc/đối chiếu riêng, không trộn doanh thu sàn vào tiền lương |
| `tax_individual_02_qtt_tncn_2026` | 02/QTT-TNCN — quyết toán thu nhập tiền lương, tiền công của cá nhân | S4, cần đọc phụ lục đầy đủ | DRAFT nghiên cứu; không nhầm với quyết toán CNKD hoặc 05/QTT-TNCN của tổ chức |
| `tax_business_02_cnkd_tmdt_2025` | 02/CNKD-TMĐT — mẫu hộ/cá nhân kinh doanh trên nền tảng trong NĐ117 | S6 | Lưu cho kỳ cũ/chuyển tiếp; phải kiểm điều kiện tự khai thay vì đã bị khấu trừ/nộp thay trước đề xuất |
| `tax_business_01_bk_stk_2026` | 01/BK-STK — tài khoản/số hiệu ví | S3/S7 | Phụ lục tùy điều kiện, bảng nhập tay dạng text giữ số 0 đầu; không lấy token/kết nối ngân hàng làm số tài khoản |
| `tax_business_01_bk_htk_2026` | 01/BK-HTK — tồn kho/máy móc/thiết bị | S3/S7 | Mẫu tùy chọn, hệ thống chưa có dữ liệu kế toán tồn kho; không lấy Workspace thiết bị cá nhân làm tồn kho kinh doanh |

Không seed mặc định cho người cá nhân các mẫu của **tổ chức khai thay/nhà quản lý sàn** như 01/TCKT, 01/CNKD-TMĐT hoặc 05/QTT-TNCN chỉ vì tên gần giống. Các mẫu cho thuê bất động sản/đại lý/môi giới có thể bổ sung bằng cùng engine nhưng chưa ưu tiên trong phạm vi nguồn dữ liệu Finance hiện có. Mỗi nhóm có applicability riêng, không tạo một “mẫu thuế cá nhân chung” chứa hết mọi loại thu nhập.

## 4. Bảng trường đầu vào và nguồn dữ liệu

| Nhóm field | Có thể lấy/gợi ý từ hệ thống | Cần người dùng nhập/xác nhận |
| --- | --- | --- |
| Chủ thể | User.full_name/username làm gợi ý sau khi kiểm metadata thật khi code | Tên pháp lý, mã số thuế/số định danh, địa chỉ kê khai; username không tự thành tên trên tờ khai |
| Kỳ | Filter year/month và ngày server UTC+7 | Loại kỳ, quý, kỳ đầu/cuối, khai lần đầu/bổ sung, lần bổ sung; năm không tự theo giờ máy |
| Phạm vi | owner/subject, platform ID và nhãn snapshot | Đối tượng cư trú/kinh doanh, phương pháp thuế, nơi nộp, nguồn thu ngoài hệ thống |
| Báo cáo nội bộ | Thực nhận, khấu trừ chung, tháng/nền tảng, dòng đã rõ/chưa rõ | Xác nhận dữ liệu đã đối chiếu; bổ sung chứng cứ nếu dùng cho hồ sơ |
| Chỉ tiêu thuế | Chưa đủ dữ liệu pháp lý để tính tự động toàn bộ | Doanh thu chịu/tính thuế, VAT/PIT riêng, chi phí, giảm trừ, miễn/giảm, nộp thừa/hoàn, người phụ thuộc tùy mẫu |
| Ngày/chữ ký | Ngày ký gợi ý từ giờ server | Địa danh, ngày ký chấp nhận, họ tên người ký; không có ký số hoặc chữ ký viết tay tự sinh |

Không dùng công thức giả định gross-up đang có để chứng minh doanh thu khai thuế. Các chỉ tiêu mới không có dữ liệu phải có `source=USER` hoặc `SUGGESTED` cần xác nhận và lưu provenance. Giá trị bắt buộc không biết phải là null/thiếu, không mặc định 0 để xuất được.

## 5. Manifest và gói mẫu bàn giao ở giai đoạn triển khai

Đề xuất thư mục source mới `backend/app/system/document_templates/<code>/<version>/` (kiểm deploy bundle trước khi chốt), mỗi bộ gồm:

```text
manifest.json             # mã, version, type, applicability, nguồn, hash, format
fields.json               # schema có kiểu, required, source/resolver
bindings.xlsx.json        # named range/cell/table mappings
bindings.docx.json        # token/loop dataset allowlist
bindings.pdf.json         # page/mm/font/wrap/overflow mappings
template.xlsx
template.docx
template.pdf              # nền trắng chưa có PII; không giữ chữ ký số
fixtures/minimal.json
fixtures/long-values.json
fixtures/multi-platform.json
README.md                 # cách sửa mẫu, field nào phải nhập, giới hạn
LICENSES/                 # giấy phép font/thư viện/tài sản cần phân phối
```

Đây là **cấu trúc dự kiến**, chưa tạo trong lần plan. Có thể để tài sản nguồn dung lượng lớn ở kho phát hành được quản lý và nạp R2 bằng command, nhưng không fetch URL người dùng cung cấp. Seed metadata và asset là bước rõ ràng, không chạy download tùy ý trong migrate. Hash nguồn chính thức được ghi riêng với hash bản template đã gắn trường.

Quy trình cho mẫu năm mới: sao chép version → cập nhật file chính thức → so sánh chỉ tiêu đổi/thêm/xóa → sửa schema/binding ở cả 3 định dạng → nhập điều kiện áp dụng và chuyển tiếp → thử fixtures → xem từng trang → review nghiệp vụ → publish. Giữ version cũ và hồ sơ đã xuất. Không đổi code hệ thống chỉ vì thêm địa chỉ/người ký/trường custom; thêm resolver mới hoặc ý nghĩa chỉ tiêu mới thì phải có code adapter/test.

**Điều kiện hoàn thành bộ mẫu sẵn**, để tránh chỉ có tên trong DB: tải được source trống, file xuất đủ 3 định dạng; field required đã map; dữ liệu giả có golden output; hướng dẫn người dùng đủ; không PII thật; font tiếng Việt và khổ in đạt; nguồn/kỳ/đối tượng/rollout đã xác minh; record DB persisted và seed idempotent; trạng thái VERIFIED chỉ do người có quyền công bố hệ thống đặt sau kiểm chứng.

## 6. Các điểm chưa xác minh cần giữ thành gate

1. Chưa tải và đọc toàn bộ bản ký TT89 cùng mọi phụ lục, nên không khẳng định đã map chính xác mọi ô của 02/KK-TNCN/02/QTT-TNCN.
2. Chưa đóng gói và render DOCX/XLSX/PDF nào. Các mẫu dự kiến ở §3 không phải file gốc đã tải thành công.
3. Chưa xác minh riêng rollout eTax/HTKK cho mọi mẫu CNKD/tiền lương ở mọi kỳ tới 04/12/2026. Một thông báo HTKK không đủ chứng minh cho tất cả mẫu.
4. Chưa chốt điều kiện thực tế của người dùng: loại thu nhập, phương pháp, tình trạng khấu trừ/nộp thay, doanh thu ngoài hệ thống. UI sẽ hỏi theo mẫu thay vì mặc định áp dụng.
5. Chưa benchmark sandbox/OOXML/PDF trên môi trường Vercel thực tế; giới hạn trong plan là đề xuất cần chứng minh.

Những gate này không ngăn hoàn tất kế hoạch; chúng ngăn phát hành mẫu mang nhãn “đúng để nộp thuế” khi chưa có bằng chứng.
