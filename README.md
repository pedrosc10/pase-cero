# Pase Cero

Experiencia web *mobile-first* hecha a mano para una persona concreta. Si no eres esa persona, no hay nada que ver aquí.

## Desarrollo

```bash
npm install
npm run dev          # http://localhost:5173 (y en la red local con --host)
npm run build        # tipos + build + comprobación anti-spoiler
npm test             # recorrido completo con Playwright → qa/shots/ (capturas y tiempos.json)
npx playwright test --project=iphone-390x844   # solo el iPhone de Antonio (principal)
```

## Fotos, voz y vídeo

Los **originales** van en `assets-fuente/` y **nunca se suben al repo** (`.gitignore`). Se preparan con:

```bash
npm run medios
```

que genera en `src/assets/` las versiones optimizadas y **sin metadatos** (EXIF/GPS), que sí se suben:

| Original en `assets-fuente/` (cualquier extensión) | Pantalla | Qué se hace |
|---|---|---|
| `reyes.*` | 6 de enero | AVIF + WebP, sin ampliar nunca (800×600) |
| `infancia.*` (opcional) | Recuerdos | AVIF + WebP, máx. 1170 px de ancho |
| `antonio-bodega.*` | Su camino | recorte de la interfaz de Instagram |
| `antonio-mj.*` → `antonio-mj-2.*` | Su camino | recorte del icono de usuario / borde gris |
| `abuela.*` | La abuela | sin recortes; solo se suaviza el destello |
| `abuela-audio.*` | La abuela | recorte de silencios, pico a −1 dBFS (sin compresión), fundidos mínimos, AAC |
| `tio-javier.*` | Tu padre | MP4 H.264 sin audio + WebM de respaldo |

Si falta cualquiera, la web sigue funcionando (la pantalla se adapta, sin huecos ni textos que dependan de él).
Para probar las alternativas sin borrar nada: `…/pase-cero/?sin=fotos,voz,video` (o un nombre: `?sin=abuela`).

El tratamiento de las fotos (tono cálido leve, viñeta suave y grano fino) se aplica en CSS, igual para todas
(`.h-img img, .ab-foto img` en `src/styles/scenes.css`).

## Editar textos y tiempos

Todo lo que se lee en pantalla está en **`src/config.ts`**. Cambia el texto, guarda y haz `git push`: GitHub Actions vuelve a publicar solo (1–2 min).

- Cada pantalla tiene sus `frases`, que salen una tras otra; el tiempo de la pantalla (`duraciones`) se reparte solo según lo largas que sean.
- Marcado ligero: `_cursiva_`, `*resaltado*` y `\n` (salto de línea).
- La abuela no tiene duración fija: se adapta al audio. Los silencios están en `abuela` (`antesDeLaVoz`, `silencioTrasLaVoz`, `tiempoLinea`).
- `transiciones` → la transición de salida de cada pantalla: `fundido`, `desliza`, `oro`, `quemar`.
- Los textos que darían spoiler van en base64 dentro de `secreto('…')`:
  - codificar: `npm run secreto -- "Texto nuevo"` → pega el resultado en config.
  - leer: `npm run secreto -- --leer "base64…"`.
- `vale.nota` → nota del vale (`''` para ocultarla).

## Emblema

`assets-fuente/jardin-bordado.jpg` es la foto del bordado. El emblema ya está vectorizado en
`assets-fuente/emblema-jardin.svg` (silueta fiel) y `assets-fuente/emblema-jardin-trazos.svg` (trazos ordenados para animar).
Para regenerarlo: `node scripts/vectorize.mjs` (deja comprobaciones superpuestas sobre la foto en `qa/`).

## Retrato (pantalla «Primos»)

`npm run retrato -- ruta/al/retrato.png` → `src/assets/retrato.webp` (4:5, 900×1125).

## QR

`npm run qr` genera en `qr/` el QR plano (SVG/PNG, corrección H), la versión con diseño y el imprimible de 8×8 cm
(PDF/PNG con marcas de corte), y verifica que todos se leen correctamente. La URL no cambia.

## Créditos técnicos

- Animación: [GSAP](https://gsap.com) (licencia "Standard No Charge", gratuita, incluidos plugins).
- Tipografías libres autoalojadas (Fontsource, SIL OFL): Cormorant Garamond, Cormorant SC, Anton, IBM Plex Mono.
- Música y efectos: 100 % sintetizados en tiempo real con Web Audio API (acordes y notas de "piano de fieltro"
  generados con osciladores; ruido filtrado). Ningún archivo de música, sin derechos de terceros.
- Único audio grabado: la voz de la abuela (archivo familiar).
- Ilustraciones: SVG propios. Efectos (polvo en la luz, ascuas, ceniza, hilo): Canvas 2D generativo.
- Herramientas de build: [potrace](https://www.npmjs.com/package/potrace), [sharp](https://sharp.pixelplumbing.com),
  [ffmpeg-static](https://www.npmjs.com/package/ffmpeg-static).
