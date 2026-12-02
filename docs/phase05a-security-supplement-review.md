# Phase 05A — SQL bổ sung để xem trước

**Chỉ là đề xuất, chưa được duyệt và chưa thực thi.**

Bản đầy đủ: `docs/phase05a-security-supplement.sql`.

## Phạm vi
- Thêm bảo vệ DELETE/TRUNCATE phòng ban, kể cả với `service_role`; tái sử dụng hàm chống xóa hiện có.
- Ghi nhật ký tạo/sửa phòng ban bằng hàm nhật ký hiện có, giữ trigger cập nhật thời gian.
- Thay chính sách ghi phòng ban `ALL` bằng INSERT và UPDATE dành riêng cho Admin hoạt động; không mở quyền cho Quản lý/nhân viên.
- Thu hẹp quyền đọc của Quản lý trên 7 bảng: `daily_sales`, `daily_activities`, `daily_submissions`, `pipeline_snapshots`, `opening_balances`, `kpi_weight_overrides`, `targets`.
- Thu hẹp quyền cập nhật `daily_submissions` và quyền quản lý `opening_balances`/`targets`; cả dòng trước và sau thay đổi phải thuộc phạm vi được phép. Không cấp quyền ghi mới.
- Thu hẹp quyền đọc giao mẫu KPI theo nhân viên/phòng ban; giữ cấu hình `all`/`job_title` thực sự dùng chung, không tính KPI hay thay dữ liệu lịch sử.

## Thứ tự dự kiến, chỉ sau khi được duyệt
1. Kiểm tra lại cấu hình thực tế và chuẩn bị tạm ngăn truy cập ứng dụng trong lúc áp dụng.
2. Áp dụng nguyên bản SQL 288 dòng đã duyệt có điều kiện.
3. Áp dụng bản bổ sung này, sử dụng `manager_can_read_profile()` do bản 288 dòng tạo ra.
4. Kiểm tra quyền, nhật ký, tài khoản hư cấu và thao tác đồng thời trước khi mở lại truy cập/triển khai giao diện.

Hai tệp có giao dịch riêng; **không phải một giao dịch nguyên tử chung**. Nếu bước 3 thất bại, không mở lại ứng dụng hoặc coi Phase 05A đã hoàn thành; xử lý nguyên nhân rồi kiểm tra lại. Không chạy bản 288 dòng riêng lẻ theo phê duyệt có điều kiện hiện tại. Bản bổ sung tự dừng nếu thiếu các hàm của bản 288 dòng, gặp chủ sở hữu/quyền không đúng, chính sách ngoài danh sách đã xem hoặc tên trigger bổ sung đã tồn tại.

## Kết quả thực tế
- Truy vấn chỉ đọc xác nhận phòng ban hiện chỉ có trigger cập nhật thời gian; hồ sơ/vai trò có nhật ký; các chính sách Quản lý không giới hạn phòng ban vẫn còn.
- Hàm chống xóa và nhật ký thuộc `postgres`; hàm nhật ký hỗ trợ `id` UUID và cấu trúc phòng ban hiện có.
- Đã kiểm tra cú pháp PostgreSQL: 21 câu lệnh và thân PL/pgSQL kiểm tra trước thực thi hợp lệ.
- Bản gốc vẫn đúng 288 dòng, không sửa đổi. Không chạy migration, tạo tài khoản, sửa giao diện, bật Lovable Cloud hay xuất bản.
- Chưa kiểm thử quyền bằng phiên đăng nhập thật, nhật ký sau ghi, Admin cuối cùng hoặc hai giao dịch đồng thời; kiểm tra cú pháp không thay thế kiểm thử thực tế.

## Giới hạn cần biết
- `service_role` vẫn vượt RLS đối với dữ liệu nghiệp vụ; chỉ dùng trên máy chủ tin cậy, không trong trình duyệt. Trigger phòng ban chặn xóa/truncate thông thường nhưng chủ sở hữu/superuser có thể sửa hoặc vô hiệu hóa trigger.
- Phạm vi Quản lý dựa vào phòng ban hiện tại của nhân viên theo hàm đã duyệt; khi nhân viên chuyển phòng ban, quyền đọc lịch sử theo nhân viên cũng chuyển theo. Không thêm mô hình phòng ban lịch sử.
- Các dòng giao mẫu KPI có trường phạm vi không nhất quán sẽ không hiển thị cho người không phải Admin; không tự sửa hoặc xóa các dòng đó.