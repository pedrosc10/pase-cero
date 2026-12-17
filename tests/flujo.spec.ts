import { expect, test, type Page } from '@playwright/test'
import fs from 'node:fs'

/**
 * Secuencia automática completa, como la verá Antonio:
 * solo dos interacciones (mantener pulsado al inicio y rascar al final).
 * Capturas en qa/shots/<dispositivo>/ y cronometraje en tiempos.json.
 */
test.setTimeout(300_000)

const ESCENAS = ['reyes', 'recuerdos', 'camino', 'abuela', 'primos', 'javier']

test('secuencia completa', async ({ page }, info) => {
  const dir = `qa/shots/${info.project.name}`
  const r = await recorrido(page, dir, '')
  // la voz de la abuela se descarga (y solo se reproduce en su pantalla)
  expect(r.peticiones.some((u) => u.endsWith('.m4a'))).toBe(true)
  expect(r.videoSono).toBe(true)
})

/** Las alternativas: sin fotos, sin voz y sin vídeo la secuencia sigue completa y sin huecos. */
test('sin fotos, voz ni vídeo', async ({ page }, info) => {
  test.skip(info.project.name !== 'iphone-390x844', 'solo en el dispositivo principal')
  const r = await recorrido(page, `qa/shots/${info.project.name}-sin-medios`, '?sin=fotos,voz,video')
  expect(r.peticiones.some((u) => /\.(m4a|mp4|avif|webp)$/.test(u) && !u.includes('emblema'))).toBe(false)
})

async function recorrido(page: Page, dir: string, query: string) {
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  let n = 0
  const shot = async (name: string) => {
    await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${name}.png` })
  }
  const errors: string[] = []
  const peticiones: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('request', (r) => peticiones.push(r.url()))
  const tiempos: Record<string, number> = {}
  let t0 = 0
  const marca = (k: string) => (tiempos[k] = Math.round((Date.now() - t0) / 100) / 10)
  // 60 s: WebKit en Linux (sin GPU) renderiza más lento y GSAP estira los tiempos
  const escena = async (id: string, timeout = 60_000) => {
    await page.waitForSelector(`[data-scene="${id}"]`, { timeout })
    marca(id)
  }

  await page.goto('./' + query)
  await expect(page).toHaveTitle('Para Antonio')
  await page.waitForTimeout(2200)
  await shot('entrada')

  // ── Interacción 1: mantener pulsado ──
  t0 = Date.now()
  await hold(page, '[data-testid="encender"]', 2300)

  let videoSono = false
  for (const id of ESCENAS) {
    await escena(id)
    if (id === 'recuerdos') {
      // pausa por toque (opcional)
      await page.waitForTimeout(1500)
      await tapCentro(page)
      await expect(page.locator('body')).toHaveClass(/pausado/)
      await page.waitForTimeout(300)
      await shot('pausa')
      await page.waitForTimeout(800)
      await tapCentro(page)
      await expect(page.locator('body')).not.toHaveClass(/pausado/)
    }
    if (id === 'abuela') {
      await page.waitForTimeout(3500)
      await shot('abuela-frase')
      await page.waitForTimeout(11000)
      await shot('abuela-voz')
      await page.waitForTimeout(5500)
      await shot('abuela-respuesta')
      await escenaSegmento(page, 'jardin')
      marca('jardin')
      await page.waitForTimeout(5500)
      await shot('jardin-bordando')
      await page.waitForTimeout(5000)
      await shot('jardin-final')
      continue
    }
    if (id === 'javier') {
      await page.waitForTimeout(2500)
      await shot('javier-intro')
      await page.waitForTimeout(5500)
      await shot('javier-gif')
      videoSono = await page.evaluate(() => {
        const v = document.querySelector<HTMLVideoElement>('.cm-gif video')
        return !!v && !v.paused && v.currentTime > 0
      })
      await page.waitForTimeout(16000)
      await shot('javier-chat')
      continue
    }
    // dos capturas por pantalla: al principio y hacia el final
    await page.waitForTimeout(2600)
    await shot(`${id}-a`)
    await page.waitForTimeout(id === 'camino' ? 9000 : 4800)
    await shot(`${id}-b`)
    if (id === 'camino') {
      await page.waitForTimeout(12000)
      await shot(`${id}-c`)
    }
  }

  // ── Revelación ──
  await escena('revelacion')
  await page.waitForTimeout(700)
  await shot('rev-redoble')
  await page.waitForTimeout(6000)
  await shot('rev-ceniza')
  marca('ceniza-lista')
  // ── Interacción 2: rascar ──
  const box = (await page.locator('[data-testid="rascar-final"]').boundingBox())!
  await page.mouse.move(box.x + 10, box.y + 10)
  await page.mouse.down()
  for (let row = 0; row < 8; row++) {
    const y = box.y + 10 + (row * (box.height - 20)) / 7
    await page.mouse.move(box.x + (row % 2 ? box.width - 10 : 10), y, { steps: 12 })
    if (row === 3) await shot('rev-rascando')
  }
  await page.mouse.up()
  marca('rascado')
  await page.waitForTimeout(2400)
  await shot('rev-final')

  // ── Vale ──
  await escena('vale', 15_000)
  await page.waitForTimeout(4200)
  await shot('vale')
  await page.locator('.scene-vale').evaluate((e) => e.scrollTo(0, e.scrollHeight))
  await page.waitForTimeout(400)
  await shot('vale-botones')
  const llegar = await page.getAttribute('[data-testid="llegar"]', 'href')
  expect(llegar).toMatch(/maps\.apple\.com|google\.com\/maps/)
  expect(await page.getAttribute('[data-testid="instagram"]', 'href')).toContain('instagram.com/')
  await expect(page.locator('.vale-retrato, .ticket img')).toHaveCount(0) // sin retrato en el vale

  // persistencia: recargar y ofrecer continuar
  await page.reload()
  await page.waitForTimeout(1200)
  await hold(page, '[data-testid="encender"]', 2300)
  await page.locator('[data-testid="continuar"]').waitFor({ state: 'visible', timeout: 5000 })

  fs.writeFileSync(`${dir}/tiempos.json`, JSON.stringify(tiempos, null, 2))
  console.log(dir, JSON.stringify(tiempos))
  expect(errors, errors.join('\n')).toEqual([])
  return { peticiones, videoSono }
}

/** Espera a que empiece a llenarse un segmento de la barra (escenas con varios segmentos). */
async function escenaSegmento(page: Page, id: string) {
  await page.waitForFunction(
    (sid) => {
      const i = document.querySelector<HTMLElement>(`#historias span[data-id="${sid}"] i`)
      if (!i) return false
      const m = /matrix\(([^,]+)/.exec(getComputedStyle(i).transform)
      return !!m && Number(m[1]) > 0.01
    },
    id,
    { timeout: 60_000 },
  )
}

async function tapCentro(page: Page) {
  const v = page.viewportSize()!
  await page.mouse.click(v.width / 2, v.height * 0.5)
}

async function hold(page: Page, sel: string, ms: number) {
  const b = (await page.locator(sel).boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(ms)
  await page.mouse.up()
}
