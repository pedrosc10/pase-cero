/**
 * Medios opcionales (fotos, voz, vídeo). Se generan con `npm run medios` en src/assets/.
 * Si un archivo no existe, aquí simplemente no aparece: ninguna pantalla depende de él
 * (sin peticiones rotas ni huecos).
 *
 * Para probar las alternativas sin borrar nada: ?sin=fotos,voz,video (o un nombre: ?sin=abuela).
 */
const url = (g: Record<string, string>) => {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(g)) out[k.split('/').pop()!] = v
  return out
}

const fotosAvif = url(import.meta.glob<string>('../assets/fotos/*.avif', { eager: true, query: '?url', import: 'default' }))
const fotosWebp = url(import.meta.glob<string>('../assets/fotos/*.webp', { eager: true, query: '?url', import: 'default' }))
const medidas = Object.values(
  import.meta.glob<Record<string, [number, number]>>('../assets/fotos/medidas.json', { eager: true, import: 'default' }),
)[0] ?? {}
const otros = url(import.meta.glob<string>('../assets/medios/*.{m4a,mp4,webm}', { eager: true, query: '?url', import: 'default' }))
const retratoUrl = Object.values(
  import.meta.glob<string>('../assets/retrato.webp', { eager: true, query: '?url', import: 'default' }),
)[0]

const sin = new Set(
  (() => {
    try {
      return (new URLSearchParams(location.search).get('sin') || '').split(',').filter(Boolean)
    } catch {
      return []
    }
  })(),
)

export type NombreFoto = 'reyes' | 'infancia' | 'abuela' | 'bodega' | 'mj-novios' | 'mj-boda' | 'retrato'

export interface Foto {
  avif?: string
  webp: string
  w: number
  h: number
}

export function foto(n: NombreFoto): Foto | null {
  if (sin.has('fotos') || sin.has(n)) return null
  if (n === 'retrato') return retratoUrl ? { webp: retratoUrl, w: 900, h: 1125 } : null
  const webp = fotosWebp[`${n}.webp`]
  const m = medidas[n]
  if (!webp || !m) return null
  return { avif: fotosAvif[`${n}.avif`], webp, w: m[0], h: m[1] }
}

/** URL de la voz de la abuela (o null). */
export const vozUrl = (): string | null => (sin.has('voz') ? null : otros['voz.m4a'] ?? null)
/** Fuentes del vídeo "Buenos días": MP4 (H.264, el del iPhone) y WebM de respaldo. Vacío si no hay. */
export const videoFuentes = (): { src: string; type: string }[] =>
  sin.has('video')
    ? []
    : [
        { src: otros['buenos-dias.mp4'], type: 'video/mp4' },
        { src: otros['buenos-dias.webm'], type: 'video/webm' },
      ].filter((f) => f.src)

/** <picture> con AVIF + WebP. La imagen empieza transparente y se muestra al cargar. */
export function picture(f: Foto, alt: string, cls = '') {
  return `<picture class="${cls}">${f.avif ? `<source srcset="${f.avif}" type="image/avif">` : ''}<img src="${f.webp}" width="${f.w}" height="${f.h}" alt="${alt}" decoding="async" draggable="false"></picture>`
}

/** Precarga (descarga y decodifica) las imágenes para que no aparezcan a medias. */
export function precargar(...lista: (Foto | null)[]) {
  for (const f of lista) {
    if (!f) continue
    const img = new Image()
    img.decoding = 'async'
    // el navegador elige: si soporta AVIF, el <picture> pedirá ese
    img.src = supportsAvif && f.avif ? f.avif : f.webp
    void img.decode?.().catch(() => {})
  }
}

let supportsAvif = false
{
  const t = new Image()
  t.onload = () => (supportsAvif = t.width > 0)
  t.src =
    'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A='
}
