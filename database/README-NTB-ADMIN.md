# Quản trị tài khoản WEBMRBINH – khu thí điểm Supabase

Địa chỉ quản trị: https://nguyenthanhbinhedu.online/app/quan-tri.html. Chỉ dùng tài khoản chủ đã kích hoạt. Supabase này không đồng bộ, không di chuyển và không ghi vào LMS cũ, Firebase, hoặc Google Sheets. QuizSlide và tám đề công khai giữ nguyên.

## Thao tác

- **Lần đầu:** Mở thư mời xác thực, tự đặt mật khẩu. Đăng nhập lại bằng email được mời. Không gửi mật khẩu qua tin nhắn.
- **Tạo lớp:** Nếu chưa có lớp, tạo tài khoản giáo viên và chọn tạo lớp mới; sau đó tạo tài khoản học sinh thuộc lớp đó.
- **Tạo từng người:** Điền họ tên, mã đang dùng hoặc email, vai trò và lớp. Nếu nhập cả mã và email, người dùng đăng nhập bằng mã; email là thông tin liên hệ. Tài khoản có mã không cần hộp thư.
- **Nhập lớp:** Chọn lớp, tải mẫu cột, dán dữ liệu từ Google Sheets/Excel hoặc dùng CSV/XLSX. Định dạng cột mã dưới dạng Văn bản trước khi dán hoặc xuất (ví dụ 00127). Kiểm tra danh sách xem trước và các dòng bị trùng. Không dùng cột mật khẩu cũ; dùng mật khẩu mới theo quy định.
- **Phát tài khoản:** Tải CSV thông tin mới tạo trước khi đóng trang. File xuất có mật khẩu, chỉ chuyển riêng từng học sinh; không đưa lên nhóm lớp hay Drive công khai, xóa sau khi phát. Không thể xem lại mật khẩu từ danh sách; quên thì đặt lại.
- **Khóa/mở khóa:** Thực hiện từ danh sách. Khi khóa, quyền đọc và nộp trong khu thí điểm bị chặn cả với phiên hiện có. Đặt lại mật khẩu không đổi UID.
- **Học sinh:** Vào `/app/thu-nghiem.html`, phần Supabase, đăng nhập bằng đúng mã hoặc email đã cấp. Đây không phải tài khoản LMS cũ.

## Triển khai/kiểm tra

- Chỉ triển khai `database/ntb_admin_dashboard.sql` **sau** hai migration pilot và phiên bản. `ntb_admin_dashboard_test.sql` chỉ chạy trên dự án thí điểm chưa gán chủ; thử bằng dữ liệu giả và rollback.
- Tắt tự đăng ký công khai. Đặt Site URL đúng trang quản trị để xử lý thư mời. Tạo/mời tài khoản Auth của chủ bằng Dashboard, gán profile admin và bind đúng UUID vào bảng singleton `ntb_private.admin_owner`. Không cho tự tạo chủ qua web. Không lưu địa chỉ email, UUID người thật hay mật khẩu trong repo.
- Triển khai `supabase/functions/ntb-admin/index.ts` vào riêng dự án thí điểm. Hàm kiểm tra Auth JWT thật và quyền owner phía máy chủ; cổng gateway không thay thế xác minh trong hàm. Trình duyệt chỉ dùng publishable key. Các RPC quản trị dữ liệu chỉ cấp quyền service role; RLS bảo vệ bảng private và các bảng đề/lớp. Không bật schema `ntb_private` trong Data API.
- Nhật ký lưu hành động/mã tài khoản/thời điểm, không lưu mật khẩu. Có cảnh báo nếu Auth đã xử lý nhưng chưa ghi được nhật ký. Không phát lại thao tác tạo nếu mất phản hồi; tra danh sách trước.
