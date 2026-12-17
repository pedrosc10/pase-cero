// Servidor estático mínimo que imita GitHub Pages: sirve dist/ bajo /pase-cero/
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const PORT = Number(process.env.PORT || 4173)
const ROOT = path.resolve('dist')
const BASE = '/pase-cero/'
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.m4a': 'audio/mp4',
}

http
  .createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0])
    if (url === '/' || url === '/pase-cero') {
      res.writeHead(302, { Location: BASE })
      return res.end()
    }
    if (!url.startsWith(BASE)) {
      res.writeHead(404)
      return res.end('404')
    }
    let file = path.join(ROOT, url.slice(BASE.length))
    if (!file.startsWith(ROOT)) {
      res.writeHead(403)
      return res.end()
    }
    if (url.endsWith('/')) file = path.join(file, 'index.html')
    fs.readFile(file, (err, buf) => {
      if (err) {
        res.writeHead(404)
        return res.end('404')
      }
      const type = TYPES[path.extname(file)] || 'application/octet-stream'
      // WebKit pide los vídeos por rangos (como GitHub Pages, que los admite)
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
      if (m) {
        const start = m[1] ? Number(m[1]) : Math.max(0, buf.length - Number(m[2]))
        const end = m[1] && m[2] ? Math.min(Number(m[2]), buf.length - 1) : buf.length - 1
        res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${buf.length}`, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes' })
        return res.end(buf.subarray(start, end + 1))
      }
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' })
      res.end(buf)
    })
  })
  .listen(PORT, () => console.log(`http://localhost:${PORT}${BASE}`))
