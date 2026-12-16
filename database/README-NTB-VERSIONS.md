# Phiên bản đề giao trên cơ sở dữ liệu thí điểm NTB

## Cài trên dự án thí điểm riêng

1. Xác nhận đúng dự án Supabase thí điểm. Môi trường mới chạy `ntb_pilot.sql` trước; môi trường đã có bản thí điểm **không chạy lại** tệp gốc.
2. Chạy `ntb_exam_versions.sql` đúng một lần. Đây là migration bổ sung, không xóa phiếu làm bài, không đổi mã đề giao, không thay đáp án hay thời gian của đề cũ. Các đề đã giao được xếp là phiên bản 1, mỗi đề có một mã nhóm phiên bản riêng.
3. Chạy `ntb_pilot_test.sql` và `ntb_exam_versions_test.sql` trong dự án kiểm thử để đối chiếu. Mỗi lượt tạo tài khoản và lớp giả trong giao dịch rồi hoàn tác. Không dùng người học hoặc điểm thật để chạy kiểm thử.

## Cách ứng dụng phân biệt phiên bản

- `ntb_assignments.id`: mã UUID của **một lần phát hành**; dùng mã này để mở đề, nộp bài, tra kết quả. Không mở “bản mới nhất” thay cho mã UUID trong liên kết cũ.
- `exam_family_id`: nhóm các lần phát hành thuộc cùng đề giao và lớp. `exam_version`: số phiên bản tăng dần trong nhóm. Hai lớp có thể cùng dùng một nguồn nhưng không chung nhóm phát hành.
- `source_exam_id`: mã công khai của đề nguồn, tùy chọn, ví dụ `DE01_12A1_HK1_12`. Không điền nội dung đề, địa chỉ riêng, khóa truy cập, hoặc mã phiên bản của lần giao. Số này tách biệt với phiên bản của JSON đề công khai.

Giáo viên/Quản trị viên được cấp quyền gọi `ntb_publish_exam_version` với năm tham số cũ (`p_class_id`, `p_title`, `p_questions`, `p_opens_at`, `p_closes_at`), và tùy chọn:

- **Giao lần đầu:** `p_source_exam_id` nếu có. Không truyền `p_previous_assignment_id`.
- **Giao phiên bản tiếp theo:** truyền `p_previous_assignment_id` là UUID của một bản phát hành trong **cùng lớp và cùng nguồn**. Nếu bỏ mã nguồn, hệ thống kế thừa mã gần nhất. Hệ thống không cho đổi sang một mã nguồn khác trong nhóm đã xác định.
- Kết quả RPC là UUID mới, lấy metadata bằng truy vấn `ntb_assignments` theo UUID. Học sinh chỉ nhận các phiên bản đã mở của lớp mình; buộc kiểm tra thời hạn nộp độc lập trên máy chủ. `ntb_submit_exam` và luồng xem điểm giữ nguyên. Không có trường đáp án hoặc lời giải trong payload học sinh.

Luồng cũ dùng `ntb_publish_exam` vẫn hoạt động, mỗi lượt tạo một nhóm mới với phiên bản 1. Không mở quyền ghi gián tiếp hoặc trực tiếp vào bảng đề, không cấu hình schema `ntb_private` vào Data API. Không sử dụng tài khoản, dữ liệu thật hay thay đổi hosting khi thử.
