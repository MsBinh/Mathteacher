# Bản phát hành 12A1 v1

- `JSONDL/releases/12a1/v1/`: bản chụp nội dung của 8 đề đã duyệt. Không chỉnh đè bản v1; khi có nguồn mới đã duyệt, tạo v2 và thêm mục vào danh sách phát hành. Giữ nguyên 46 tệp hình hiện có; hình cần sửa ở phiên bản sau phải có tên mới.
- QuizSlide: `/quiz-slide/slide.html?examId=DE01_12A1_HK1_12&version=1`. Mở trực tiếp trên máy/trình duyệt khác, không phụ thuộc vào dữ liệu đã lưu trên máy. Bản công khai chấm thử trên trình duyệt, không gửi điểm lên Firebase.
- LMS cá nhân: `/lms.html?examId=DE01_12A1_HK1_12&version=1`. Giáo viên đăng nhập, chọn lớp thật sự muốn giao, bấm **Tạo đề**, kiểm tra giờ làm và hạn nộp rồi mới phát hành. Link chỉ điền trước nội dung, không tạo đề/học sinh/kết quả khi mở. Cách chép JSON thủ công vẫn dùng được.
- Nếu không có bản yêu cầu, giao diện báo lỗi; không tự chuyển sang đề mẫu hoặc bản khác.
- 22 câu hiển thị trên QuizSlide, 34 ô làm bài ở LMS, 10 điểm. QuizSlide giữ thang điểm từng phần Đ/S của engine; LMS cộng 0,25 điểm/ý. Nội dung, hình, đáp án gốc giữ nguyên.
- Phần Supabase dùng dự án riêng đã cài SQL và tài khoản mẫu. Không đưa mật khẩu hay khóa service_role vào GitHub. Firebase, LMS Apps Script và tên miền hiện tại không đổi.

Khu thử Supabase cần cài cả bản SQL cơ sở và migration phiên bản lớp ([PR SQL](https://github.com/MsBinh/Mathteacher/pull/10)). Khi giao đề, chọn bộ đề mới hoặc chọn bản kế tiếp của bộ đề trong đúng lớp. Phiên bản lớp lưu riêng, không ghi đè bản cũ.
