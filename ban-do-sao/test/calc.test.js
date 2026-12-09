// Kiểm thử hồi quy cho js/calc.js. Chạy: npm test
// Các ca vàng (golden.json) lấy từ Swiss Ephemeris (chế độ Moshier), giờ nhập là UT.
const test = require('node:test')
const assert = require('node:assert/strict')
const C = require('../js/calc.js')
const golden = require('./golden.json')

const TOL = { planet: 0.02, node: 0.03, lilith: 0.15, cusp: 0.01 }

const utcDate = (c) => new Date(Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute))
const label = (c) => `${c.year}-${c.month}-${c.day} ${c.hour}:${c.minute} (${c.lat}, ${c.lon})`

test('vị trí Mặt Trời, Mặt Trăng và hành tinh khớp Swiss Ephemeris', () => {
  golden.forEach((c) => {
    Object.keys(c.planets).forEach((k) => {
      const err = Math.abs(C.angleDiff(C.eclipticLongitude(k, utcDate(c)), c.planets[k]))
      assert.ok(err < TOL.planet, `${k} lệch ${err.toFixed(4)}° tại ${label(c)}`)
    })
  })
})

test('nghịch hành khớp Swiss Ephemeris', () => {
  golden.forEach((c) => {
    Object.keys(c.retrograde).forEach((k) => {
      assert.equal(C.longitudeSpeed(k, utcDate(c)) < 0, c.retrograde[k], `${k} tại ${label(c)}`)
    })
  })
})

test('Nút Bắc thật/trung bình và Lilith trung bình', () => {
  golden.forEach((c) => {
    const d = utcDate(c)
    assert.ok(Math.abs(C.angleDiff(C.trueNode(d), c.trueNode)) < TOL.node, 'trueNode ' + label(c))
    assert.ok(Math.abs(C.angleDiff(C.meanNode(d), c.meanNode)) < TOL.node, 'meanNode ' + label(c))
    assert.ok(Math.abs(C.angleDiff(C.meanLilith(d), c.meanLilith)) < TOL.lilith, 'lilith ' + label(c))
  })
})

test('12 đỉnh nhà Placidus và Porphyry khớp Swiss Ephemeris', () => {
  golden.forEach((c) => {
    const d = utcDate(c)
    const p = C.houses(d, c.lat, c.lon, 'placidus')
    assert.equal(p.fallback, false)
    p.cusps.forEach((v, i) => {
      assert.ok(Math.abs(C.angleDiff(v, c.placidus[i])) < TOL.cusp, `Placidus nhà ${i + 1} tại ${label(c)}`)
    })
    const o = C.houses(d, c.lat, c.lon, 'porphyry')
    o.cusps.forEach((v, i) => {
      assert.ok(Math.abs(C.angleDiff(v, c.porphyry[i])) < TOL.cusp, `Porphyry nhà ${i + 1} tại ${label(c)}`)
    })
  })
})

test('vĩ độ cực cao: Placidus không xác định nên tự chuyển sang Porphyry', () => {
  const h = C.houses(new Date(Date.UTC(2020, 5, 21, 12, 0)), 75, 20, 'placidus')
  assert.equal(h.fallback, true)
  assert.equal(h.system, 'porphyry')
  assert.equal(h.cusps.length, 12)
})

test('đổi giờ địa phương sang UTC theo múi giờ Việt Nam', () => {
  const r = C.localToUtc({ year: 1997, month: 8, day: 10, hour: 12, minute: 0 }, { tz: 'Asia/Ho_Chi_Minh' })
  assert.equal(r.offsetMinutes, 420)
  assert.equal(r.utc.toISOString(), '1997-08-10T05:00:00.000Z')
  // Giai đoạn 1960-1975 múi giờ Sài Gòn là UTC+8 theo cơ sở dữ liệu tz
  const old = C.localToUtc({ year: 1970, month: 6, day: 1, hour: 12, minute: 0 }, { tz: 'Asia/Ho_Chi_Minh' })
  assert.equal(old.offsetMinutes, 480)
})

test('độ lệch UTC thủ công được ưu tiên hơn múi giờ', () => {
  const r = C.localToUtc({ year: 1970, month: 6, day: 1, hour: 12, minute: 0 }, { tz: 'Asia/Ho_Chi_Minh', offsetMinutes: 420 })
  assert.equal(r.offsetMinutes, 420)
  assert.equal(r.utc.toISOString(), '1970-06-01T05:00:00.000Z')
})

test('calcChart trả về đủ dữ liệu và nhất quán', () => {
  const r = C.calcChart({ year: 2000, month: 1, day: 1, hour: 12, minute: 0, lat: 21.0285, lon: 105.8542, tz: 'Asia/Ho_Chi_Minh' })
  assert.equal(r.cusps.length, 12)
  assert.equal(r.points.length, 14)
  assert.equal(r.cusps[0], r.asc)
  assert.equal(r.cusps[9], r.mc)
  r.points.forEach((p) => {
    assert.ok(p.lon >= 0 && p.lon < 360)
    assert.ok(p.house >= 1 && p.house <= 12)
  })
  const sun = r.points.find((p) => p.key === 'Sun')
  assert.equal(sun.sign, 9) // Ma Kết
  const nn = r.points.find((p) => p.key === 'NNode').lon
  const sn = r.points.find((p) => p.key === 'SNode').lon
  assert.ok(Math.abs(Math.abs(C.angleDiff(nn, sn)) - 180) < 1e-9)
})

test('dữ liệu đầu vào không hợp lệ bị từ chối', () => {
  const base = { year: 2000, month: 1, day: 1, hour: 12, minute: 0, lat: 21, lon: 105, tz: 'Asia/Ho_Chi_Minh' }
  assert.throws(() => C.calcChart({ ...base, year: 1700 }), /Năm sinh/)
  assert.throws(() => C.calcChart({ ...base, lat: 120 }), /Toạ độ/)
  assert.throws(() => C.calcChart({ ...base, lat: NaN }), /không hợp lệ/)
})

test('splitLongitude chia cung, độ, phút', () => {
  assert.deepEqual(C.splitLongitude(0), { sign: 0, deg: 0, min: 0 })
  assert.deepEqual(C.splitLongitude(280.5), { sign: 9, deg: 10, min: 30 })
  assert.deepEqual(C.splitLongitude(29.999), { sign: 1, deg: 0, min: 0 }) // làm tròn phút sang cung kế
  assert.deepEqual(C.splitLongitude(359.9999), { sign: 0, deg: 0, min: 0 }) // vòng lại Bạch Dương
})

test('góc chiếu dùng đúng cấu trúc cho AstroChart', () => {
  const list = C.aspects({ Sun: 0, Moon: 120.5, Mars: 90, As: 180, Mc: 270 })
  const names = list.map((a) => a.point.name + '-' + a.toPoint.name + ':' + a.aspect.name).sort()
  // Tính tay: Mặt Trời 0°, Mặt Trăng 120,5°, Hoả tinh 90°, AS 180°, MC 270°
  assert.deepEqual(names, [
    'Mars-As:square', // 90°
    'Mars-Mc:opposition', // 180°
    'Moon-As:sextile', // 59,5°
    'Sun-As:opposition', // 180°
    'Sun-Mars:square', // 90°
    'Sun-Mc:square', // 90°
    'Sun-Moon:trine' // 120,5°
  ])
  const sunMoon = list.find((a) => a.point.name === 'Sun' && a.toPoint.name === 'Moon')
  assert.equal(sunMoon.aspect.name, 'trine')
  assert.equal(sunMoon.precision, '0.50')
  // AS-MC không bao giờ được tính
  assert.equal(list.some((a) => a.point.name === 'As' && a.toPoint.name === 'Mc'), false)
})
