# Dự án: Website học tiếng Anh trực tuyến
Stack: Next.js App Router + TypeScript + Tailwind + MongoDB Atlas (Mongoose) + JWT(jose) cookie httpOnly + bcryptjs + zod + ts-fsrs.
Vai trò: STUDENT, ADMIN. Giao diện tiếng Việt, code/comment tiếng Anh.
Phân hệ: tài khoản, học video/truyện có phụ đề song ngữ + tra từ 1-click, flashcard (deck + FSRS), bài học + trắc nghiệm (Band Score), dashboard/streak, admin CMS, AI Speaking (Gemini).

## Quy tắc
- Chỉ làm đúng việc được yêu cầu trong phiên này, không refactor ngoài phạm vi.
- Mongoose: kết nối cache trong global (src/lib/db.ts) vì chạy serverless; schema ở src/models/*; dùng .lean() khi chỉ đọc; chỉ select cột cần thiết.
- middleware.ts chạy Edge: CHỈ verify chữ ký JWT, không truy cập CSDL. Kiểm tra role/status trong route handler và server component.
- Mỗi API route phải kiểm tra đăng nhập/vai trò/quyền sở hữu và validate bằng zod.
- File lớn (video, audio, avatar) upload thẳng lên kho lưu trữ bằng signed URL, không đi qua API route.
- Không hard-code bí mật; dùng .env (đã có trong .gitignore). Cập nhật .env.example khi thêm biến.
- Giao diện responsive (mobile-first), có trạng thái loading và lỗi.
- Cuối mỗi tác vụ: chạy npm run build + npm run lint, báo kết quả ngắn gọn.
- Trả lời ngắn gọn; chỉ liệt kê file đã tạo/sửa.

## Tiến độ
(Cập nhật dòng này sau mỗi bước: Bước đã xong = 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23)
