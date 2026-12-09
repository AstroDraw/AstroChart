# Bản đồ sao (tiếng Việt)

Website lập bản đồ sao Tây phương (natal chart) bằng tiếng Việt, dựng trên thư viện AstroChart của repo này.
Đây là web tĩnh: mọi phép tính chạy trong trình duyệt, không có máy chủ và không gửi dữ liệu sinh đi đâu.

## Chạy thử

```bash
cd ban-do-sao
npm install
npm run sync-vendor   # chép dist/astrochart.js và astronomy-engine vào vendor/
npm start             # hoặc mở thư mục bằng bất kỳ máy chủ tĩnh nào
```

`vendor/` đã được commit sẵn, nên chỉ cần `npm run sync-vendor` khi bạn build lại thư viện AstroChart.

## Triển khai

Đưa nguyên thư mục `ban-do-sao/` (không cần `node_modules`) lên GitHub Pages, Netlify, Vercel hoặc Cloudflare Pages. Không có bước build.

## Cấu trúc

| Tệp | Vai trò |
| --- | --- |
| `js/calc.js` | Tính toán thuần: đổi giờ, vị trí hành tinh, AS/MC, nhà, Nút, Lilith, góc chiếu. Chạy được trên Node. |
| `js/vi.js` | Tên cung, hành tinh, góc chiếu bằng tiếng Việt và danh sách thành phố có sẵn |
| `js/app.js` | Form, vẽ bằng AstroChart, bảng số liệu, xuất SVG/PNG, liên kết chia sẻ |
| `test/` | Kiểm thử hồi quy với các ca vàng từ Swiss Ephemeris |

## Phạm vi và độ chính xác

- Hoàng đạo nhiệt đới, vị trí thật theo ngày, năm 1800 đến 2199.
- Hệ nhà: Placidus (mặc định) và Porphyry. Ở vĩ độ cực cao Placidus không xác định, trang tự chuyển sang Porphyry và báo cho người dùng. Chỉ hỗ trợ hệ nhà có MC là đỉnh nhà 10 vì AstroChart vẽ trục MC từ đỉnh nhà 10.
- Nút thật (osculating) hoặc Nút trung bình. Lilith là viễn điểm trung bình. Điểm May Mắn tính theo ngày/đêm.
- Chưa hỗ trợ Chiron, vì `astronomy-engine` không có quỹ đạo của Chiron.
- Trang chỉ tính vị trí, không kèm luận giải.

Đối chiếu với Swiss Ephemeris (chế độ Moshier) trên 300 ca ngẫu nhiên, năm 1900 đến 2060, nhiều vĩ độ:

| Đại lượng | Lệch tối đa |
| --- | --- |
| Mặt Trời, Mặt Trăng, hành tinh | dưới 0,01° |
| AS, MC, 12 đỉnh nhà Placidus và Porphyry | dưới 0,001° |
| Nút trung bình | dưới 0,006° |
| Nút thật | khoảng 0,01° |
| Lilith trung bình | khoảng 0,12° |

Sai số của Lilith dao động quanh 0, không lệch hệ thống. Swiss Ephemeris đưa thêm số hạng chu kỳ ngắn vào "viễn điểm trung bình", còn trang dùng công thức Meeus.

## Múi giờ

Giờ địa phương được đổi sang UTC bằng cơ sở dữ liệu múi giờ của trình duyệt (có cả lịch sử đổi giờ). Với người sinh ở Việt Nam trước 1975, giờ chính thức đã đổi nhiều lần và có thể khác nhau giữa các miền, nên trang hiển thị độ lệch UTC đang dùng và cho phép nhập độ lệch thủ công.

## Tìm địa danh

Ô tìm kiếm gọi API geocoding công khai của Open-Meteo (không cần khóa). Khi mất mạng hoặc dịch vụ lỗi, vẫn dùng được danh sách thành phố có sẵn hoặc nhập toạ độ thủ công.

## Kiểm thử

```bash
npm test
```

## Giấy phép

Mã của thư mục này theo giấy phép MIT của repo. `astronomy-engine` cũng theo MIT.
