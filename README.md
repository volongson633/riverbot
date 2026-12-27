# RiverBot

Mô phỏng thuyền hai phao thu gom rác nổi trên sông. Phía trên là toàn cảnh dòng sông. Bên dưới là bảng điều khiển của dự án KHKT, với joystick, góc nhìn từ thuyền, băng tải và đèn LED.

## Chạy thử

- Chọn **Bằng tay** rồi **Bật băng tải**. Kéo joystick hoặc dùng phím mũi tên để đưa mũi thuyền có băng tải về phía rác. Thả tay để dừng lái.
- Chọn **Tự động thu gom** để thuyền tìm và gom lần lượt 12 món rác.
- Nhấn **DỪNG TẤT CẢ** hoặc phím cách để ngắt động cơ, băng tải và đèn. Chọn lại chế độ khi muốn tiếp tục.
- Dùng nút đặt lại ở góc trên bên phải dòng sông để bắt đầu lượt mới.

Trình duyệt chạy mô phỏng ngay trên thiết bị. Vị trí rác trong cảnh được dùng để chọn mục tiêu. Camera, pin, lưu ảnh và chuyển động đều được mô phỏng. Trang không gửi lệnh tới ESP32. Ảnh chụp liên tục ở trong bộ nhớ của trang cho đến khi bạn tải lại hoặc đóng trang.

## Mở ngoại tuyến

Tải mã nguồn bằng **Code → Download ZIP**, giải nén và mở `index.html`. Máy có WebGL hiển thị mô hình 3D. Máy thiếu WebGL có thể chạy bản 2D.

Thư viện [Three.js](three-license.txt) và phông chữ [Be Vietnam Pro](fonts/LICENSE.txt) được lưu kèm trang web.
