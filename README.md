# trang-web-giao-duc-truc-tuyen

**Phòng thi trực tuyến** — trang web để giáo viên đăng đề, chuyên đề lý thuyết và bộ từ vựng; học sinh làm bài, ôn lý thuyết và học từ trực tiếp trên trang.

## Ngân hàng đề và Soạn đề
- Tab **Ngân hàng đề** (mọi người): duyệt đề theo thư mục, tìm theo tên, học sinh bấm vào là làm bài; thầy cô quản lý thư mục, chuyển, ẩn/mở, nhân bản, xóa đề ngay tại đây.
- Tab **Soạn đề** (thầy cô): chọn thư mục lưu, bắt đầu từ đề trống hoặc khung đề; đề lưu xong hiện ngay trong Ngân hàng đề.
- **Định dạng chữ**: khi gõ nội dung câu hỏi, phương án, bài đọc, ghi chú, giải thích, chuyên đề lý thuyết sẽ hiện thanh công cụ: in đậm, in nghiêng, gạch chân, cỡ chữ, canh trái/giữa/phải/đều, xuống dòng, xóa định dạng, có xem trước. Mã lưu: `**đậm**`, `*nghiêng*`, `__gạch chân__`, `[size=20]…[/size]`, `[center]…[/center]` (left/right/justify).

## Đề thi
- **Đề cuối học kì lớp 12 (format 2026)**: khung 40 câu, 50 phút, có phần đầu đề (tên kì thi, mã đề, môn, thời gian). Nhập file Word: giữ nguyên in đậm, in nghiêng, gạch chân của bản gốc; file có nhiều mã đề được tách thành từng đề riêng; đọc được đoạn văn đặt trong khung/bảng. Sau khi nhập, AI chuẩn hoá (điền đáp án, giải thích, chủ đề) nhưng không viết lại câu chữ.
- **Thư mục đề theo lớp**: sẵn thư mục Lớp 6 đến Lớp 12; trong mỗi lớp giáo viên thêm, đổi tên, xóa thư mục con (nhiều cấp), tạo đề ngay trong thư mục và chuyển đề giữa các thư mục. Xóa thư mục không xóa đề: đề và thư mục con được chuyển lên thư mục cha. Học sinh lọc đề theo lớp (tự chọn lớp theo ô “Lớp” của em).
- Soạn đề (trắc nghiệm, tìm lỗi sai, đúng/sai nhiều ý, trả lời ngắn, tự luận), dán đề có sẵn để nhận dạng tự động, hoặc nhờ AI soạn/chuyển đề.
- **Mẫu đề có sẵn**: THPT Quốc gia 2026 môn Tiếng Anh (40 câu, 50 phút, 6 phần theo cấu trúc Bộ GD&ĐT) và ĐGNL phần Tiếng Anh (câu 31–60, 5 phần).
- **AI đọc cấu trúc mọi dạng đề** (`js/aiimport.js`): khi tải file Word hoặc dán đề, AI tự nhận ra đầu đề, mã đề, các phần và lời dẫn, bài đọc dùng chung, từng câu (trắc nghiệm, đúng/sai, trả lời ngắn, tự luận, tìm lỗi sai), bảng đáp án, lời giải và ghi chú — không cần theo khuôn mẫu nào. AI chỉ chỉ ra vị trí; chữ hiển thị cho học sinh được lấy lại nguyên văn từ file nên giữ nguyên in đậm, in nghiêng, gạch chân. Dòng nào AI không xếp được sẽ chép vào ô Ghi chú để thầy cô xem lại. Sau đó AI giải và điền đáp án còn thiếu (cả đúng/sai và trả lời ngắn), có nhãn để giáo viên duyệt. Khi không dùng được AI, trang tự quay về cách nhận dạng theo mẫu bên dưới.
- **Từ vựng tự động theo từng đề**: sau khi nhập đề, AI đọc bài đọc, câu hỏi và phương án để tách từ và cụm từ cần học (từ khoá, collocation, cụm động từ, thành ngữ, từ cần đổi dạng), kèm loại từ, phiên âm, cấp độ, nghĩa theo ngữ cảnh, câu ví dụ chép từ chính đề và nguồn (câu/bài đọc). Thầy cô xem và bỏ bớt từ trong mục “Từ vựng của đề”; khi lưu, các từ thành bộ từ vựng gắn với đề (flashcard, mini test). Đề đã có bộ từ thì từ mới được thêm vào, không trùng. Có nút “AI tách từ & cụm từ cần học” cho cả đề soạn tay.
- **Nhận dạng theo mẫu** (khi không có AI), dạng đề ĐGNL: nhận phần/hướng dẫn, đoạn văn dùng chung (hiển thị song song với câu hỏi), câu tìm lỗi sai (gạch chân + (A)–(D)), bảng đáp án, bảng từ vựng (tạo luôn bộ flashcard) và ghi chú cuối đề. Câu chưa có đáp án có thể nhờ AI giải, giáo viên duyệt lại.
- Học sinh làm bài, nộp và xem điểm ngay; câu sai có giải thích và link tới chuyên đề lý thuyết liên quan.
- Giáo viên xem bài nộp, thống kê từng câu, sửa điểm, ghi lời phê.

## Lý thuyết
- Giáo viên soạn từng chuyên đề (Markdown đơn giản, có xem trước), nhập từ Word hoặc nhờ AI viết nháp; gắn chủ đề để liên kết với câu hỏi.
- Học sinh có mục lục, tìm kiếm, đánh dấu đã ôn, gợi ý “Nên ôn lại” theo các chủ đề hay sai.

## Từ vựng
- Bộ từ theo chủ đề: nhập tay, dán danh sách, nhập bảng từ Word, hoặc AI điền IPA/nghĩa/ví dụ.
- Flashcard lặp lại ngắt quãng (kiểu SM-2: Quên/Khó/Nhớ/Dễ), phát âm, chiều Anh→Việt / Việt→Anh.
- Mini test: chọn nghĩa, chọn từ, gõ từ, điền vào câu, nghe chọn từ, ghép cặp; từ sai được đưa lên đầu hàng ôn.

## Tiến bộ
- Lịch sử làm bài, biểu đồ điểm, mức thành thạo theo chủ đề, luyện lại câu sai, lộ trình 7 ngày do AI lập, tiến độ từ vựng.
- Giáo viên xem hồ sơ từng học sinh và cả lớp.

## Máy tính và điện thoại
- Máy tính: tiêu đề và các mục nằm trên một hàng; bài đọc đứng yên bên trái, câu hỏi bên phải.
- Điện thoại: các mục chuyển xuống thanh dưới cùng, có biểu tượng; khi làm bài, thanh này ẩn đi để tập trung.
- Thanh làm bài gọn một hàng: đồng hồ, nút "Đã làm x/n" mở bảng số câu (bấm để nhảy tới câu), Thoát, Nộp bài.
- Trên điện thoại, nút "Xem lại bài đọc" luôn ở gần câu hỏi, mở bài đọc trong khung trượt lên.
- Máy tính bảng: các mục cuộn ngang dưới tiêu đề.

## Cấu trúc
`index.html`, `css/app.css`, `js/core.js` (trạng thái, tiện ích, chấm điểm), `js/rtbar.js` (thanh định dạng), `js/import.js` (đọc Word), `js/aiimport.js` (AI đọc cấu trúc đề, tách từ vựng), `js/aicheck.js` (AI kiểm tra đáp án), `js/export.js` (tải file Word/Excel), `js/exams.js`, `js/folders.js`, `js/ui.js` (bảng câu hỏi, khung trượt trên điện thoại), `js/progress.js`, `js/theory.js`, `js/vocab.js`, `js/main.js`.

Trang chạy dưới dạng Claude artifact: lưu dữ liệu, nhận diện người dùng và gọi AI qua các capability `db`, `user`, `sample`. Đọc file Word dùng thư viện mammoth tải từ cdn.jsdelivr.net.
