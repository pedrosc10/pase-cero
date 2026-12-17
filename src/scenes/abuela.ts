import { gsap } from 'gsap'
import { config } from '../config'
import { md } from '../core/dom'
import { emblemaBordable, loadEmblema, prepararTrazos, puntosTrazos } from '../core/emblema'
import { foto, picture, vozUrl } from '../core/medios'
import type { Scene } from '../core/scenes'

/** Duración de cada grupo de trazos en el bordado (s). */
const FASES: Record<string, number> = { casas: 1.8, palmeras: 2.2, detalles: 0.8, el: 0.7, jardin: 1.6 }

/**
 * La abuela → El Jardín, como UNA sola escena (dos segmentos en la barra).
 *  1. Su foto entra despacio, con dos frases (enlazan con el día de la boda).
 *  2. La foto sola un momento. Suena su voz (y su frase, como subtítulo).
 *  3. Silencio (configurable, no se recorta).
 *  4. La respuesta a su pregunta.
 *  5. La luz de la foto se vuelve hilo y se borda el emblema.
 * La duración no es fija: se adapta a lo que dura el audio.
 */
export const abuela: Scene = {
  id: 'abuela',
  progress: true,
  pausable: true,
  segmentos: ['jardin'],
  out: () => config.transiciones.jardin,
  mount(ctx) {
    const a = config.abuela
    const j = config.jardin
    const { el, audio, fx, reduced } = ctx
    const f = foto('abuela')
    const hayVoz = !!vozUrl()
    document.body.classList.add('modo-tarde', 'modo-abuela')
    ctx.cleanup(() => document.body.classList.remove('modo-tarde', 'modo-abuela', 'modo-oro'))
    el.classList.add(f ? 'con-foto' : 'sin-foto')
    fx.setFire(0)
    fx.setSmoke(0)
    fx.setPolvo(0.3)
    audio.fire(0, 1)
    audio.musicaNivel(0.4, 3, 0.25)

    el.innerHTML = `
      <div class="ab-centro">
        ${f ? `<div class="ab-foto">${picture(f, a.alt || `${a.nombre} con Antonio`)}</div>` : '<div class="ab-luz" aria-hidden="true"></div>'}
        <div class="ab-emblema"></div>
      </div>
      <div class="ab-txt" aria-live="polite">
        ${a.frases.map((f) => `<p class="ab-f">${md(f)}</p>`).join('')}
        ${hayVoz ? `<p class="ab-sub" lang="es">«${md(a.subtitulo.replace(/[«»"]/g, ''))}»</p>` : ''}
        <p class="ab-linea">${md(a.respuesta)}</p>
        <p class="ab-j1">${md(j.linea)}</p>
        <p class="ab-j2">${md(j.bienvenida)}</p>
      </div>
    `
    const fotoBox = el.querySelector<HTMLElement>('.ab-foto, .ab-luz')!
    const img = el.querySelector<HTMLElement>('.ab-foto img')
    const sub = el.querySelector<HTMLElement>('.ab-sub')
    const linea = el.querySelector<HTMLElement>('.ab-linea')!
    const j1 = el.querySelector<HTMLElement>('.ab-j1')!
    const j2 = el.querySelector<HTMLElement>('.ab-j2')!
    const holder = el.querySelector<HTMLElement>('.ab-emblema')!
    const fs = Array.from(el.querySelectorAll<HTMLElement>('.ab-f'))
    gsap.set([...fs, sub, linea, j1, j2].filter(Boolean), { autoAlpha: 0 })
    gsap.set(fotoBox, { autoAlpha: 0 })

    const t = ctx.tl()
    t.to(fotoBox, { autoAlpha: 1, duration: 2.6, ease: 'power1.inOut' }, 0.2)
    if (img && !reduced) {
      // ken burns casi imperceptible: la foto respira
      const kb = gsap.fromTo(img, { scale: 1 }, { scale: 1.025, duration: 24, ease: 'none' })
      ctx.cleanup(() => kb.kill())
    }

    // las frases, despacio (tiempo según lo largas que sean); luego la foto sola
    let tf = 1.0
    fs.forEach((f, i) => {
      const d = 1.8 + 0.3 * a.frases[i].split(/\s+/).length
      if (i > 0) t.to(fs[i - 1], { autoAlpha: 0, y: -6, duration: 0.6, ease: 'power1.in' }, tf - 0.4)
      t.fromTo(f, { autoAlpha: 0, y: reduced ? 0 : 8 }, { autoAlpha: 1, y: 0, duration: 1.3, ease: 'power2.out' }, tf + (i > 0 ? 0.3 : 0))
      tf += d
    })
    if (fs.length) t.to(fs[fs.length - 1], { autoAlpha: 0, duration: 0.9, ease: 'power1.in' }, tf - 0.6)
    const inicioVoz = tf + a.antesDeLaVoz

    // segmento de la abuela: se estima y se reajusta al conocer el audio
    const estimar = (dv: number) => inicioVoz + dv + a.silencioTrasLaVoz + a.tiempoRespuesta
    const seg = ctx.segmento('abuela', estimar(a.duracionVozSinAudio))

    // la voz se decodifica ya (se descargó antes); suena en su momento
    const vozP = audio.voz()
    let buf: AudioBuffer | null = null
    let listo = false
    void vozP.then((b) => {
      buf = b
      listo = true
    })

    const sonar = (esperado = 0) => {
      // si aún se está decodificando, esperamos un poco (nunca más de 1,5 s)
      if (!listo && esperado < 1500) {
        ctx.after(100, () => sonar(esperado + 100))
        return
      }
      let retardo = 0
      let dv: number = a.duracionVozSinAudio
      if (buf) {
        const r = audio.reproducirVoz(buf)
        if (r >= 0) retardo = r
        dv = buf.duration
      }
      const total = estimar(dv) + retardo
      seg?.duration(total)
      // su frase, como subtítulo (para que se entienda aunque el iPhone esté en silencio)
      if (sub) {
        ctx.after(retardo * 1000, () => {
          gsap.fromTo(sub, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' })
        })
      }
      // después de su voz: silencio (no se recorta). El resto sigue bajo.
      ctx.after((retardo + dv) * 1000, () => audio.duck(0.3, 1.2))
      // la respuesta
      ctx.after((retardo + dv + a.silencioTrasLaVoz) * 1000, () => {
        if (sub) gsap.to(sub, { autoAlpha: 0.55, duration: 1.6 })
        gsap.fromTo(linea, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 1.6, ease: 'power2.out' })
        audio.duck(1, 4)
        audio.musicaNivel(0.6, 4, 0.45)
      })
      // y la luz se vuelve hilo
      ctx.after((retardo + dv + a.silencioTrasLaVoz + a.tiempoRespuesta) * 1000, jardin)
    }
    ctx.after(inicioVoz * 1000, () => sonar())

    // ───────────── El Jardín ─────────────
    const jardin = () => {
      const D = config.duraciones.jardin
      ctx.segmento('jardin', D)
      ctx.after(D * 1000, () => ctx.next())
      document.body.classList.add('modo-oro')
      audio.musicaNivel(0.85, 5, 0.75)
      fx.setPolvo(0.55)
      const r = ctx.rectOf(fotoBox)
      gsap.to([sub, linea].filter(Boolean), { autoAlpha: 0, y: -6, duration: 1.2, ease: 'power1.in' })
      gsap.to(fotoBox, { autoAlpha: 0, duration: 2.4, ease: 'power1.inOut', delay: 0.4 })
      void bordar(r)
    }

    // el emblema se prepara al montar (momento tranquilo), no al empezar a bordar:
    // medir cientos de trazos provoca un tirón que no debe caer en plena transición
    // opacidad mínima (no 0): así el navegador lo pinta ya una vez y cachea el patrón del hilo
    gsap.set(holder, { opacity: 0.001 })
    const preparado = loadEmblema().then((d) => {
      holder.innerHTML = emblemaBordable(d, j.alt)
      const svg = holder.querySelector<SVGSVGElement>('svg')!
      return {
        svg,
        trazos: prepararTrazos(svg),
        relleno: svg.querySelector<SVGPathElement>('.relleno')!,
        brillo: svg.querySelector<SVGRectElement>('.brillo')!,
      }
    })

    const bordar = async (desde: DOMRect) => {
      const { svg, trazos, relleno, brillo } = await preparado

      // la luz de la foto se vuelve hilo: viaja solo hasta las casas (lo primero que se borda)
      const st = ctx.stage.getBoundingClientRect()
      const pts = puntosTrazos(svg, reduced ? 40 : 16, reduced ? 200 : 650, ['casas']).map((p) => ({ x: p.x - st.left, y: p.y - st.top }))
      const zona = { x: desde.x + desde.width * 0.1, y: desde.y + desde.height * 0.1, w: desde.width * 0.8, h: desde.height * 0.8 }
      fx.forge(pts, 2.2, true, zona)

      const b = ctx.tl({ delay: 1.2 })
      b.fromTo(holder, { opacity: 0.001 }, { opacity: 1, duration: 0.6 }, 0)
      b.add(() => fx.releaseForge(1.6), 1)
      let t = 0.2
      for (const g of ['casas', 'palmeras', 'detalles', 'el', 'jardin']) {
        const grupo = trazos.filter((x) => x.g === g)
        if (!grupo.length) continue
        const total = grupo.reduce((acc, x) => acc + x.L, 0) || 1
        let acc = 0
        const dur = reduced ? FASES[g] * 0.5 : FASES[g]
        for (const x of grupo) {
          const start = t + (acc / total) * dur * 0.75
          const len = Math.max(0.18, (x.L / total) * dur * 1.6)
          b.to(x.el, { strokeDashoffset: 0, duration: len, ease: 'power1.inOut' }, start)
          acc += x.L
        }
        b.add(() => audio.stitch(dur), t)
        t += dur + 0.15
      }
      // primera línea del Jardín mientras se borda
      b.fromTo(j1, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 1.3, ease: 'power2.out' }, 1.4)
      // fidelidad final: la silueta exacta del bordado
      b.to(relleno, { opacity: 1, duration: 0.9, ease: 'power2.out' }, t)
      b.fromTo(brillo, { opacity: 0, x: 0 }, { opacity: 1, x: svg.viewBox.baseVal.width * 1.5, duration: 1.8, ease: 'power2.inOut' }, t + 0.2)
      b.to(brillo, { opacity: 0, duration: 0.3 }, t + 1.7)
      b.add(() => {
        audio.yes()
        ctx.haptic(16)
        holder.classList.add('bordado')
      }, t + 0.3)
      // con la silueta ya entera, los hilos de debajo sobran: dejar de pintarlos aligera mucho
      b.add(() => {
        const h = svg.querySelector<SVGGElement>('.hilos')
        if (h) h.style.display = 'none'
      }, t + 1.0)
      b.to(j1, { autoAlpha: 0, y: -6, duration: 0.6 }, t + 0.3)
      b.fromTo(j2, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'expo.out' }, t + 0.9)
    }
  },
}
