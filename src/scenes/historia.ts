/**
 * Pantalla tipo story: una o varias fotos (opcionales) con ken burns lento
 * y frases que van saliendo una tras otra. El tiempo de la pantalla se
 * reparte solo entre las frases según lo largas que sean.
 */
import { gsap } from 'gsap'
import type { Transicion } from '../config'
import { md } from '../core/dom'
import { picture, type Foto } from '../core/medios'
import type { Ctx, Scene } from '../core/scenes'

export interface FotoHist {
  foto: Foto | null
  alt: string
  /** Frase (índice) en la que aparece. */
  desde?: number
  /** Zoom final del ken burns (1.04 = +4 %). Bajo en fotos de poca resolución. */
  zoom?: number
}

export interface Historia {
  id: string
  antetitulo?: string
  frases: readonly string[]
  duracion: () => number
  out: () => Transicion
  fotos?: FotoHist[]
  /** Ritmo de las frases: 'lento' (parte íntima) o 'rapido' (stories). */
  ritmo?: 'lento' | 'normal' | 'rapido'
  /** Nivel de la música de fondo (0..1). */
  musica?: number
  clase?: string
  /** Gancho para añadir piezas propias (p. ej. la burbuja del vídeo). */
  extra?: (ctx: Ctx, api: HistoriaApi) => void
}

export interface HistoriaApi {
  /** Segundo en el que aparece la frase i. */
  inicio(i: number): number
  el: HTMLElement
}

/** Peso de lectura de una frase: base + palabras. */
const peso = (s: string) => 1.4 + s.split(/\s+/).filter(Boolean).length * 0.3

export function historia(h: Historia): Scene {
  return {
    id: h.id,
    progress: true,
    pausable: true,
    duration: h.duracion,
    out: h.out,
    mount(ctx) {
      const { el, fx, audio, reduced } = ctx
      const fotos = (h.fotos ?? []).filter((f) => f.foto)
      const ritmo = h.ritmo ?? 'normal'
      document.body.classList.add('modo-tarde')
      ctx.cleanup(() => document.body.classList.remove('modo-tarde'))
      el.classList.add('hist', fotos.length ? 'con-foto' : 'sin-foto', `ritmo-${ritmo}`)
      if (h.clase) el.classList.add(h.clase)
      fx.setFire(0)
      fx.setSmoke(0)
      fx.setPolvo(fotos.length ? 0.45 : 0.8)
      audio.fire(0, 1)
      audio.musicaNivel(h.musica ?? 0.8, 2.5, 0.5)
      // la voz de la abuela se decodifica con tiempo (idempotente)
      void audio.voz()

      el.innerHTML = `
        ${fotos.length ? `<div class="h-foto">${fotos.map((f, i) => `<div class="h-img" data-i="${i}">${picture(f.foto!, f.alt)}</div>`).join('')}</div>` : ''}
        <div class="h-txt">
          ${h.antetitulo ? `<p class="kicker h-k">${md(h.antetitulo)}</p>` : ''}
          <div class="h-frases" aria-live="polite">
            ${h.frases.map((f) => `<p class="h-frase">${md(f)}</p>`).join('')}
          </div>
        </div>
      `
      const frases = Array.from(el.querySelectorAll<HTMLElement>('.h-frase'))
      const imgs = Array.from(el.querySelectorAll<HTMLElement>('.h-img'))
      gsap.set(frases, { autoAlpha: 0 })
      gsap.set(imgs, { autoAlpha: 0 })

      // reparto del tiempo según la longitud de cada frase
      const D = h.duracion()
      const t0 = ritmo === 'rapido' ? 0.25 : 0.5
      const util = Math.max(1, D - t0 - (ritmo === 'rapido' ? 0.3 : 0.6))
      const pesos = h.frases.map(peso)
      const total = pesos.reduce((a, b) => a + b, 0) || 1
      const inicios: number[] = []
      let acc = t0
      for (const w of pesos) {
        inicios.push(acc)
        acc += (w / total) * util
      }

      const tl = ctx.tl()
      const entra = ritmo === 'rapido' ? 0.45 : ritmo === 'lento' ? 1.1 : 0.85
      const sale = ritmo === 'rapido' ? 0.22 : 0.45
      frases.forEach((f, i) => {
        const t = inicios[i]
        if (i > 0) tl.to(frases[i - 1], { autoAlpha: 0, y: -6, duration: sale, ease: 'power1.in' }, t - sale * 0.6)
        tl.fromTo(f, { autoAlpha: 0, y: reduced ? 0 : 10 }, { autoAlpha: 1, y: 0, duration: entra, ease: 'power2.out' }, t + (i > 0 ? sale * 0.5 : 0))
        // remate de guasa (*resaltado*): nota limpia y un pequeño golpe
        const hot = f.querySelector<HTMLElement>('.hot')
        if (hot && !reduced) {
          gsap.set(hot, { display: 'inline-block' })
          tl.fromTo(hot, { scale: 1.25 }, { scale: 1, duration: 0.5, ease: 'back.out(2.2)' }, t + 0.15)
          tl.add(() => {
            audio.acento()
            ctx.haptic(10)
          }, t + 0.15)
        }
      })

      // fotos: fundido largo y ken burns muy lento (la foto respira, no "se mueve")
      fotos.forEach((f, i) => {
        const box = imgs[i]
        const img = box.querySelector('img')!
        const t = f.desde ? inicios[Math.min(f.desde, inicios.length - 1)] - 0.3 : 0
        tl.to(box, { autoAlpha: 1, duration: i === 0 && !f.desde ? 1.4 : 1.8, ease: 'power1.inOut' }, Math.max(0, t))
        if (i > 0) tl.to(imgs[i - 1], { autoAlpha: 0, duration: 1.8, ease: 'power1.inOut' }, Math.max(0, t))
        if (!reduced) {
          const z = f.zoom ?? 1.05
          const dir = i % 2 ? -1 : 1
          gsap.set(img, { scale: 1, x: 0, y: 0 })
          const kb = gsap.to(img, { scale: z, x: dir * (z - 1) * 60, y: -(z - 1) * 40, duration: D + 1.5, ease: 'none' })
          ctx.cleanup(() => kb.kill())
        }
      })

      h.extra?.(ctx, { inicio: (i) => inicios[Math.min(i, inicios.length - 1)], el })
    },
  }
}
