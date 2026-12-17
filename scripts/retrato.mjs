// Prepara el retrato del vale:  npm run retrato -- ruta/al/retrato.png
// Recorta a 4:5 (centrado), lo reduce a 900×1125 y lo guarda en src/assets/retrato.webp.
import fs from 'node:fs'
import sharp from 'sharp'

const entrada = process.argv[2]
if (!entrada || !fs.existsSync(entrada)) {
  console.error('Uso: npm run retrato -- ruta/al/retrato.png')
  process.exit(1)
}
fs.mkdirSync('src/assets', { recursive: true })
const salida = 'src/assets/retrato.webp'
const info = await sharp(entrada)
  .rotate() // respeta la orientación EXIF
  .resize(900, 1125, { fit: 'cover', position: 'attention' })
  .webp({ quality: 82, effort: 6 })
  .toFile(salida) // sharp no copia metadatos (EXIF/GPS) salvo que se pida
console.log(`✓ ${salida} · ${info.width}×${info.height} · ${Math.round(info.size / 1024)} KB`)
