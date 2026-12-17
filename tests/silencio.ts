import { execSync } from 'node:child_process'

/**
 * Silencio en los tests (Linux con PipeWire): crea una salida de audio virtual
 * muda y los navegadores mandan ahí el sonido (PULSE_SINK, en playwright.config).
 * La app suena "de verdad" (mismo audio, mismos tiempos), pero no por los altavoces.
 */
export const SALIDA_MUDA = 'silencio-tests'

function idSalida(): string | null {
  const nodos = JSON.parse(execSync('pw-dump', { encoding: 'utf8' })) as {
    id: number
    info?: { props?: Record<string, unknown> }
  }[]
  const n = nodos.find((o) => o.info?.props?.['node.name'] === SALIDA_MUDA)
  return n ? String(n.id) : null
}

export default function globalSetup() {
  if (process.platform !== 'linux') return
  try {
    if (!idSalida()) {
      execSync(
        `pw-cli create-node adapter '{ factory.name=support.null-audio-sink node.name=${SALIDA_MUDA} ` +
          `media.class=Audio/Sink object.linger=true audio.position=[FL FR] }'`,
        { stdio: 'ignore' },
      )
    }
    if (!idSalida()) throw new Error('no se creó')
  } catch {
    console.warn('⚠ No se pudo crear la salida muda: los tests WebKit pueden sonar.')
    return
  }
  return () => {
    const id = idSalida()
    if (id) execSync(`pw-cli destroy ${id}`, { stdio: 'ignore' })
  }
}
