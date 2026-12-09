// Chép bản build của AstroChart và astronomy-engine vào vendor/ để site chạy được như web tĩnh,
// không cần bundler. Chạy: npm run sync-vendor (sau khi npm install và npm run build ở thư mục gốc).
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const files = [
  [path.join(root, '..', 'dist', 'astrochart.js'), path.join(root, 'vendor', 'astrochart.js')],
  [path.join(root, 'node_modules', 'astronomy-engine', 'astronomy.browser.min.js'), path.join(root, 'vendor', 'astronomy.browser.min.js')]
]

fs.mkdirSync(path.join(root, 'vendor'), { recursive: true })
files.forEach(([from, to]) => {
  if (!fs.existsSync(from)) {
    console.error('Không tìm thấy ' + from)
    process.exit(1)
  }
  fs.copyFileSync(from, to)
  console.log('Đã chép ' + path.relative(root, to))
})
