/*
 * Tính toán bản đồ sao (natal chart).
 * Module thuần tính toán, không phụ thuộc giao diện, chạy được trên trình duyệt lẫn Node.
 * Phụ thuộc duy nhất: astronomy-engine (MIT) để lấy vị trí Mặt Trời, Mặt Trăng và các hành tinh.
 *
 * Quy ước: mọi kinh độ là kinh độ hoàng đạo "thật theo ngày" (tropical), đơn vị độ, 0..360.
 * Tên điểm dùng đúng khoá của thư viện AstroChart: Sun, Moon, Mercury, ..., NNode, SNode, Lilith, Fortune.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('astronomy-engine'))
  } else {
    root.AstroCalc = factory(root.Astronomy)
  }
}(typeof self !== 'undefined' ? self : this, function (Astronomy) {
  const RAD = Math.PI / 180

  const MIN_YEAR = 1800
  const MAX_YEAR = 2199

  const PLANET_KEYS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']

  // Góc chiếu: orb là biên độ cho phép (độ). Màu dùng cho đường vẽ trên bản đồ.
  const ASPECTS = [
    { name: 'conjunction', degree: 0, orbit: 8, color: 'transparent' },
    { name: 'sextile', degree: 60, orbit: 5, color: '#3b82c4' },
    { name: 'square', degree: 90, orbit: 7, color: '#d4492e' },
    { name: 'trine', degree: 120, orbit: 7, color: '#2e8b6a' },
    { name: 'opposition', degree: 180, orbit: 8, color: '#b8322a' }
  ]

  // Các điểm tham gia tính góc chiếu (không gồm SNode/Lilith/Fortune cho đỡ rối).
  const ASPECT_POINTS = PLANET_KEYS.concat(['NNode', 'As', 'Mc'])

  const norm360 = (x) => ((x % 360) + 360) % 360
  // Hiệu hai góc, đưa về khoảng (-180, 180]
  const angleDiff = (a, b) => ((a - b + 540) % 360 + 360) % 360 - 180

  /**
   * Số phút lệch múi giờ (UTC+) của múi giờ IANA tại thời điểm ms (epoch).
   * Dùng cơ sở dữ liệu múi giờ của trình duyệt/Node nên có cả lịch sử đổi giờ.
   */
  const tzOffsetMinutes = (ms, tz) => {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric'
    })
    const p = {}
    dtf.formatToParts(new Date(ms)).forEach((part) => { p[part.type] = part.value })
    const wall = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second)
    return (wall - Math.floor(ms / 1000) * 1000) / 60000
  }

  /**
   * Đổi giờ địa phương sang UTC.
   * @param {{year:number, month:number, day:number, hour:number, minute:number}} local
   * @param {{tz?:string, offsetMinutes?:number}} zone - ưu tiên offsetMinutes nếu có
   * @return {{utc: Date, offsetMinutes: number}}
   */
  const localToUtc = (local, zone) => {
    const guess = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute)
    if (zone.offsetMinutes != null && !Number.isNaN(zone.offsetMinutes)) {
      return { utc: new Date(guess - zone.offsetMinutes * 60000), offsetMinutes: zone.offsetMinutes }
    }
    if (!zone.tz) throw new Error('Thiếu múi giờ')
    let off = tzOffsetMinutes(guess, zone.tz)
    let utc = guess - off * 60000
    const off2 = tzOffsetMinutes(utc, zone.tz)
    if (off2 !== off) {
      utc = guess - off2 * 60000
      off = off2
    }
    return { utc: new Date(utc), offsetMinutes: off }
  }

  const julianDay = (date) => date.getTime() / 86400000 + 2440587.5

  // Kinh độ hoàng đạo (thật theo ngày) của Mặt Trời / Mặt Trăng / hành tinh, nhìn từ tâm Trái Đất
  const eclipticLongitude = (key, date) => {
    const t = Astronomy.MakeTime(date)
    if (key === 'Sun') return norm360(Astronomy.SunPosition(t).elon)
    const vec = key === 'Moon' ? Astronomy.GeoMoon(t) : Astronomy.GeoVector(key, t, true)
    return norm360(Astronomy.Ecliptic(vec).elon)
  }

  // Tốc độ (độ/ngày), dương = thuận hành, âm = nghịch hành
  const longitudeSpeed = (key, date) => {
    const half = 12 * 3600 * 1000
    const a = eclipticLongitude(key, new Date(date.getTime() - half))
    const b = eclipticLongitude(key, new Date(date.getTime() + half))
    return angleDiff(b, a)
  }

  // Nút Bắc trung bình (Meeus, chương 47)
  const meanNode = (date) => {
    const T = (julianDay(date) - 2451545.0) / 36525
    return norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T * T * T / 467441 - T * T * T * T / 60616000)
  }

  // Nút Bắc thật (osculating): giao điểm quỹ đạo tức thời của Mặt Trăng với hoàng đạo.
  // Tính từ vector vị trí và vận tốc (sai phân trung tâm ±1 giờ) trong hệ hoàng đạo thật theo ngày.
  const trueNode = (date) => {
    const t0 = Astronomy.MakeTime(date)
    const rot = Astronomy.Rotation_EQJ_ECT(t0)
    const h = 3600 * 1000
    const at = (ms) => {
      const v = Astronomy.RotateVector(rot, Astronomy.GeoMoon(new Date(ms)))
      return [v.x, v.y, v.z]
    }
    const r = at(date.getTime())
    const a = at(date.getTime() - h)
    const b = at(date.getTime() + h)
    const v = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2]
    const hx = r[1] * v[2] - r[2] * v[1]
    const hy = r[2] * v[0] - r[0] * v[2]
    return norm360(Math.atan2(hx, -hy) / RAD)
  }

  // Lilith (Hắc Nguyệt) trung bình = viễn điểm trung bình của quỹ đạo Mặt Trăng (Meeus, chương 50)
  const meanLilith = (date) => {
    const T = (julianDay(date) - 2451545.0) / 36525
    const perigee = 83.3532465 + 4069.0137287 * T - 0.0103200 * T * T - T * T * T / 80053 + T * T * T * T / 18999000
    return norm360(perigee + 180)
  }

  const trueObliquity = (date) => Astronomy.e_tilt(Astronomy.MakeTime(date)).tobl

  // Thời gian thiên văn địa phương (RAMC), độ
  const ramcOf = (date, lonDeg) => norm360(Astronomy.SiderealTime(date) * 15 + lonDeg)

  const mcOf = (ramc, eps) => norm360(Math.atan2(Math.sin(ramc * RAD), Math.cos(ramc * RAD) * Math.cos(eps * RAD)) / RAD)

  const ascOf = (ramc, eps, lat) => norm360(Math.atan2(
    Math.cos(ramc * RAD),
    -(Math.sin(ramc * RAD) * Math.cos(eps * RAD) + Math.tan(lat * RAD) * Math.sin(eps * RAD))
  ) / RAD)

  const lonFromRa = (ra, eps) => norm360(Math.atan2(Math.sin(ra * RAD), Math.cos(ra * RAD) * Math.cos(eps * RAD)) / RAD)

  /**
   * Đỉnh nhà 11, 12, 2, 3 theo Placidus bằng lặp nửa cung ngày/đêm.
   * Trả về null nếu vĩ độ quá cao (có sao không mọc/lặn) - khi đó Placidus không xác định.
   */
  const placidusCusp = (ramc, eps, lat, house) => {
    const start = { 11: 30, 12: 60, 2: 120, 3: 150 }
    let ra = ramc + start[house]
    for (let i = 0; i < 200; i++) {
      const lam = Math.atan2(Math.sin(ra * RAD), Math.cos(ra * RAD) * Math.cos(eps * RAD))
      const dec = Math.asin(Math.sin(eps * RAD) * Math.sin(lam))
      const x = -Math.tan(lat * RAD) * Math.tan(dec)
      if (Math.abs(x) >= 1) return null
      const dsa = Math.acos(x) / RAD
      const nsa = 180 - dsa
      let next
      if (house === 11) next = ramc + dsa / 3
      else if (house === 12) next = ramc + 2 * dsa / 3
      else if (house === 2) next = ramc + 180 - 2 * nsa / 3
      else next = ramc + 180 - nsa / 3
      const done = Math.abs(next - ra) < 1e-10
      ra = next
      if (done) break
    }
    return lonFromRa(ra, eps)
  }

  const quadrantCusps = (asc, mc, c11, c12, c2, c3) => {
    const ic = norm360(mc + 180)
    const dsc = norm360(asc + 180)
    return [
      asc, c2, c3, ic,
      norm360(c11 + 180), norm360(c12 + 180),
      dsc,
      norm360(c2 + 180), norm360(c3 + 180),
      mc, c11, c12
    ]
  }

  // Porphyry: chia ba đều cung hoàng đạo giữa các trục. Dùng cho vĩ độ cao khi Placidus không xác định.
  const porphyryCusps = (asc, mc) => {
    const ic = norm360(mc + 180)
    const arc1 = norm360(asc - mc)
    const arc2 = norm360(ic - asc)
    return quadrantCusps(
      asc, mc,
      norm360(mc + arc1 / 3), norm360(mc + 2 * arc1 / 3),
      norm360(asc + arc2 / 3), norm360(asc + 2 * arc2 / 3)
    )
  }

  /**
   * Tính 12 đỉnh nhà. cusps[0] = AS (nhà 1), cusps[3] = IC, cusps[6] = DS, cusps[9] = MC (nhà 10).
   * @return {{cusps:number[], asc:number, mc:number, system:string, fallback:boolean, ramc:number, obliquity:number}}
   */
  const houses = (date, lat, lon, system) => {
    const eps = trueObliquity(date)
    const ramc = ramcOf(date, lon)
    const mc = mcOf(ramc, eps)
    const asc = ascOf(ramc, eps, lat)
    let used = system
    let fallback = false
    let cusps = null
    if (system === 'placidus') {
      const c11 = placidusCusp(ramc, eps, lat, 11)
      const c12 = placidusCusp(ramc, eps, lat, 12)
      const c2 = placidusCusp(ramc, eps, lat, 2)
      const c3 = placidusCusp(ramc, eps, lat, 3)
      if (c11 == null || c12 == null || c2 == null || c3 == null) {
        used = 'porphyry'
        fallback = true
      } else {
        cusps = quadrantCusps(asc, mc, c11, c12, c2, c3)
      }
    }
    if (cusps == null) {
      used = 'porphyry'
      cusps = porphyryCusps(asc, mc)
    }
    return { cusps, asc, mc, system: used, fallback, ramc, obliquity: eps }
  }

  // Chỉ số nhà (1..12) chứa kinh độ lon
  const houseOf = (lon, cusps) => {
    for (let i = 0; i < 12; i++) {
      const start = cusps[i]
      const end = cusps[(i + 1) % 12]
      const span = norm360(end - start)
      if (norm360(lon - start) < span) return i + 1
    }
    return 12
  }

  /**
   * Tính các góc chiếu giữa các điểm, trả về đúng cấu trúc FormedAspect của AstroChart
   * để vẽ bằng radix.aspects(list) và dùng chung cho bảng số liệu.
   * @param {Record<string, number>} positions - tên điểm -> kinh độ
   */
  const aspects = (positions) => {
    const names = ASPECT_POINTS.filter((n) => positions[n] != null)
    const found = []
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const a = names[i]
        const b = names[j]
        // Bỏ qua góc giữa hai trục AS-MC (vốn luôn cố định theo vĩ độ) và Nút - trục
        if (a === 'As' && b === 'Mc') continue
        const diff = Math.abs(angleDiff(positions[a], positions[b]))
        for (const asp of ASPECTS) {
          const off = Math.abs(diff - asp.degree)
          if (off <= asp.orbit) {
            found.push({
              point: { name: a, position: positions[a] },
              toPoint: { name: b, position: positions[b] },
              aspect: { name: asp.name, degree: asp.degree, color: asp.color, orbit: asp.orbit },
              precision: off.toFixed(2)
            })
            break
          }
        }
      }
    }
    return found
  }

  /**
   * Lập bản đồ sao.
   * @param {object} input
   * @param {number} input.year
   * @param {number} input.month 1..12
   * @param {number} input.day
   * @param {number} input.hour 0..23 (giờ địa phương)
   * @param {number} input.minute
   * @param {number} input.lat vĩ độ, Bắc dương
   * @param {number} input.lon kinh độ, Đông dương
   * @param {string} [input.tz] múi giờ IANA, ví dụ 'Asia/Ho_Chi_Minh'
   * @param {number} [input.offsetMinutes] nếu có thì dùng thay cho tz
   * @param {'placidus'|'porphyry'} [input.houseSystem]
   * @param {'true'|'mean'} [input.node]
   */
  const calcChart = (input) => {
    const { year, month, day, hour, minute, lat, lon } = input
    if (![year, month, day, hour, minute, lat, lon].every(Number.isFinite)) throw new Error('Dữ liệu đầu vào không hợp lệ')
    if (year < MIN_YEAR || year > MAX_YEAR) throw new Error('Năm sinh phải nằm trong khoảng ' + MIN_YEAR + ' - ' + MAX_YEAR)
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) throw new Error('Toạ độ không hợp lệ')

    const { utc, offsetMinutes } = localToUtc({ year, month, day, hour, minute }, { tz: input.tz, offsetMinutes: input.offsetMinutes })
    const hs = houses(utc, lat, lon, input.houseSystem || 'placidus')

    const points = {}
    PLANET_KEYS.forEach((key) => {
      const l = eclipticLongitude(key, utc)
      points[key] = { lon: l, speed: longitudeSpeed(key, utc) }
    })
    const node = input.node === 'mean' ? meanNode(utc) : trueNode(utc)
    points.NNode = { lon: node, speed: null }
    points.SNode = { lon: norm360(node + 180), speed: null }
    points.Lilith = { lon: meanLilith(utc), speed: null }

    // Điểm May Mắn: ngày = AS + Trăng - Mặt Trời; đêm = AS - Trăng + Mặt Trời
    const isDay = norm360(points.Sun.lon - hs.asc) >= 180
    points.Fortune = {
      lon: isDay
        ? norm360(hs.asc + points.Moon.lon - points.Sun.lon)
        : norm360(hs.asc - points.Moon.lon + points.Sun.lon),
      speed: null
    }

    const positions = {}
    Object.keys(points).forEach((k) => { positions[k] = points[k].lon })
    positions.As = hs.cusps[0]
    positions.Mc = hs.cusps[9]

    const list = Object.keys(points).map((key) => ({
      key,
      lon: points[key].lon,
      speed: points[key].speed,
      retrograde: points[key].speed != null && points[key].speed < 0,
      sign: Math.floor(points[key].lon / 30),
      house: houseOf(points[key].lon, hs.cusps)
    }))

    return {
      utc,
      offsetMinutes,
      jd: julianDay(utc),
      points: list,
      cusps: hs.cusps,
      asc: hs.asc,
      mc: hs.mc,
      houseSystem: hs.system,
      houseFallback: hs.fallback,
      isDay,
      aspects: aspects(positions)
    }
  }

  // Tách kinh độ thành cung (0..11), độ, phút trong cung
  const splitLongitude = (lon) => {
    const l = norm360(lon)
    let sign = Math.floor(l / 30)
    const within = l - sign * 30
    let deg = Math.floor(within)
    let min = Math.round((within - deg) * 60)
    if (min === 60) { deg += 1; min = 0 }
    // làm tròn phút có thể đẩy tới đúng 30° của cung: chuyển sang 0° cung kế tiếp
    if (deg === 30) { deg = 0; sign = (sign + 1) % 12 }
    return { sign, deg, min }
  }

  return {
    PLANET_KEYS,
    ASPECTS,
    MIN_YEAR,
    MAX_YEAR,
    norm360,
    angleDiff,
    tzOffsetMinutes,
    localToUtc,
    eclipticLongitude,
    longitudeSpeed,
    meanNode,
    trueNode,
    meanLilith,
    houses,
    houseOf,
    aspects,
    calcChart,
    splitLongitude
  }
}))
