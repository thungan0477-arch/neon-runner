# NEON RUNNER — Multiplayer

Website game đua vượt chướng ngại vật, có phòng chơi và đồng bộ người chơi bằng Socket.IO.

## Chạy trên máy tính

Yêu cầu Node.js 20 trở lên.

```bash
npm install
npm start
```

Mở http://localhost:3000 trên trình duyệt. Để thử multiplayer trên cùng máy, mở hai cửa sổ trình duyệt hoặc hai thiết bị cùng mạng (dùng IP LAN của máy chạy server).

## Đưa game lên Internet để chia sẻ

Một cách triển khai đơn giản là Render:

1. Tạo repository GitHub mới và tải toàn bộ thư mục dự án này lên.
2. Đăng nhập Render, chọn **New → Web Service**, kết nối repository.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Deploy và chờ dịch vụ chạy.
6. Render sẽ cấp URL dạng `https://ten-dich-vu.onrender.com`. Gửi URL này cho bạn bè.
7. Người tạo phòng nhấn **Tạo phòng mới**, sau đó gửi link có mã phòng cho mọi người.

Có thể triển khai trên Railway, Fly.io hoặc VPS Node.js tương tự. Dịch vụ cần hỗ trợ WebSocket.

## Ghi chú kỹ thuật / giới hạn hiện tại

- Đây là game multiplayer thời gian thực dạng prototype: Socket.IO đồng bộ trạng thái và bảng xếp hạng trong phòng.
- “Không giới hạn” không thể bảo đảm trên một máy chủ đơn. Sức chứa phụ thuộc CPU, RAM, băng thông, giới hạn dịch vụ và tần suất cập nhật. Khi mở rộng, cần Redis adapter, phân vùng phòng, rate limiting và kiểm thử tải.
- Dữ liệu phòng đang lưu trong RAM; restart server sẽ xóa phòng.
- Đường đua hiện dùng canvas 2D phối cảnh neon (phong cách giả lập 3D), chưa phải mô hình 3D WebGL.
- Bản này chưa có tài khoản, chống gian lận phía server, lưu lịch sử lâu dài hoặc voice chat.
- Chỉ nên dùng cho nhóm bạn thử nghiệm. Trước khi mở công khai, hãy bổ sung xác thực, giới hạn tốc độ sự kiện, kiểm tra điểm số phía server và chính sách quyền riêng tư.
