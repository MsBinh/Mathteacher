# Thí điểm NTB DIGITAL – 8 đề 12A1

- Điểm vào: `/app/thu-nghiem.html`. Trang chính, QuizSlide, LMS Apps Script và tên miền hiện tại không đổi.
- Dùng dữ liệu công khai Đề 01–08 đã có trong `JSONDL/JSON_20DE_12A1_2026`. Không xuất bản thêm đề, không ghi đè `matrix_exams.json`, không dùng hồ sơ học sinh hoặc điểm thật.
- Ma trận: chọn đề 12A1 → **Mở bằng QuizSlide**. Lối vào này dùng đúng tệp JSON có hình, đề, đáp án và lời giải; bỏ lớp ghép đáp án cũ từ `master_keys.json` đối với 8 đề này. Ngân hàng đề giữ nút **Chép JSON sang LMS**.
- Tại trang thử: chọn đề → **Chạy thử giao và nộp bài** → vào vai học sinh mẫu → nộp → xem kết quả dưới vai giáo viên. Đây là mô phỏng trong bộ nhớ; tải lại trang là mất phiên thử. Không ghi điểm vào LMS cũ.
- Có 22 câu và 34 ô trả lời. Trắc nghiệm 0,25/câu, ngắn 0,5/câu. LMS cộng 0,25 cho mỗi ý Đ/S, trong khi QuizSlide giữ thang Đ/S của engine (0; 0,1; 0,25; 0,5; 1). Không so hai điểm giữa hai engine nếu chưa thống nhất cách chấm.
- Ngoại tuyến: bấm **Lưu 8 đề công khai để mở ngoại tuyến** khi có mạng. Chế độ ngoại tuyến chỉ gồm trang thử, đề đã công bố và hình. Không cache tài khoản, dữ liệu lớp, bài nộp hoặc điểm. Cần mạng cho QuizSlide riêng, đồng bộ và kết nối Supabase. Ngoại tuyến có thể hiện LaTeX dạng chữ nếu thư viện bên ngoài chưa tải.
- Supabase tùy chọn: chỉ dùng một dự án **riêng** đã cài migration và có ba tài khoản mẫu được cấp vai trò từ máy chủ. Trình duyệt chỉ nhận URL, khóa publishable và phiên đăng nhập trong bộ nhớ. Không đăng ký tự do; không đưa khóa máy chủ vào repo. Tab thử không lấy dữ liệu hay tài khoản từ WEBTTS hoặc LMS cũ.
- Luồng Supabase sau cấu hình: giáo viên đăng nhập → chọn đề đã công bố và lớp mẫu → giao; học sinh mẫu đăng nhập riêng → làm và nộp, nhận mã; giáo viên đọc điểm lớp. Học sinh xem điểm của mình sau khi đề đóng. Chưa đổi máy chủ hoặc tên miền; chưa chuyển dữ liệu thật.
