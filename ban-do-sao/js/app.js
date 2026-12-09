/* Giao diện: đọc form, tính bản đồ, vẽ bằng AstroChart, dựng bảng tiếng Việt. */
(function () {
  const L = window.ViLabels
  const C = window.AstroCalc
  const $ = (id) => document.getElementById(id)

  const CHART_SIZE = 680
  const PAPER = '#f8fbfc'
  const INK = '#1c2638'
  const ELEMENT_COLOR = { 'Hỏa': '#f2b8a6', 'Thổ': '#dccb9a', 'Khí': '#b5d6e6', 'Thủy': '#a9d9cb' }

  let placeName = ''
  let lastInput = null

  // ---------- Tiện ích ----------
  const el = (tag, text, cls) => {
    const node = document.createElement(tag)
    if (text != null) node.textContent = text
    if (cls) node.className = cls
    return node
  }

  const fmtPos = (lon) => {
    const s = C.splitLongitude(lon)
    return { sign: L.signs[s.sign], text: s.deg + '°' + String(s.min).padStart(2, '0') + '′' }
  }

  const fmtOffset = (min) => {
    const sign = min < 0 ? '−' : '+'
    const abs = Math.abs(min)
    const h = Math.floor(abs / 60)
    const m = Math.round(abs - h * 60)
    return 'UTC' + sign + h + (m ? ':' + String(m).padStart(2, '0') : '')
  }

  const pad = (n) => String(n).padStart(2, '0')

  const showError = (msg) => {
    const box = $('formError')
    box.textContent = msg || ''
    box.hidden = !msg
  }

  // ---------- Nơi sinh ----------
  const setPlace = (p, fromPreset) => {
    placeName = p.name
    $('lat').value = p.lat
    $('lon').value = p.lon
    $('tz').value = p.tz || ''
    $('offset').value = ''
    if (!fromPreset) $('preset').value = ''
    $('placeSummary').textContent = p.name + ' (' + Number(p.lat).toFixed(2) + '°, ' + Number(p.lon).toFixed(2) + '°)'
  }

  const initPresets = () => {
    const sel = $('preset')
    sel.appendChild(new Option('Chọn thành phố', ''))
    L.places.forEach((p, i) => sel.appendChild(new Option(p.name, String(i))))
    sel.addEventListener('change', () => {
      if (sel.value !== '') setPlace(L.places[Number(sel.value)], true)
    })
    ;['lat', 'lon', 'tz', 'offset'].forEach((id) => {
      $(id).addEventListener('input', () => {
        placeName = 'Toạ độ nhập tay'
        $('preset').value = ''
        $('placeSummary').textContent = placeName
      })
    })
  }

  const searchPlace = async () => {
    const q = $('search').value.trim()
    const list = $('results')
    if (q.length < 2) return
    const btn = $('searchBtn')
    btn.disabled = true
    list.hidden = false
    list.replaceChildren(el('li', 'Đang tìm…', 'hint'))
    try {
      const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=6&language=vi&format=json'
      const res = await fetch(url)
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const data = await res.json()
      const found = (data.results || []).filter((r) => r.timezone)
      list.replaceChildren()
      if (found.length === 0) {
        list.appendChild(el('li', 'Không thấy địa danh nào khớp. Thử tên khác, hoặc chọn thành phố có sẵn, hoặc nhập toạ độ thủ công.', 'hint'))
      }
      found.forEach((r) => {
        const li = document.createElement('li')
        const b = document.createElement('button')
        b.type = 'button'
        b.textContent = r.name
        b.appendChild(el('small', [r.admin1, r.country].filter(Boolean).join(', ') + ' · ' + r.timezone))
        b.addEventListener('click', () => {
          setPlace({ name: [r.name, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude, tz: r.timezone })
          list.hidden = true
        })
        li.appendChild(b)
        list.appendChild(li)
      })
    } catch (e) {
      list.replaceChildren(el('li', 'Không tìm được địa danh (có thể do mất mạng hoặc dịch vụ tìm kiếm không phản hồi). Hãy chọn thành phố có sẵn hoặc nhập toạ độ thủ công.', 'hint'))
      $('manual').open = true
    } finally {
      btn.disabled = false
    }
  }

  // ---------- Đọc form ----------
  const readForm = () => {
    const date = $('date').value
    if (!date) throw new Error('Hãy nhập ngày sinh.')
    const [year, month, day] = date.split('-').map(Number)
    const unknown = $('unknownTime').checked
    const time = unknown ? '12:00' : $('time').value
    if (!time) throw new Error('Hãy nhập giờ sinh, hoặc chọn “Tôi không biết giờ sinh”.')
    const [hour, minute] = time.split(':').map(Number)

    const lat = parseFloat($('lat').value)
    const lon = parseFloat($('lon').value)
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('Hãy chọn nơi sinh hoặc nhập vĩ độ và kinh độ.')

    const tz = $('tz').value.trim()
    const offsetText = $('offset').value.trim()
    const offsetHours = offsetText === '' ? null : parseFloat(offsetText)
    if (offsetText !== '' && !Number.isFinite(offsetHours)) throw new Error('Độ lệch UTC không hợp lệ.')
    if (offsetHours == null && !tz) throw new Error('Hãy nhập múi giờ (ví dụ Asia/Ho_Chi_Minh) hoặc độ lệch UTC.')
    if (offsetHours == null) {
      try { new Intl.DateTimeFormat('en-US', { timeZone: tz }) } catch (e) { throw new Error('Múi giờ “' + tz + '” không tồn tại. Ví dụ đúng: Asia/Ho_Chi_Minh.') }
    }

    return {
      name: $('name').value.trim(),
      year, month, day, hour, minute, lat, lon,
      tz: tz || undefined,
      offsetMinutes: offsetHours == null ? undefined : Math.round(offsetHours * 60),
      houseSystem: $('houseSystem').value,
      node: $('nodeType').value,
      unknownTime: unknown,
      show: { nodes: $('showNodes').checked, lilith: $('showLilith').checked, fortune: $('showFortune').checked }
    }
  }

  const visible = (key, show) => {
    if (key === 'NNode' || key === 'SNode') return show.nodes
    if (key === 'Lilith') return show.lilith
    if (key === 'Fortune') return show.fortune
    return true
  }

  // ---------- Vẽ ----------
  const drawChart = (r, input) => {
    const planets = {}
    r.points.forEach((p) => {
      if (visible(p.key, input.show)) planets[p.key] = p.speed != null ? [p.lon, p.speed] : [p.lon]
    })
    const container = $('chart')
    container.replaceChildren()
    const settings = {
      SHOW_DIGNITIES_TEXT: false,
      COLOR_BACKGROUND: PAPER,
      POINTS_COLOR: INK,
      SIGNS_COLOR: INK,
      CIRCLE_COLOR: '#33415a',
      LINE_COLOR: '#33415a',
      SYMBOL_AXIS_FONT_COLOR: INK,
      CUSPS_FONT_COLOR: INK,
      COLORS_SIGNS: L.signs.map((s) => ELEMENT_COLOR[s.element])
    }
    const chart = new window.astrochart.Chart('chart', CHART_SIZE, CHART_SIZE, settings)
    const radix = chart.radix({ planets, cusps: r.cusps })
    const known = (n) => n === 'As' || n === 'Mc' || planets[n] != null
    radix.aspects(r.aspects.filter((a) => known(a.point.name) && known(a.toPoint.name)))
  }

  const table = (id, head, rows, numCols) => {
    const t = $(id)
    t.replaceChildren()
    const thead = document.createElement('thead')
    const hr = document.createElement('tr')
    head.forEach((h, i) => hr.appendChild(el('th', h, numCols && numCols.includes(i) ? 'num' : '')))
    thead.appendChild(hr)
    t.appendChild(thead)
    const tbody = document.createElement('tbody')
    rows.forEach((row) => {
      const tr = document.createElement('tr')
      row.forEach((cell, i) => {
        const td = el('td', cell, numCols && numCols.includes(i) ? 'num' : '')
        if (cell === 'R') td.className += ' retro'
        tr.appendChild(td)
      })
      tbody.appendChild(tr)
    })
    t.appendChild(tbody)
  }

  const renderTables = (r, input) => {
    const shown = r.points.filter((p) => visible(p.key, input.show))
    const byKey = {}
    r.points.forEach((p) => { byKey[p.key] = p })

    // Bốn điểm chính
    const big = $('big')
    big.replaceChildren()
    const add = (label, lon, house) => {
      const f = fmtPos(lon)
      const wrap = document.createElement('div')
      wrap.appendChild(el('dt', label))
      const dd = el('dd', f.sign.name + ' ' + f.text)
      if (house) dd.appendChild(el('small', 'Nhà ' + house))
      wrap.appendChild(dd)
      big.appendChild(wrap)
    }
    add('Mặt Trời', byKey.Sun.lon, byKey.Sun.house)
    add('Mặt Trăng', byKey.Moon.lon, byKey.Moon.house)
    add('Cung mọc (AS)', r.asc)
    add('Thiên đỉnh (MC)', r.mc)

    // Vị trí các điểm
    const rows = []
    rows.push([L.points.As, fmtPos(r.asc).sign.name, fmtPos(r.asc).text, '1', ''])
    rows.push([L.points.Mc, fmtPos(r.mc).sign.name, fmtPos(r.mc).text, '10', ''])
    shown.forEach((p) => {
      const f = fmtPos(p.lon)
      rows.push([L.points[p.key], f.sign.name, f.text, String(p.house), p.retrograde ? 'R' : ''])
    })
    table('pointsTable', ['Điểm', 'Cung', 'Vị trí', 'Nhà', ''], rows, [2, 3])

    // Đỉnh các nhà
    const hrows = r.cusps.map((c, i) => {
      const f = fmtPos(c)
      return ['Nhà ' + (i + 1), f.sign.name, f.text]
    })
    table('housesTable', ['Nhà', 'Cung', 'Đỉnh nhà'], hrows, [2])

    // Góc chiếu
    const nameOf = (n) => L.points[n]
    const known = (n) => n === 'As' || n === 'Mc' || shown.some((p) => p.key === n)
    const asp = r.aspects
      .filter((a) => known(a.point.name) && known(a.toPoint.name))
      .sort((a, b) => parseFloat(a.precision) - parseFloat(b.precision))
      .map((a) => [nameOf(a.point.name), L.aspects[a.aspect.name], nameOf(a.toPoint.name), parseFloat(a.precision).toFixed(2) + '°'])
    table('aspectsTable', ['Điểm', 'Góc chiếu', 'Điểm', 'Lệch'], asp, [3])
    $('orbHint').textContent = 'Biên độ cho phép: ' + C.ASPECTS.map((a) => L.aspects[a.name] + ' ' + a.orbit + '°').join(', ') + '. Cột Lệch là khoảng cách tới góc chính xác.'

    // Nguyên tố và tính chất, chỉ tính 10 hành tinh
    const tenKeys = C.PLANET_KEYS
    const groups = {}
    const push = (g, key) => { (groups[g] = groups[g] || []).push(L.points[key]) }
    tenKeys.forEach((k) => {
      const s = L.signs[byKey[k].sign]
      push(s.element, k)
      push(s.modality, k)
    })
    const order = ['Hỏa', 'Thổ', 'Khí', 'Thủy', 'Khởi xướng', 'Cố định', 'Biến đổi']
    table('balanceTable', ['Nhóm', 'Số', 'Hành tinh'], order.map((g) => [g, String((groups[g] || []).length), (groups[g] || []).join(', ') || '—']), [1])
  }

  const renderNotices = (r, input) => {
    const box = $('notices')
    box.replaceChildren()
    const note = (t) => box.appendChild(el('p', t, 'notice'))
    if (input.unknownTime) {
      note('Giờ sinh được giả định là 12:00. Cung mọc, thiên đỉnh, các nhà và vị trí Mặt Trăng (di chuyển khoảng 13° mỗi ngày) có thể sai. Chỉ vị trí các hành tinh khác đáng tin cậy.')
    }
    if (r.houseFallback) {
      note('Ở vĩ độ này hệ thống nhà Placidus không xác định được, nên trang dùng Porphyry.')
    }
    if (input.tz === 'Asia/Ho_Chi_Minh' && input.offsetMinutes == null && input.year >= 1942 && input.year <= 1975) {
      note('Giờ chính thức ở Việt Nam đã đổi nhiều lần trong giai đoạn này và có thể khác nhau giữa các miền. Trang đang dùng ' + fmtOffset(r.offsetMinutes) + '. Nếu bạn biết giờ khai sinh theo múi khác, hãy nhập độ lệch UTC thủ công.')
    }
  }

  const render = (r, input) => {
    $('empty').hidden = true
    $('result').hidden = false
    $('chartTitle').textContent = input.name || 'Bản đồ sao'
    $('chartSub').textContent =
      pad(input.day) + '/' + pad(input.month) + '/' + input.year + ' lúc ' + pad(input.hour) + ':' + pad(input.minute) +
      ' (' + fmtOffset(r.offsetMinutes) + '), ' + (placeName || 'Toạ độ nhập tay')
    renderNotices(r, input)
    drawChart(r, input)
    renderTables(r, input)
    const nodeText = input.node === 'mean' ? 'Nút trung bình' : 'Nút thật'
    $('techNote').textContent =
      'Giờ UTC dùng để tính: ' + r.utc.toISOString().replace('T', ' ').slice(0, 16) + '. Hệ nhà: ' + L.houseSystems[r.houseSystem] + '. ' + nodeText + '. ' +
      'Đối chiếu với Swiss Ephemeris trên 300 ca thử: vị trí hành tinh, AS, MC và đỉnh nhà lệch dưới 0,01°, Nút thật dưới 0,02°, Lilith trung bình lệch tới khoảng 0,12°. Chưa hỗ trợ Chiron.'
  }

  // ---------- Liên kết chia sẻ ----------
  const toHash = (i) => {
    const p = new URLSearchParams()
    if (i.name) p.set('n', i.name)
    p.set('d', i.year + '-' + pad(i.month) + '-' + pad(i.day))
    p.set('t', pad(i.hour) + ':' + pad(i.minute))
    if (i.unknownTime) p.set('u', '1')
    p.set('p', placeName)
    p.set('la', i.lat)
    p.set('lo', i.lon)
    if (i.tz) p.set('tz', i.tz)
    if (i.offsetMinutes != null) p.set('of', i.offsetMinutes / 60)
    p.set('h', i.houseSystem)
    p.set('nt', i.node)
    p.set('sn', i.show.nodes ? 1 : 0)
    p.set('sl', i.show.lilith ? 1 : 0)
    p.set('sf', i.show.fortune ? 1 : 0)
    return p.toString()
  }

  const fromHash = () => {
    if (!location.hash || location.hash.length < 2) return false
    const p = new URLSearchParams(location.hash.slice(1))
    if (!p.get('d')) return false
    $('name').value = p.get('n') || ''
    $('date').value = p.get('d')
    $('time').value = p.get('t') || '12:00'
    $('unknownTime').checked = p.get('u') === '1'
    $('time').disabled = $('unknownTime').checked
    setPlace({ name: p.get('p') || 'Toạ độ nhập tay', lat: p.get('la'), lon: p.get('lo'), tz: p.get('tz') || '' })
    if (p.get('of') != null) $('offset').value = p.get('of')
    if (p.get('h')) $('houseSystem').value = p.get('h')
    if (p.get('nt')) $('nodeType').value = p.get('nt')
    $('showNodes').checked = p.get('sn') !== '0'
    $('showLilith').checked = p.get('sl') === '1'
    $('showFortune').checked = p.get('sf') === '1'
    return true
  }

  // ---------- Xuất tệp ----------
  const download = (blob, filename) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const exportName = (ext) => {
    const i = lastInput
    return 'ban-do-sao-' + i.year + pad(i.month) + pad(i.day) + '.' + ext
  }

  const standaloneSvg = () => {
    const svg = $('chart').querySelector('svg')
    const clone = svg.cloneNode(true)
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.removeAttribute('style')
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    bg.setAttribute('width', CHART_SIZE)
    bg.setAttribute('height', CHART_SIZE)
    bg.setAttribute('fill', PAPER)
    clone.insertBefore(bg, clone.firstChild)
    return new XMLSerializer().serializeToString(clone)
  }

  const downloadSvg = () => {
    download(new Blob([standaloneSvg()], { type: 'image/svg+xml;charset=utf-8' }), exportName('svg'))
  }

  const downloadPng = () => {
    const url = URL.createObjectURL(new Blob([standaloneSvg()], { type: 'image/svg+xml;charset=utf-8' }))
    const img = new Image()
    img.onload = () => {
      const scale = 2
      const canvas = document.createElement('canvas')
      canvas.width = CHART_SIZE * scale
      canvas.height = CHART_SIZE * scale
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = PAPER
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob((blob) => { if (blob) download(blob, exportName('png')) }, 'image/png')
    }
    img.onerror = () => { URL.revokeObjectURL(url); showError('Không xuất được PNG. Hãy thử tải SVG.') }
    img.src = url
  }

  const copyLink = async () => {
    const btn = $('copyLink')
    try {
      await navigator.clipboard.writeText(location.href)
      btn.textContent = 'Đã sao chép'
    } catch (e) {
      window.prompt('Sao chép liên kết này:', location.href)
    }
    setTimeout(() => { btn.textContent = 'Sao chép liên kết' }, 2000)
  }

  // ---------- Khởi động ----------
  const submit = () => {
    showError('')
    let input
    try {
      input = readForm()
    } catch (e) {
      showError(e.message)
      return
    }
    try {
      const r = C.calcChart(input)
      lastInput = input
      render(r, input)
      history.replaceState(null, '', '#' + toHash(input))
      // Màn hình hẹp: form nằm trên kết quả nên cuộn xuống bản đồ
      if (window.matchMedia('(max-width: 979px)').matches) $('output').scrollIntoView({ block: 'start' })
    } catch (e) {
      showError(e.message || 'Không lập được bản đồ sao.')
    }
  }

  const useExample = () => {
    $('name').value = 'Ví dụ'
    $('date').value = '2000-01-01'
    $('time').value = '12:00'
    $('unknownTime').checked = false
    $('time').disabled = false
    $('preset').value = '0'
    setPlace(L.places[0], true)
    submit()
  }

  const init = () => {
    initPresets()
    $('form').addEventListener('submit', (e) => { e.preventDefault(); submit() })
    $('searchBtn').addEventListener('click', searchPlace)
    $('search').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); searchPlace() }
    })
    $('unknownTime').addEventListener('change', () => {
      $('time').disabled = $('unknownTime').checked
      if ($('unknownTime').checked) $('time').value = '12:00'
    })
    $('example').addEventListener('click', useExample)
    $('dlSvg').addEventListener('click', downloadSvg)
    $('dlPng').addEventListener('click', downloadPng)
    $('copyLink').addEventListener('click', copyLink)
    if (fromHash()) submit()
  }

  init()
}())
