import { config } from '../config'
import { foto, precargar } from '../core/medios'
import type { Scene } from '../core/scenes'
import { abuela } from './abuela'
import { historia } from './historia'
import { javier } from './javier'
import { revelacion } from './revelacion'
import { vale } from './vale'

const D = config.duraciones
const T = config.transiciones

// ── 1 · 6 de enero ──
const reyes = historia({
  id: 'reyes',
  antetitulo: config.reyes.antetitulo,
  frases: config.reyes.frases,
  duracion: () => D.reyes,
  out: () => T.reyes,
  // 800×600: zoom mínimo para que no se pixele
  fotos: [{ foto: foto('reyes'), alt: config.reyes.alt, zoom: 1.015 }],
  musica: 0.75,
  clase: 'h-reyes',
})

// ── 2 · Recuerdos ──
const recuerdos = historia({
  id: 'recuerdos',
  frases: config.recuerdos.frases,
  duracion: () => D.recuerdos,
  out: () => T.recuerdos,
  // la foto de infancia, si está
  fotos: [{ foto: foto('infancia'), alt: config.recuerdos.alt, zoom: 1.03 }],
  musica: 0.85,
  clase: 'h-recuerdos',
})

// ── 3 · Su camino: de la escuela a la boda ──
const c = config.camino
const camino = historia({
  id: 'camino',
  frases: c.frases,
  duracion: () => D.camino,
  out: () => T.camino,
  ritmo: 'lento',
  fotos: [
    { foto: foto('bodega'), alt: c.altBodega, zoom: 1.03 },
    { foto: foto('mj-novios'), alt: c.altNovios, desde: c.fotoNoviosDesde, zoom: 1.04 },
    { foto: foto('bodega'), alt: c.altBodega, desde: c.fotoBodegaDesde, zoom: 1.04 },
    { foto: foto('mj-boda'), alt: c.altBoda, desde: c.fotoBodaDesde, zoom: 1.04 },
  ],
  musica: 0.65,
  clase: 'h-camino',
})

// ── 6 · Primos ──
const primos = historia({
  id: 'primos',
  frases: config.primos.frases,
  duracion: () => D.primos,
  out: () => T.primos,
  fotos: [{ foto: foto('retrato'), alt: config.primos.alt, zoom: 1.03 }],
  musica: 0.8,
  clase: 'h-primos',
})

/** Escenas tras la entrada (se cargan en diferido mientras se pulsa). */
export const resto: Scene[] = [reyes, recuerdos, camino, abuela, primos, javier, revelacion, vale]

// las fotos se descargan ya, en segundo plano, para que no aparezcan a medias
precargar(foto('reyes'), foto('infancia'), foto('bodega'), foto('mj-novios'), foto('mj-boda'), foto('abuela'), foto('retrato'))
