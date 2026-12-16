# Cơ sở dữ liệu thí điểm NTB DIGITAL

**Chỉ dùng dự án Supabase thí điểm riêng.** Không kết nối Firebase của trường, không lấy danh sách học sinh thật, không đổi tên miền hoặc nền tảng hosting. Giữ LMS Apps Script hiện có độc lập. Bản này kiểm chứng một vòng thí điểm giao → nộp → xem kết quả; chưa phải kho câu hỏi đa lớp hoặc đồng bộ đăng nhập với LMS cũ.

## Khởi tạo

1. Mở SQL Editor của dự án Supabase **thí điểm** bằng tài khoản quản trị. Chạy toàn bộ `ntb_pilot.sql` một lần trên dự án mới. Không đưa `ntb_private` vào danh sách schema được Data API công khai.
2. Chạy `ntb_pilot_test.sql` trong SQL Editor của cùng dự án. Kịch bản kiểm tra danh tính và quyền bằng dữ liệu dùng một lần, rồi `rollback`. Nếu lỗi, không vận hành và chạy lại chỉ sau khi đã xác định nguyên nhân.
3. Vào **Authentication → Users**. Tạo một tài khoản mẫu giáo viên, một học sinh trong lớp và tùy chọn một học sinh ngoài lớp bằng email do thầy kiểm soát. Sao chép **User UID** từng tài khoản. Không commit UID, mật khẩu hoặc khóa bí mật vào GitHub.
4. Chạy đoạn sau trong SQL Editor sau khi thay toàn bộ UID giả bằng UID mẫu đã tạo:

```sql
insert into public.ntb_profiles(id,full_name,role) values
 ('<UID giáo viên>','Giáo viên mẫu','teacher'),
 ('<UID học sinh>','Học sinh mẫu','student');
with c as (
 insert into public.ntb_classes(name,teacher_id)
 values ('12A1 mẫu','<UID giáo viên>') returning id
)
insert into public.ntb_class_members(class_id,student_id)
select id,'<UID học sinh>'::uuid from c;
-- Tùy chọn: thêm hồ sơ student khác, không thêm vào ntb_class_members.
```

Chỉ dùng URL dự án và **publishable key** (hoặc khóa `anon` đời cũ) trong trình duyệt. Không dùng khóa bí mật hoặc service-role. Mẫu không có đăng ký mở hoặc người dùng tự chọn vai trò; quyền quản trị/giáo viên do chủ dự án cấu hình. Thử Google OAuth riêng khi cần; đăng nhập thí điểm không liên thông tài khoản Apps Script.

## Thao tác và nghiệm thu

- Giáo viên gửi `ntb_publish_exam` với lớp được phân công, thời gian mở/đóng và 34 dòng JSON: 12 `choice` (đáp án là chỉ số chuỗi 0–3), 16 `tf` (true/false dạng chuỗi), 6 `short`; thang điểm 0,25/0,25/0,5. Hàm khóa nội dung 34 dòng vào một bản đề giao, giữ khóa chấm riêng.
- Học sinh chỉ đọc đề đã mở của lớp mình. `ntb_submit_exam` nhận mã đề giao và một object ánh xạ mã ô → chuỗi trả lời. Nộp một lần, chấm bên máy chủ, trả UUID biên nhận; học sinh xem điểm cá nhân sau khi đóng hạn. Giáo viên xem điểm và câu trả lời lớp phụ trách.
- Dùng tài khoản ngoài lớp xác nhận không xem hoặc nộp được. Thử tài khoản học sinh sửa vai trò hoặc đọc đáp án: đều bị từ chối. Không dùng phiếu thật. Đóng hạn và xem chỉ đúng điểm cá nhân; đối chiếu trường hợp đạt 10 điểm và ít nhất một trường hợp sai đáp án/thời điểm.
- **Các đề 12A1 đã công khai chỉ dùng để nghiệm thu.** Cất đề kiểm tra thật chưa công bố và đáp án ngoài kho GitHub Pages/tệp công khai; chính sách Supabase không thể bảo vệ một bản khác đã phát hành. Không lưu đề kiểm tra hoặc bài nộp ngoại tuyến.

Xem [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [hàm PostgreSQL và quyền thực thi](https://supabase.com/docs/guides/database/functions), [khóa API](https://supabase.com/docs/guides/getting-started/api-keys).
