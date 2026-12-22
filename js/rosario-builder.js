import { ORACIONES, MISTERIOS, LETANIAS_INVOCACIONES, PARTES } from "../data/rosario.js";

const AUDIO_BASE = "audio/rosario/";
const MISTERIOS_AUDIO_BASE = "audio/rosario/misterios/";

function oracionStep(id, tituloExtra) {
  const o = ORACIONES[id];
  return {
    id,
    titulo: tituloExtra || o.titulo,
    texto: o.texto,
    audioSrc: o.audio ? `${AUDIO_BASE}${id}.mp3` : null,
  };
}

export function buildRosarioSteps(mysteryKey, { incluirLetanias = false } = {}) {
  const set = MISTERIOS[mysteryKey];
  const steps = [];

  steps.push(oracionStep("senal_cruz", "Señal de la Cruz"));
  steps.push(oracionStep("contricion"));

  set.lista.forEach((misterio, mi) => {
    steps.push({
      id: `misterio-${mi}`,
      titulo: `${set.nombre} · ${misterio.titulo}`,
      texto: misterio.texto,
      audioSrc: `${MISTERIOS_AUDIO_BASE}${mysteryKey}-${mi + 1}.mp3`,
    });
    steps.push(oracionStep("padre_nuestro"));
    for (let i = 1; i <= 10; i++) {
      steps.push(oracionStep("ave_maria", `Ave María (${i} de 10)`));
    }
    steps.push(oracionStep("gloria"));
    steps.push(oracionStep("fatima"));
  });

  if (incluirLetanias) {
    steps.push(oracionStep("letania_intro", "Letanías (introducción)"));
    LETANIAS_INVOCACIONES.forEach((inv, i) => {
      steps.push({
        id: `letania-${i}`,
        titulo: "Letanías",
        texto: `${inv}, ruega por nosotros.`,
        audioSrc: null,
      });
    });
  }

  steps.push(oracionStep("salve"));
  steps.push(oracionStep("final", "Oración final"));
  steps.push(oracionStep("senal_cruz", "Señal de la Cruz (final)"));

  return steps;
}

// Secuencia del modo camándula. `cuenta` es la posición en la decena:
// 0 = Padre Nuestro, 1-10 = Ave Marías, 11 = Gloria, 12 = decena completa.
export function buildCamandulaSteps(mysteryKey, { incluirLetanias = false } = {}) {
  const set = MISTERIOS[mysteryKey];
  const steps = [];

  const completa = (id, titulo, extra = {}) => ({ ...oracionStep(id, titulo), ...extra });
  // `texto` es siempre lo que reza la app y `respuesta` lo que reza la persona.
  const dosVoces = (id, titulo, extra) => {
    const { guia, respuesta } = PARTES[id];
    return {
      titulo,
      texto: extra.empiezaPersona ? respuesta : guia,
      respuesta: extra.empiezaPersona ? guia : respuesta,
      audioSrc: `${AUDIO_BASE}${id}_${extra.empiezaPersona ? "respuesta" : "guia"}.mp3`,
      ...extra,
    };
  };

  steps.push(completa("senal_cruz", "Señal de la Cruz"));
  steps.push(completa("contricion"));

  set.lista.forEach((misterio, mi) => {
    const decena = mi + 1;
    const empiezaPersona = decena % 2 === 0; // se van intercalando
    steps.push({
      titulo: misterio.titulo,
      texto: misterio.texto,
      audioSrc: `${MISTERIOS_AUDIO_BASE}${mysteryKey}-${decena}.mp3`,
      decena,
    });
    steps.push(dosVoces("padre_nuestro", "Padre Nuestro", { decena, empiezaPersona, cuenta: 0 }));
    for (let i = 1; i <= 10; i++) {
      steps.push(dosVoces("ave_maria", `Ave María ${i} de 10`, { decena, empiezaPersona, cuenta: i }));
    }
    steps.push(dosVoces("gloria", "Gloria", { decena, empiezaPersona, cuenta: 11 }));
    steps.push(completa("fatima", undefined, { decena, cuenta: 12 }));
  });

  if (incluirLetanias) {
    steps.push(completa("letania_intro", "Letanías (introducción)"));
    LETANIAS_INVOCACIONES.forEach((inv) => {
      steps.push({ titulo: "Letanías", texto: `${inv},`, respuesta: "ruega por nosotros.", audioSrc: null });
    });
  }

  steps.push(completa("salve"));
  steps.push(completa("final", "Oración final"));
  steps.push(completa("senal_cruz", "Señal de la Cruz (final)"));

  return steps;
}

export function todayWeekdayKey() {
  const dias = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
  return dias[new Date().getDay()];
}
