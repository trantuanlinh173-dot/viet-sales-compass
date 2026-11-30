# Phase 05A — Kết quả kiểm tra trước thực thi

## Trạng thái thực tế
- Migration 288 dòng **chưa thực thi**. Lần gọi trước bị hủy trước thực thi; kiểm tra hiện tại xác nhận chưa có `admin_save_employee()` và `manager_can_read_profile()`.
- Giữ nguyên bản SQL đã duyệt, 19 bảng và giao diện hiện có; chưa tạo tài khoản thử, chưa triển khai Phase 05B, chưa xuất bản.

## Các điều kiện chưa đạt
1. **Phòng ban:** chỉ có trigger cập nhật thời gian. Không có trigger chống xóa vĩnh viễn và không có trigger nhật ký. Tài khoản ứng dụng không có quyền xóa, nhưng `service_role` vẫn có quyền xóa: thiếu bảo vệ ở cấp bảng.
2. **Cô lập Quản lý:** quyền đọc `daily_sales`, `daily_activities`, `daily_submissions`, `pipeline_snapshots`, `targets`, `opening_balances`, `kpi_weight_overrides` hiện cho phép Quản lý truy cập mọi nhân viên, không đối chiếu phòng ban. Quyền cập nhật `daily_submissions` và quyền quản lý `targets`/`opening_balances` cũng chưa giới hạn phòng ban. Bản 288 dòng chỉ sửa hồ sơ và vai trò, không sửa các đường này.

## Kiểm tra đã đạt ở cấp cấu hình
- Ghi phòng ban: chính sách chỉ cho Admin đang hoạt động tạo/sửa; hàm `has_role()` kiểm tra hồ sơ hoạt động. Người dùng ẩn danh không có quyền bảng; Quản lý/nhân viên không có chính sách ghi phòng ban.
- Hồ sơ có trigger chống xóa, nhật ký và cập nhật thời gian; vai trò có nhật ký. Không phát hiện trigger ứng dụng trên `auth.users` trong truy vấn hiện tại.
- Các hàm kiểm tra vai trò và tài khoản thuộc `postgres`, tham chiếu bảng có schema đầy đủ. Người dùng ẩn danh không được gọi; người dùng đã đăng nhập được gọi. Hàm nhật ký chỉ chủ sở hữu được gọi trực tiếp, nhưng trigger vẫn có thể thực thi.
- `anon`/`authenticated` không vượt qua kiểm soát dòng và không được tạo đối tượng trong schema `public`; `service_role` vượt qua kiểm soát dòng nên chỉ được dùng trên máy chủ.
- Có đúng **1 Admin hoạt động** và **19 bảng**.

## Phạm vi sửa tối thiểu cần duyệt
- Thêm trigger chống xóa phòng ban bằng `prevent_hard_delete()` hiện có; thêm trigger nhật ký tạo/sửa bằng `audit_trigger_fn()` hiện có. Thu hồi quyền xóa phòng ban của các vai trò ứng dụng và `service_role`; giữ tạo/sửa được phân quyền hiện tại.
- Sau bản 288 dòng, dùng `manager_can_read_profile(employee_id)` để thay điều kiện Quản lý không giới hạn trong các chính sách đọc/ghi nêu trên, giữ quyền chính chủ và Admin hoạt động. Kiểm tra cả dữ liệu cũ và mới khi chuyển nhân viên/phòng ban để không chuyển bản ghi sang phòng ban ngoài quyền.
- Rà soát riêng quyền đọc cấu hình giao KPI có gắn nhân viên/phòng ban; chỉ thu hẹp các dòng riêng theo phạm vi người đọc, giữ cấu hình thực sự dùng chung. Không triển khai tính KPI.
- Không viết lại bản 288 dòng; đặt phần sửa bổ sung trong migration riêng và kiểm tra lại điều kiện trước khi thực thi.

## Chưa được kiểm chứng
Chưa chạy kiểm thử bằng phiên đăng nhập thật, tạo tài khoản, cập nhật nguyên tử, Admin cuối cùng, xóa dây chuyền Auth hay hai giao dịch đồng thời. Kiểm tra cấu hình không thay thế các kiểm thử này. Giao diện quản lý nhân sự/phòng ban/vai trò vẫn chờ xử lý điều kiện bảo mật và phê duyệt phần sửa bổ sung.