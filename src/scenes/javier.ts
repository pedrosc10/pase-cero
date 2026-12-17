/**
 * Tu padre: una frase, la conversación del grupo (mensaje a mensaje, con
 * "escribiendo…") y el cierre. Diseño de chat propio: no imita ninguna app.
 * La duración sale de los tiempos de config.javier.tiempos.
 */
import { gsap } from 'gsap'
import { config } from '../config'
import { md } from '../core/dom'
import { videoFuentes } from '../core/medios'
import type { Scene } from '../core/scenes'

interface Msg {
  de: string
  texto?: string
  gif?: boolean
  yo?: boolean
}

const J = config.javier
const palabras = (s = '') => s.split(/\s+/).filter(Boolean).length

/** Calendario de la escena (segundos desde que empieza). */
function plan() {
  const T = J.tiempos
  const hayVideo = videoFuentes().length > 0
  const msgs = (J.chat as readonly Msg[]).filter((m) => !m.gif || hayVideo)
  let t = T.intro
  let antes: Msg | null = null
  const chat = msgs.map((m) => {
    // dos mensajes seguidos de la misma persona: apenas se "escribe"
    const seguido = antes?.de === m.de
    const escribe = t
    const aparece = t + (seguido ? T.escribiendo * 0.45 : T.escribiendo)
    t = aparece + (m.gif ? T.gif : T.base + T.porPalabra * palabras(m.texto))
    const r = { m, escribe, aparece, nombre: !m.yo && !seguido }
    antes = m
    return r
  })
  const finChat = t
  t += T.trasChat
  const frases = J.frases.map((_, i) => {
    const ini = t
    t += T.frases[i] ?? 3
    return ini
  })
  return { chat, finChat, frases, total: t }
}

export const javier: Scene = {
  id: 'javier',
  progress: true,
  pausable: true,
  duration: () => plan().total,
  out: () => config.transiciones.javier,
  mount(ctx) {
    const { el, fx, audio, reduced } = ctx
    const p = plan()
    const fuentes = videoFuentes()
    document.body.classList.add('modo-tarde')
    ctx.cleanup(() => document.body.classList.remove('modo-tarde'))
    fx.setFire(0)
    fx.setSmoke(0)
    fx.setPolvo(0.6)
    audio.fire(0, 1)
    audio.musicaNivel(0.7, 2.5, 0.5)

    const video = `<video muted playsinline autoplay loop preload="auto" disablepictureinpicture disableremoteplayback aria-hidden="true">${fuentes
      .map((f) => `<source src="${f.src}" type="${f.type}">`)
      .join('')}</video>`

    el.innerHTML = `
      <p class="jv-intro">${md(J.intro)}</p>
      <div class="chat" role="log" aria-live="polite">
        ${p.chat
          .map(
            ({ m, nombre }) => `
          <div class="cm${m.yo ? ' yo' : ''}">
            ${nombre ? `<p class="cm-de">${md(m.de)}</p>` : ''}
            <div class="cm-esc" aria-hidden="true"><i></i><i></i><i></i></div>
            ${
              m.gif
                ? `<div class="cm-b cm-gif" role="img" aria-label="${J.alt}">${video}</div>`
                : `<p class="cm-b">${md(m.texto ?? '')}</p>`
            }
          </div>`,
          )
          .join('')}
      </div>
      <div class="jv-frases" aria-live="polite">
        ${J.frases.map((f) => `<p class="h-frase">${md(f)}</p>`).join('')}
      </div>
    `
    const intro = el.querySelector<HTMLElement>('.jv-intro')!
    const chat = el.querySelector<HTMLElement>('.chat')!
    const filas = Array.from(el.querySelectorAll<HTMLElement>('.cm'))
    const frases = Array.from(el.querySelectorAll<HTMLElement>('.jv-frases .h-frase'))
    const v = el.querySelector<HTMLVideoElement>('.cm-gif video')
    gsap.set([intro, ...frases], { autoAlpha: 0 })
    gsap.set(filas, { height: 0, autoAlpha: 0 })
    el.querySelectorAll<HTMLElement>('.cm-b').forEach((b) => (b.style.display = 'none'))

    const tl = ctx.tl()
    tl.fromTo(intro, { autoAlpha: 0, y: reduced ? 0 : 10 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power2.out' }, 0.5)
    tl.to(intro, { autoAlpha: 0, y: -8, duration: 0.6, ease: 'power1.in' }, p.chat.length ? p.chat[0].escribe - 0.5 : p.frases[0] - 0.6)

    // altura de una fila: de la actual a la de su contenido (la conversación sube sola)
    const crecer = (fila: HTMLElement) => {
      const h0 = fila.offsetHeight
      gsap.set(fila, { height: 'auto' })
      const h1 = fila.offsetHeight
      gsap.fromTo(fila, { height: h0 }, { height: h1, duration: reduced ? 0.01 : 0.35, ease: 'power2.out' })
    }

    p.chat.forEach(({ m, escribe, aparece }, i) => {
      const fila = filas[i]
      const esc = fila.querySelector<HTMLElement>('.cm-esc')!
      const b = fila.querySelector<HTMLElement>('.cm-b')!
      tl.add(() => {
        gsap.set(fila, { autoAlpha: 1 })
        crecer(fila)
      }, escribe)
      tl.add(() => {
        esc.style.display = 'none'
        b.style.display = ''
        crecer(fila)
        if (!reduced) gsap.fromTo(b, { scale: 0.9, y: 8 }, { scale: 1, y: 0, duration: 0.45, ease: 'back.out(1.8)', transformOrigin: m.yo ? '100% 100%' : '0% 100%' })
        audio.pop()
        ctx.haptic(8)
        if (m.gif && v) void v.play().catch(() => {})
      }, aparece)
    })

    // fin de la conversación → cierre
    tl.to(chat, { autoAlpha: 0, y: reduced ? 0 : -16, duration: 0.8, ease: 'power1.in' }, p.finChat + 0.2)
    frases.forEach((f, i) => {
      const t = p.frases[i]
      if (i > 0) tl.to(frases[i - 1], { autoAlpha: 0, y: -6, duration: 0.45, ease: 'power1.in' }, t - 0.3)
      tl.fromTo(f, { autoAlpha: 0, y: reduced ? 0 : 10 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power2.out' }, t + (i > 0 ? 0.2 : 0))
    })

    if (v) {
      v.muted = true
      v.defaultMuted = true
      // la pausa por toque también para el vídeo
      const sync = () => (document.body.classList.contains('pausado') ? v.pause() : v.closest<HTMLElement>('.cm-b')!.style.display !== 'none' && void v.play().catch(() => {}))
      const mo = new MutationObserver(sync)
      mo.observe(document.body, { attributes: true, attributeFilter: ['class'] })
      ctx.cleanup(() => {
        mo.disconnect()
        v.pause()
        v.replaceChildren()
        v.load()
      })
    }
  },
}
