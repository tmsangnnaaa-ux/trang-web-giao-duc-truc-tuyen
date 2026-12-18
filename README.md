# trang-web-giao-duc-truc-tuyen

**Phòng thi trực tuyến** — trang web một tệp (`index.html`) để giáo viên đăng đề và học sinh làm bài trực tiếp trên trang.

- Giáo viên: soạn đề (trắc nghiệm, đúng/sai nhiều ý, trả lời ngắn, tự luận), dán đề có sẵn để nhận dạng tự động, hoặc nhờ AI soạn/chuyển đề.
- Học sinh: làm bài, nộp và xem điểm ngay; AI gợi ý đúng/sai và chữa lỗi.
- Giáo viên xem bài nộp, thống kê tỉ lệ đúng từng câu, sửa điểm và ghi lời phê.
- Theo dõi tiến bộ cá nhân: lưu lịch sử mọi lần làm bài, biểu đồ điểm theo thời gian, mức thành thạo theo chủ đề/kỹ năng, mục tiêu điểm, luyện lại câu sai, lộ trình ôn tập 7 ngày do AI lập.
- Giáo viên có hồ sơ học tập từng học sinh và cả lớp, cảnh báo em cần quan tâm, lời dặn riêng cho từng em.

Trang chạy dưới dạng Claude artifact: lưu dữ liệu, nhận diện người dùng và gọi AI qua các capability `db`, `user`, `sample` của nền tảng. Mở tệp trực tiếp trong trình duyệt thì chỉ ở chế độ xem thử (không lưu dữ liệu).
