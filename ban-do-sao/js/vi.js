/* Nhãn tiếng Việt và danh sách địa điểm có sẵn. */
window.ViLabels = {
  // Thứ tự theo vòng hoàng đạo, bắt đầu từ Bạch Dương (0°)
  signs: [
    { name: 'Bạch Dương', element: 'Hỏa', modality: 'Khởi xướng' },
    { name: 'Kim Ngưu', element: 'Thổ', modality: 'Cố định' },
    { name: 'Song Tử', element: 'Khí', modality: 'Biến đổi' },
    { name: 'Cự Giải', element: 'Thủy', modality: 'Khởi xướng' },
    { name: 'Sư Tử', element: 'Hỏa', modality: 'Cố định' },
    { name: 'Xử Nữ', element: 'Thổ', modality: 'Biến đổi' },
    { name: 'Thiên Bình', element: 'Khí', modality: 'Khởi xướng' },
    { name: 'Bọ Cạp', element: 'Thủy', modality: 'Cố định' },
    { name: 'Nhân Mã', element: 'Hỏa', modality: 'Biến đổi' },
    { name: 'Ma Kết', element: 'Thổ', modality: 'Khởi xướng' },
    { name: 'Bảo Bình', element: 'Khí', modality: 'Cố định' },
    { name: 'Song Ngư', element: 'Thủy', modality: 'Biến đổi' }
  ],
  points: {
    Sun: 'Mặt Trời',
    Moon: 'Mặt Trăng',
    Mercury: 'Sao Thủy',
    Venus: 'Sao Kim',
    Mars: 'Sao Hỏa',
    Jupiter: 'Sao Mộc',
    Saturn: 'Sao Thổ',
    Uranus: 'Thiên Vương',
    Neptune: 'Hải Vương',
    Pluto: 'Diêm Vương',
    NNode: 'Nút Bắc',
    SNode: 'Nút Nam',
    Lilith: 'Lilith (Hắc Nguyệt)',
    Fortune: 'Điểm May Mắn',
    As: 'AS (Cung mọc)',
    Mc: 'MC (Thiên đỉnh)'
  },
  aspects: {
    conjunction: 'Hợp',
    sextile: 'Lục hợp',
    square: 'Vuông',
    trine: 'Tam hợp',
    opposition: 'Đối'
  },
  houseSystems: {
    placidus: 'Placidus',
    porphyry: 'Porphyry'
  },
  // Thành phố có sẵn để dùng khi không có mạng hoặc dịch vụ tìm địa danh lỗi.
  // Toạ độ làm tròn đến ~1 km, đủ cho bản đồ sao.
  places: [
    { name: 'Hà Nội', lat: 21.0285, lon: 105.8542 },
    { name: 'TP. Hồ Chí Minh', lat: 10.8231, lon: 106.6297 },
    { name: 'Đà Nẵng', lat: 16.0544, lon: 108.2022 },
    { name: 'Hải Phòng', lat: 20.8449, lon: 106.6881 },
    { name: 'Cần Thơ', lat: 10.0452, lon: 105.7469 },
    { name: 'Nha Trang', lat: 12.2388, lon: 109.1967 },
    { name: 'Huế', lat: 16.4637, lon: 107.5909 },
    { name: 'Buôn Ma Thuột', lat: 12.6667, lon: 108.0383 },
    { name: 'Đà Lạt', lat: 11.9404, lon: 108.4583 },
    { name: 'Quy Nhơn', lat: 13.7829, lon: 109.2196 },
    { name: 'Vinh', lat: 18.6796, lon: 105.6813 },
    { name: 'Thanh Hóa', lat: 19.8067, lon: 105.7852 },
    { name: 'Biên Hòa', lat: 10.9574, lon: 106.8427 },
    { name: 'Vũng Tàu', lat: 10.3460, lon: 107.0843 },
    { name: 'Hạ Long', lat: 20.9599, lon: 107.0448 },
    { name: 'Nam Định', lat: 20.4388, lon: 106.1621 },
    { name: 'Thái Nguyên', lat: 21.5928, lon: 105.8442 },
    { name: 'Pleiku', lat: 13.9833, lon: 108.0000 },
    { name: 'Phan Thiết', lat: 10.9289, lon: 108.1021 },
    { name: 'Cà Mau', lat: 9.1769, lon: 105.1524 },
    { name: 'Long Xuyên', lat: 10.3864, lon: 105.4352 },
    { name: 'Mỹ Tho', lat: 10.3600, lon: 106.3600 },
    { name: 'Quảng Ngãi', lat: 15.1205, lon: 108.8044 },
    { name: 'Tuy Hòa', lat: 13.0955, lon: 109.3209 },
    { name: 'Đồng Hới', lat: 17.4689, lon: 106.6223 },
    { name: 'Lạng Sơn', lat: 21.8537, lon: 106.7610 },
    { name: 'Lào Cai', lat: 22.4809, lon: 103.9755 },
    { name: 'Điện Biên Phủ', lat: 21.3860, lon: 103.0230 }
  ].map(function (p) { p.tz = 'Asia/Ho_Chi_Minh'; return p })
}
