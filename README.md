# RiverBot

Mô phỏng thuyền hai phao thu gom rác nổi trên sông. Phía trên là toàn cảnh dòng sông. Bên dưới là bảng điều khiển của dự án KHKT, với joystick, góc nhìn từ thuyền, băng tải và đèn LED.

## Mở mô phỏng

[Chạy RiverBot trên GitHub Pages](https://volongson633.github.io/riverbot/)

<a href="https://volongson633.github.io/riverbot/"><img src="RiverBot-QR.png" alt="Quét mã để mở mô phỏng RiverBot" width="235" height="235"></a>

[Tải mã QR dạng PNG](https://volongson633.github.io/riverbot/RiverBot-QR.png) · [Tải bản SVG để in](https://volongson633.github.io/riverbot/RiverBot-QR.svg)

## Cách lái thuyền

- Chọn **Bằng tay** rồi **Bật băng tải**. Kéo joystick hoặc dùng phím mũi tên để đưa mũi thuyền có băng tải về phía rác. Thả tay để dừng lái.
- Chọn **Tự động thu gom** để thuyền tìm và gom lần lượt 12 món rác.
- Khi rác rơi khỏi băng tải, ô **Trong thùng** hiện ra. Bấm vào ô này hoặc bộ đếm rác để xem từng món và số chai, lon, túi đã gom. Từ món thứ 7, bạn có thể xem riêng lớp trên và lớp dưới.
- Khi kết thúc, chọn **Xem thùng** để kiểm tra số rác đã thu trước khi bấm **Chạy lại**.
- Nhấn **DỪNG TẤT CẢ** hoặc phím cách để ngắt động cơ, băng tải và đèn. Chọn lại chế độ khi muốn tiếp tục.
- Dùng nút đặt lại ở góc trên bên phải dòng sông để bắt đầu lượt mới.

Khi nhìn từ mũi về đuôi thuyền, camera ở bên trái và thanh LED nằm trên trụ cam bên phải. Camera nhìn về phía mũi nên băng tải hiện ở góc dưới bên trái khung hình. Tấm pin mở 30° và chỉ ẩn trong góc nhìn cận cảnh của thùng.

Trình duyệt chạy mô phỏng ngay trên thiết bị. Vị trí rác trong cảnh được dùng để chọn mục tiêu. Camera, pin, lưu ảnh và chuyển động đều được mô phỏng. Trang không gửi lệnh tới ESP32. Ảnh chụp liên tục ở trong bộ nhớ của trang cho đến khi bạn tải lại hoặc đóng trang.

## Mở ngoại tuyến

Tải mã nguồn bằng **Code → Download ZIP**, giải nén và mở `index.html`. Máy có WebGL hiển thị mô hình 3D. Máy thiếu WebGL có thể chạy bản 2D.

Thư viện [Three.js](three-license.txt) và phông chữ [Be Vietnam Pro](fonts/LICENSE.txt) được lưu kèm trang web.
