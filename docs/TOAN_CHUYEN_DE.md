# WEBMRBINH · Gói Toán chuyên đề 6–12

Trang: `toan-chuyen-de.html`. Không dùng chung danh mục với Ngân hàng đề, không lưu kết quả luyện tập vào Firebase/LMS.

## Bàn giao một chuyên đề
1. Chỉ dùng nội dung tự biên soạn, có giấy phép phù hợp hoặc được phép sử dụng lại. Chuyển PDF sang LaTeX/JSON không tạo quyền công bố. Không gửi/tải PDF lên website; không chép nguyên văn tài liệu chưa rõ quyền.
2. Nộp file LaTeX nguồn để người phụ trách kiểm tra (không cần đăng lên web), file JSON UTF-8, hình PNG/JPG/WebP tự vẽ hoặc được phép sử dụng, thông tin ghi nguồn và quyền công bố. Tổ chức hình dưới `data/toan-chuyen-de/img/<ma-chuyen-de>/`.
3. Đặt JSON tại `data/toan-chuyen-de/<id>.json`. ID là chữ thường ASCII, số và gạch nối, không dấu, ví dụ `lop11-hinh-khong-gian`. ID câu dùng cùng quy tắc và không trùng trong chuyên đề.
4. Khi đã đối chiếu công thức, hình, đáp án và quyền sử dụng, thêm một dòng vào mảng `topics` trong `catalog.json`: `{"id":"lop11-hinh-khong-gian","grade":11,"title":"Hình học không gian","description":"Mô tả ngắn"}`. Không đưa bản nháp lên thư mục công khai, kể cả khi chưa có dòng trong danh mục. Một chuyên đề có thể công bố từng phần: giữ đủ 5 khóa, phần chưa có để mảng rỗng.
5. Xem trên máy tính và điện thoại, mở ít nhất một bài trên từng mục có dữ liệu. Lý thuyết/tự luận có trình chiếu từng mục; ba dạng khách quan mở bằng QuizSlide và chỉ chấm trên trình duyệt.

## Cấu trúc JSON v1
- Gốc: `schemaVersion: 1`, `id`, `grade` (số 6–12), `source: {"credit":"Thông tin ghi nguồn","rights":"original"}`, `sections`. `rights`: `original` (tự soạn), `licensed` (có giấy phép), `permission` (được phép). Ghi kèm điều kiện ghi công trong `credit` nếu có.
- `sections` có đúng luồng hiển thị: `ly-thuyet`, `tu-luan`, `trac-nghiem`, `dung-sai`, `tra-loi-ngan`. Mỗi mục là mảng.
- Mỗi phần/bài: `id`, `content`; có thể thêm `title`, `solution`. Nếu có hình, dùng `image: "img/<id>/<ten-hinh>.png"` và `imageAlt`. Chỉ dùng chuỗi văn bản UTF-8 và công thức TeX (`$...$` hoặc `$$...$$`), không dùng HTML. Nhớ nhân đôi dấu gạch chéo ngược trong chuỗi JSON, ví dụ `"$\\frac{a}{b}$"`.
- Trắc nghiệm: thêm `options` gồm 4 đối tượng `{"key":"A","content":"..."}` đến D và `answer: "A"` (hoặc B/C/D).
- Đúng/sai: thêm `statements` gồm 4 đối tượng `{"key":"a","content":"...","answer":true}` đến d; đáp án là boolean.
- Trả lời ngắn: thêm `answer` là **chuỗi** (ví dụ `"0"`), có thể thêm `acceptableAnswers` là mảng các chuỗi tương đương.
- Không ép số câu theo cấu trúc đề thi. Hạn chế trình bày bằng lệnh TeX thay đổi HTML; ảnh dùng trường `image`.

## Kiểm tra
`node --test tests/toan-chuyen-de.test.mjs`. Mẫu trong bài kiểm tra chỉ là dữ liệu giả lập kỹ thuật và không có trong danh mục công bố.
