/**
 * ─────────────────────────────────────────────────────────────
 *  PASE CERO · Configuración central
 * ─────────────────────────────────────────────────────────────
 *  Todo lo que se lee en pantalla está aquí, y también cuánto dura
 *  cada pantalla. Cambia lo que quieras sin tocar la lógica y vuelve
 *  a desplegar (ver README.md).
 *
 *  La experiencia es una SECUENCIA AUTOMÁTICA tipo stories. Solo hay
 *  dos interacciones: mantener pulsado al principio y rascar la ceniza
 *  al final. Un toque en cualquier momento pausa/reanuda.
 *
 *  Cada pantalla tiene una lista de FRASES (`frases`): van saliendo una
 *  tras otra (cada una sustituye a la anterior). El tiempo de la pantalla
 *  (`duraciones`) se reparte solo entre sus frases según lo largas que
 *  sean: si alargas un texto, sube un poco su duración.
 *
 *  Marcado ligero en los textos:
 *    _texto_   → cursiva
 *    *texto*   → resaltado (dorado; ascua en la parte final)
 *    \n        → salto de línea
 *
 *  SECRETOS: los textos que darían spoiler van en base64 dentro
 *  de `secreto('...')`. Para generar uno nuevo:
 *      npm run secreto -- "Tu texto"
 *  Para leer uno:
 *      npm run secreto -- --leer "VmVud..."
 * ─────────────────────────────────────────────────────────────
 */

/** Marca un valor en base64. Se decodifica solo en tiempo de ejecución. */
const secreto = (b64: string) => ({ b64 }) as const
export type Secreto = ReturnType<typeof secreto>

export type Transicion = 'fundido' | 'desliza' | 'oro' | 'quemar'

export const config = {
  /** Nombres. */
  para: 'Antonio',
  de: 'Pedrito',

  /** Títulos visibles en la pestaña / al compartir (¡sin spoilers!). */
  meta: {
    tituloPestana: 'Para Antonio',
  },

  /**
   * ⏱  DURACIÓN DE CADA PANTALLA (segundos), calculada por cantidad de texto
   * (~1,4 s por frase + ~0,3 s por palabra) y con más aire en la parte lenta.
   */
  duraciones: {
    reyes: 10,
    recuerdos: 15,
    camino: 27,
    jardin: 15,
    primos: 7,
    // "Tu padre" no tiene una duración fija: sale de sus tiempos (ver `javier.tiempos`).
    /** Tras rascar la revelación, segundos hasta pasar al vale. */
    revelacionTrasRascar: 5,
  },

  /**
   * Transición de SALIDA de cada pantalla hacia la siguiente:
   *   fundido (suave, a negro) · desliza (rápida, entre stories)
   *   oro (barrido de hilo dorado) · quemar (frente de brasas)
   */
  transiciones: {
    entrada: 'fundido',
    reyes: 'fundido',
    recuerdos: 'fundido',
    camino: 'fundido', // de la boda a la abuela
    jardin: 'oro',
    primos: 'fundido',
    javier: 'quemar', // vuelve la brasa: el regalo
    revelacion: 'quemar',
  } satisfies Record<string, Transicion>,

  // ── 0 · Entrada (interacción 1) ─────────────────────────────
  entrada: {
    titulo: 'Para Antonio.',
    /** Guasa por lo que tiene en la caja. */
    guasa: 'Sí, es un entrecot. Luego lo entiendes.',
    instruccion: 'Mantén pulsado para empezar',
    avisoSonido: 'Mejor con sonido',
    avisoSilencio: 'Si no oyes nada, quita el modo silencio del iPhone',
    continuar: 'Continuar donde lo dejaste',
    empezarDeNuevo: 'Empezar de nuevo',
  },

  /** Indicador de pausa (al tocar la pantalla). */
  pausa: {
    texto: 'En pausa · toca para seguir',
  },

  // ── 1 · 6 de enero (foto: reyes) ────────────────────────────
  reyes: {
    antetitulo: '6 de enero',
    frases: [
      'Desde pequeños, el día de Reyes\nlo hemos vivido con _ilusión_.',
      'Como me recuerda mi madre cada año:\nqué bonito es mantener esa ilusión\naun siendo mayores.',
    ],
    alt: 'Desayuno de Reyes con toda la familia',
  },

  recuerdos: {
    frases: [
      'Son muchos los momentos vividos en el Jardín que se nos quedaron grabados en la memoria…',
      '…y alguno, grabado en mi rodilla.',
      'Partidos hasta las tantas:\nfútbol, FIFA, ping-pong…',
      'Lástima que siempre perdieras *a todo*.',
    ],
    /** Foto de infancia (opcional: si no está, la pantalla es solo texto). */
    alt: 'Antonio y Pedrito de chicos',
  },

  /** Su camino: de la escuela a la boda. Las fotos cambian en la frase indicada (desde 0). */
  camino: {
    frases: [
      '2015.\nEscuela de Hostelería de Sevilla.',
      'Allí empezó el oficio…\ny allí conociste a MJ.',
      'Atrio.',
      'Estrellas Michelin. Dani García.\nRamón Freixa. _Sumiller._',
      'Y luego, Madrid.\nSeis años, los dos juntos.',
      'Atado a un horario hostelero\nque impedía visitas asiduas.',
      '13 de junio de 2026.\n_Sí, quiero._',
    ],
    /** La foto de la bodega abre la pantalla; vuelve en "Atrio." (donde se hizo). */
    fotoNoviosDesde: 1,
    fotoBodegaDesde: 2,
    fotoBodaDesde: 6,
    altNovios: 'Antonio y MJ',
    altBodega: 'Antonio en la bodega de Atrio',
    altBoda: 'Antonio y MJ el día de su boda',
  },

  abuela: {
    /** Cómo se la nombra en los textos. */
    nombre: 'la abuela',
    /** Lo que se lee con su foto, antes de su voz (enlaza con el día de la boda). */
    frases: [
      'A ella le habría encantado estar ese día\ny verte tan feliz.',
      'Pero de algo estamos seguros:\nestá muy orgullosa de todos nosotros.',
    ],
    /** Subtítulo de su audio (solo se muestra si el audio está). Es lo que dice, palabra por palabra. */
    subtitulo: 'Dime cómo estás, Antonio.',
    /** Segundos de foto sola, sin texto, antes de que suene su voz. */
    antesDeLaVoz: 1.8,
    /** Si no hay audio, cuánto se supone que dura (para los tiempos). */
    duracionVozSinAudio: 2.5,
    /** Silencio después de su frase, antes de la respuesta. NO recortar. */
    silencioTrasLaVoz: 3.6,
    /** La respuesta a su pregunta. */
    respuesta: 'Feliz, abuela.\nY de vuelta en el Jardín.',
    /** Segundos que se queda la respuesta antes de bordarse el emblema. */
    tiempoRespuesta: 4,
    alt: 'La abuela con Antonio',
  },
  jardin: {
    /** Mientras se borda el emblema. */
    linea: 'Cuatro casas\ny El Jardín de los Caraballos.',
    /** Cuando termina de bordarse. */
    bienvenida: 'Qué alegría teneros\npor aquí de nuevo.',
    alt: 'Emblema de El Jardín: cuatro casas con tejados en zigzag, dos palmeras y el nombre escrito a mano',
  },

  primos: {
    frases: ['Primos hermanos…', '…aunque más _hermanos_ que primos.'],
    alt: 'Retrato de Antonio y Pedrito',
  },

  // ── 8 · Tu padre (vídeo "Buenos días", en una burbuja) ──────
  javier: {
    intro: 'En el Jardín, las mejores cosas empiezan\ncon un mensaje de tu padre por la mañana…',
    /**
     * Conversación del grupo (diseño propio, no imita ninguna app).
     * `gif: true` → el vídeo "Buenos días". `yo: true` → mensaje mío (a la derecha).
     */
    chat: [
      { de: 'Tito Javier', gif: true },
      { de: 'Tito Javier', texto: 'Para celebrar el 6 de enero y además el regreso de Antonio y MJ, prepararemos el chuletón a la brasa' },
      { de: 'Primo Antonio', texto: '¡Yo me apunto!' },
      { de: 'Primo Antonio', texto: 'Y pongo el vino' },
      { de: 'Yo', yo: true, texto: 'Antonio, no te jartes de carne porque tengo otra sorpresa…' },
    ],
    frases: ['Porque aquí todo se celebra\nalrededor de una mesa.', 'Y tu vuelta, también.'],
    /** Segundos. Cada mensaje se queda: base + porPalabra × palabras (el GIF, `gif`). */
    tiempos: { intro: 5, escribiendo: 0.65, base: 1.0, porPalabra: 0.22, gif: 2.9, trasChat: 0.8, frases: [3.4, 3] },
    alt: 'Tu padre con un megáfono: «Buenos días»',
  },

  revelacion: {
    antetitulo: 'Para celebrarlo',
    /** Momento de grupo antes de la cuenta atrás. */
    preparados: 'Primos: redoble.',
    instruccion: 'Rasca la ceniza',
    /** Solo aparece si en ~20 s no ha rascado (para no atascarse nunca). */
    ayuda: 'Soplar la ceniza',
    linea1: secreto('VW5hIGNvbWlkYSBlbg=='),
    nombre: secreto('VmVudGEgRWwgQ2Fycml0bw=='),
    pie: 'Desde 1972',
  },

  // ── 10 · Vale ──────────────────────────────────────────────
  vale: {
    cabecera: secreto('VmVudGEgRWwgQ2Fycml0bw=='),
    subcabecera: secreto('QXNhZG9yIGZhbWlsaWFy'), // + " · desde 1972"
    desde: 'desde 1972',
    numero: 'Comanda Nº 1972',
    /** Esquina superior derecha del ticket. */
    pase: 'Reyes 2027',
    para: 'Antonio',
    de: 'Pedrito',
    concepto: secreto('VW5hIGNvbWlkYSBlbiBWZW50YSBFbCBDYXJyaXRv'),
    fecha: 'A decidir juntos',
    /** Deja '' para ocultar la nota. */
    nota: 'Por tu vuelta al Jardín, primo.',
    sello: 'Invita Pedrito',
    gracias: 'Gracias por volver.',
    direccion: 'Barrio El Cercado, 41500 Alcalá de Guadaíra (Sevilla)',
    botones: {
      llegar: 'Cómo llegar',
      llegarGoogle: 'o en Google Maps',
      llegarApple: 'o en Apple Maps',
      instagram: 'Ver su Instagram',
      guardar: 'Guardar el vale',
      otraVez: 'Ver otra vez',
    },
    guardarAyuda: 'Mantén pulsada la imagen y elige «Guardar en Fotos»',
    cerrar: 'Cerrar',
  },

  /** Enlaces (en base64 para que no se vean en el código servido). */
  enlaces: {
    /** Búsqueda en mapas: nombre + dirección verificada. */
    mapsQuery: secreto(
      'VmVudGEgRWwgQ2Fycml0bywgQmFycmlvIEVsIENlcmNhZG8sIDQxNTAwIEFsY2Fsw6EgZGUgR3VhZGHDrXJhLCBTZXZpbGxh',
    ),
    instagramUsuario: secreto('dmVudGFlbGNhcnJpdG8='),
  },

  /** Emblema de El Jardín: muy sutil en la entrada (true/false). */
  emblemaEnEntrada: true,

  /** Placeholders: datos NO verificados que no se usan en la web. */
  pendientes: {
    horario: '', // TODO(Pedrito): no verificado, no se muestra
    telefono: '', // TODO(Pedrito): no verificado, no se muestra
  },
} as const

export type Config = typeof config
