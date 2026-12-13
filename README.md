# NTB DIGITAL — Hệ sinh thái WEBMRBINH (`nguyenthanhbinhedu.online`)

Bản đóng gói chính thức, tinh gọn gồm **6 mô-đun cốt lõi** không chồng chéo chức năng, đã kiểm tra 100% liên kết nội bộ và loại bỏ toàn bộ tệp thừa.

## Cấu trúc thư mục chính thức
- `index.html`: Trang chủ điều hướng 6 mô-đun (đặt LMS Lớp học Số ở vị trí #1)
- `CNAME`: Khai báo tên miền riêng `nguyenthanhbinhedu.online` cho GitHub Pages
- `lms.html`: Mô-đun 1 — LMS Lớp học Số v3 (bài giảng đa phần, thảo luận đính ảnh, kiểm tra nhanh)
- `DAYCD/MP.html` (+ `DAYCD/Data/`): Mô-đun 2 — EduBoard Pro v2 (bảng tương tác, lưu trực tiếp lên LMS)
- `quiz-slide/`: Mô-đun 3 — QuizSlide Engine v2 (trình chiếu trắc nghiệm, đồng hồ, bảng điểm nhóm)
- `nganhangde12.html`: Mô-đun 4 — Ngân hàng đề Toán THPT v2 (dùng chung kho đề `JSONDL/exams/`)
- `JSONDL/PTLTNTM.html` (+ `matrix_exams.json`, `master_keys.json`, `exams/`): Mô-đun 5 — Ma trận đề & Đặc tả
- `hoclieu.html`: Mô-đun 6 — Kho Học Liệu Số (phong cách TOANMATH, đăng bằng link, thống kê theo tác giả/tổ CM/thời gian)
- `LMS_Backend/Code.gs`: Mã nguồn Google Apps Script (dán vào Apps Script để đồng bộ LMS và Kho Học Liệu Số (`Resources`))

## Quy trình triển khai từ Laptop lên GitHub Pages

### Bước 1: Cập nhật Backend Google Apps Script (làm 1 lần)
1. Mở dự án Google Apps Script gắn với tệp `MATHHUB_LMS_Data`.
2. Mở tệp `LMS_Backend/Code.gs`, copy toàn bộ nội dung dán đè vào `Code.gs` trên Apps Script và nhấn **Lưu** (`Ctrl + S`).
3. Chọn **Triển khai > Quản lý các bản triển khai > biểu tượng bút chì (Chỉnh sửa) > Phiên bản: Phiên bản mới > Triển khai**.
4. Sao chép đường dẫn Web App (`https://script.google.com/macros/s/.../exec`) để dán vào mục Cài đặt kết nối trong `lms.html` và `hoclieu.html`.

### Bước 2: Đẩy mã nguồn từ Laptop lên GitHub
**Cách 1 — Dùng GitHub Desktop (khuyên dùng, trực quan, không cần gõ lệnh):**
1. Tải và cài đặt **GitHub Desktop**, đăng nhập tài khoản GitHub của thầy.
2. Chọn **File > Clone repository...** và clone kho mã nguồn đang gắn với tên miền `nguyenthanhbinhedu.online` về một thư mục trên laptop (ví dụ `D:\WEBMRBINH`).
3. Mở thư mục `D:\WEBMRBINH` bằng File Explorer: xóa toàn bộ các tệp/thư mục cũ bên trong (**chú ý GIỮ LẠI thư mục ẩn `.git`**).
4. Giải nén tệp `WEBMRBINH_nguyenthanhbinhedu_OFFICIAL_2026.zip` và chép toàn bộ nội dung bên trong vào thư mục `D:\WEBMRBINH`.
5. Quay lại **GitHub Desktop**: kiểm tra danh sách thay đổi ở cột trái, nhập dòng mô tả (ví dụ `Cap nhat ban chinh thuc WEBMRBINH 2026`), nhấn **Commit to main**, sau đó nhấn **Push origin**.

**Cách 2 — Dùng dòng lệnh Git (PowerShell / Terminal):**
```bash
git clone https://github.com/<ten-tai-khoan>/<ten-repo>.git WEBMRBINH
cd WEBMRBINH
# Xóa tệp cũ (giữ lại .git), chép toàn bộ nội dung giải nén từ file ZIP vào đây
git status
git add -A
git commit -m "Cap nhat ban chinh thuc WEBMRBINH 2026 - 8 mo-dun"
git push origin main
```

### Bước 3: Kiểm tra GitHub Pages & tên miền
1. Trên GitHub, mở kho mã nguồn > **Settings > Pages**.
2. Kiểm tra **Source**: `Deploy from a branch`, nhánh `main`, thư mục `/ (root)`.
3. Kiểm tra **Custom domain** hiển thị `nguyenthanhbinhedu.online` và đã tích **Enforce HTTPS**.
4. Đợi 1–2 phút, mở `https://nguyenthanhbinhedu.online` và nhấn `Ctrl + F5` để tải bản mới nhất.
