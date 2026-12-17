// Prepara las fotos, el audio y el vídeo a partir de los ORIGINALES de assets-fuente/
// (que nunca se suben al repo) y deja versiones optimizadas y sin metadatos en src/assets/.
//
//   npm run medios
//
// Lo que falte se salta sin error: la web funciona sin cualquiera de ellos.
// Extensiones indiferentes: .jpg .jpeg .JPG .png .heic… (el nombre es lo que cuenta).
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import sharp from 'sharp'

const FUENTE = 'assets-fuente'
const FOTOS = 'src/assets/fotos'
const MEDIOS = 'src/assets/medios'
/** 390 CSS px × 3 (iPhone): nunca se sube una foto por encima de su resolución real. */
const ANCHO_MAX = 1170

/**
 * Cada foto: nombre del original (sin extensión) → nombre de salida y recorte.
 * Recortes medidos sobre los originales (restos de interfaz de capturas de Instagram).
 */
const LISTA = [
  { src: 'reyes', out: 'reyes' },
  { src: 'infancia', out: 'infancia' },
  // Selfie con la abuela: sin recortes. Solo se suaviza un poco el destello de la lámpara.
  { src: 'abuela', out: 'abuela', destello: { x: 0.672, y: 0.695, r: 0.17 } },
  // Captura: 4 px de interfaz arriba y la franja oscura de abajo (desde y = 1522).
  { src: 'antonio-bodega', out: 'bodega', recorte: (w, h) => ({ left: 2, top: 6, width: w - 4, height: Math.min(h, 1522) - 6 }) },
  // Captura: el icono de usuario empieza en y ≈ 1110 (abajo a la izquierda) → se corta por encima.
  { src: 'antonio-mj', out: 'mj-novios', recorte: (w, h) => ({ left: 0, top: 0, width: w, height: Math.min(h, 1095) }) },
  // Boda: 4 px de borde gris a la derecha.
  { src: 'antonio-mj-2', out: 'mj-boda', recorte: (w, h) => ({ left: 0, top: 0, width: w - 6, height: h }) },
]

const archivos = fs.existsSync(FUENTE) ? fs.readdirSync(FUENTE) : []
const buscar = (base, exts) =>
  archivos.find((f) => {
    const p = path.parse(f)
    return p.name.toLowerCase() === base && exts.includes(p.ext.toLowerCase())
  })

fs.mkdirSync(FOTOS, { recursive: true })
fs.mkdirSync(MEDIOS, { recursive: true })

// ───────────── Fotos ─────────────
const medidas = {}
for (const f of LISTA) {
  const nombre = buscar(f.src, ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.avif', '.tif', '.tiff'])
  if (!nombre) {
    console.log(`· ${f.src}: no está en ${FUENTE}/ (se salta; la web funciona sin ella)`)
    for (const e of ['avif', 'webp']) fs.rmSync(path.join(FOTOS, `${f.out}.${e}`), { force: true })
    continue
  }
  // .rotate() aplica la orientación EXIF; sharp NO copia metadatos (EXIF/GPS) a la salida
  const rotada = await sharp(path.join(FUENTE, nombre)).rotate().toBuffer({ resolveWithObject: true })
  let img = sharp(rotada.data)
  let { width: w, height: h } = rotada.info
  if (f.recorte) {
    const r = f.recorte(w, h)
    img = img.extract(r)
    w = r.width
    h = r.height
  }
  if (f.destello) {
    // velo radial muy suave en "multiply" sobre el destello: baja el blanco quemado sin tocar las caras
    const { x, y, r } = f.destello
    const R = Math.round(r * Math.max(w, h))
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs><radialGradient id="g" cx="${x * w}" cy="${y * h}" r="${R}" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#efdcc0"/><stop offset=".35" stop-color="#f6eadb"/><stop offset=".7" stop-color="#fcf8f2"/><stop offset="1" stop-color="#fff"/>
      </radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`
    img = sharp(await img.composite([{ input: Buffer.from(svg), blend: 'multiply' }]).toBuffer())
  }
  const ancho = Math.min(w, ANCHO_MAX)
  const alto = Math.round((h * ancho) / w)
  const base = img.resize(ancho, alto, { withoutEnlargement: true, kernel: 'lanczos3' })
  const avif = await base.clone().avif({ quality: 58, effort: 7, chromaSubsampling: '4:2:0' }).toFile(path.join(FOTOS, `${f.out}.avif`))
  const webp = await base.clone().webp({ quality: 80, effort: 6 }).toFile(path.join(FOTOS, `${f.out}.webp`))
  medidas[f.out] = [ancho, alto]
  console.log(`✓ ${f.out}: ${ancho}×${alto} · avif ${Math.round(avif.size / 1024)} KB · webp ${Math.round(webp.size / 1024)} KB`)
}
fs.writeFileSync(path.join(FOTOS, 'medidas.json'), JSON.stringify(medidas, null, 2) + '\n')

// ───────────── Audio y vídeo (ffmpeg-static) ─────────────
let ffmpeg = null
try {
  ffmpeg = (await import('ffmpeg-static')).default
} catch {
  console.warn('⚠ ffmpeg-static no está instalado (npm install): se salta audio y vídeo')
}
const ff = (args) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args])

const voz = buscar('abuela-audio', ['.m4a', '.mp3', '.wav', '.aac', '.ogg', '.opus', '.caf', '.mp4'])
const vozOut = path.join(MEDIOS, 'voz.m4a')
if (ffmpeg && voz) {
  const file = path.join(FUENTE, voz)
  // silencedetect y volumedetect escriben en stderr
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file, '-af', 'silencedetect=n=-40dB:d=0.12,volumedetect', '-f', 'null', '-'], { encoding: 'utf8' })
  const txt = r.stderr
  const dur = Number(/Duration: (\d+):(\d+):([\d.]+)/.exec(txt)?.slice(1).reduce((a, v, i) => a + Number(v) * [3600, 60, 1][i], 0) ?? 0)
  const starts = [...txt.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]))
  const ends = [...txt.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]))
  const pico = Number(/max_volume: (-?[\d.]+) dB/.exec(txt)?.[1] ?? 0)
  // voz = desde el final del primer silencio (si empieza en ~0) hasta el inicio del último (si llega al final)
  let ini = starts.length && starts[0] < 0.1 && ends.length ? ends[0] : 0
  let fin = dur
  const ultimo = starts.at(-1)
  if (ultimo !== undefined && ultimo > ini && (ends.length < starts.length || (ends.at(-1) ?? 0) >= dur - 0.12)) fin = ultimo
  ini = Math.max(0, ini - 0.12) // margen: no comerse el ataque de la "D"
  fin = Math.min(dur, fin + 0.16) // y que la última sílaba respire
  // normalización SUAVE: solo ganancia para dejar el pico en −1 dBFS (sin compresor ni limitador)
  const gan = Math.max(0, -1 - pico)
  const len = fin - ini
  ff([
    '-ss', ini.toFixed(3), '-t', len.toFixed(3), '-i', file,
    '-af', `highpass=f=70,volume=${gan.toFixed(2)}dB,afade=t=in:d=0.035,afade=t=out:st=${(len - 0.12).toFixed(3)}:d=0.12`,
    '-ac', '1', '-ar', '48000', '-c:a', 'aac', '-b:a', '96k', '-map_metadata', '-1', '-movflags', '+faststart', vozOut,
  ])
  console.log(`✓ voz: ${ini.toFixed(2)}–${fin.toFixed(2)} s (${len.toFixed(2)} s) · +${gan.toFixed(1)} dB · ${Math.round(fs.statSync(vozOut).size / 1024)} KB`)
} else {
  if (!voz) console.log('· abuela-audio: no está (se salta; la pantalla de la abuela funciona sin él)')
  if (!voz) fs.rmSync(vozOut, { force: true })
}

const video = buscar('tio-javier', ['.mp4', '.mov', '.m4v', '.gif', '.webm'])
const videoOut = path.join(MEDIOS, 'buenos-dias.mp4')
if (ffmpeg && video) {
  // H.264 ligero, sin audio, sin metadatos, "faststart" (empieza a reproducirse al momento en iOS)
  ff([
    '-i', path.join(FUENTE, video),
    '-an', '-map_metadata', '-1',
    '-vf', "scale='min(iw,360)':-2:flags=lanczos,format=yuv420p",
    '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'veryslow', '-crf', '24', '-movflags', '+faststart',
    videoOut,
  ])
  console.log(`✓ vídeo: ${Math.round(fs.statSync(videoOut).size / 1024)} KB (H.264, sin audio)`)
  // WebM (VP9) de respaldo: para navegadores sin H.264 (Firefox/Chromium en Linux, el WebKit de las pruebas).
  // El iPhone usa el MP4, que va primero.
  const webmOut = videoOut.replace(/\.mp4$/, '.webm')
  ff([
    '-i', path.join(FUENTE, video),
    '-an', '-map_metadata', '-1',
    '-vf', "scale='min(iw,360)':-2:flags=lanczos,format=yuv420p",
    '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', '-deadline', 'good',
    webmOut,
  ])
  console.log(`✓ vídeo (respaldo WebM): ${Math.round(fs.statSync(webmOut).size / 1024)} KB`)
} else if (!video) {
  console.log('· tio-javier: no está (se salta; la pantalla funciona sin él)')
  fs.rmSync(videoOut, { force: true })
  fs.rmSync(videoOut.replace(/\.mp4$/, '.webm'), { force: true })
}
