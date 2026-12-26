# Chế độ trình chiếu giảng bài — NTB DIGITAL

## Cách dùng
Mở QuizSlide từ Ngân hàng đề hoặc Toán chuyên đề. Trên máy chiếu chọn Toàn màn hình (F). Đề và các phương án/mệnh đề nằm bên trái; các nút A–D, Đ/S hoặc ô trả lời nằm riêng bên phải. Hình giữ tỷ lệ, bấm hình để phóng to. Mỗi câu mới luôn ẩn lời giải. Bấm S hoặc Lời giải để chuyển sang màn hình chữa bài; bấm lại để trở về đề. Câu trước/sau giữ nguyên, không làm mất câu trả lời. Nội dung quá dài trên màn hình thấp vẫn cuộn được, thay vì cắt bỏ dữ kiện hoặc thu chữ dưới mức đọc được.

## Chuẩn dữ liệu bổ sung cho người biên soạn
Giữ nguyên JSON hiện tại: nội dung, ảnh TikZ đã xuất, đáp án, lời giải đầy đủ, điểm và mã câu. Bổ sung tùy chọn `presentation` ngay trong đối tượng mỗi câu (không đổi schema bắt buộc):
```json
{
  "presentation": {
    "summary": "Tóm tắt giả thiết, dữ kiện và yêu cầu; không bỏ điều kiện xác định.",
    "keyIdea": "Nêu bước quyết định và vì sao chọn cách làm đó.",
    "steps": ["Bước chính 1", "Bước chính 2"],
    "conclusion": "Kết quả đúng và đơn vị/điều kiện nếu có."
  }
}
```
- Các trường là văn bản UTF-8, hỗ trợ công thức LaTeX trong $...$; JSON phải escape dấu gạch chéo đúng chuẩn.
- Không bắt buộc đủ 4 trường. Với bài dễ, dùng lời giải hiện có; với bài khó, ưu tiên keyIdea, 2–4 bước, conclusion.
- Ví dụ bài tối ưu: mô hình hóa, đặt biến và miền giá trị, lập đúng hàm mục tiêu là chìa khóa; bước khảo sát thường quy có thể tóm tắt, nhưng vẫn giữ nghiệm/giá trị tại biên và kết quả. Không tự ý thay dữ kiện hoặc bỏ lập luận cần thiết.
- Không thay lời giải đầy đủ bằng bản rút gọn. Nếu có bước trình chiếu, lời giải đầy đủ vẫn mở được tại “Xem lời giải đầy đủ”.
- Dữ liệu cũ không có trường mới vẫn chạy: hiển thị đề gốc và lời giải gốc, không tự suy diễn chìa khóa.
