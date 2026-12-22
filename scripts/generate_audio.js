import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "./env.js";
import { ORACIONES, MISTERIOS, PARTES } from "../data/rosario.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const env = loadEnv();
const apiKey = env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error("Falta ELEVENLABS_API_KEY en .env");
  process.exit(1);
}

const VOICES = {
  female: "D9MdulIxfrCUUJcGNQon", // Jhenny 3 - Meditation & Affirmations (latinoamericana)
  guia: "W1hAcdh0RNsPYUA7fkJh", // Padre Nuestro y Acto de Contrición
};
const MODEL_ID = "eleven_flash_v2_5"; // modelo más económico de ElevenLabs

const VOZ_GUIA = new Set(["padre_nuestro", "contricion"]);

async function synth(text, voiceId) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      model_id: MODEL_ID,
      voice_settings: { stability: 0.55, similarity_boost: 0.8 },
    }),
  });
  if (!res.ok) {
    throw new Error(`${res.status} ${await res.text()}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

const audioDir = path.join(__dirname, "..", "audio", "rosario");
const voz = (id) => (VOZ_GUIA.has(id) ? VOICES.guia : VOICES.female);

const jobs = [
  ...Object.values(ORACIONES)
    .filter((o) => o.audio)
    .map((o) => ({ name: o.id, text: o.texto, voice: voz(o.id) })),
  ...Object.entries(PARTES).flatMap(([id, p]) =>
    ["guia", "respuesta"].map((mitad) => ({ name: `${id}_${mitad}`, text: p[mitad], voice: voz(id) }))
  ),
  ...Object.entries(MISTERIOS).flatMap(([key, set]) =>
    set.lista.map((m, i) => ({ name: `misterios/${key}-${i + 1}`, text: m.texto, voice: VOICES.female }))
  ),
];

// Cada audio cuesta créditos: sin argumentos solo se generan los que faltan;
// con nombres (ej. "padre_nuestro") se regeneran únicamente esos.
const pedidos = process.argv.slice(2);
const pendientes = jobs.filter((j) =>
  pedidos.length ? pedidos.includes(j.name) : !fs.existsSync(path.join(audioDir, `${j.name}.mp3`))
);
console.log(`Audios a generar: ${pendientes.length}`);

let totalChars = 0;
for (const job of pendientes) {
  const dest = path.join(audioDir, `${job.name}.mp3`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    const buf = await synth(job.text, job.voice);
    fs.writeFileSync(dest, buf);
    totalChars += job.text.length;
    console.log(`OK ${job.name}: ${buf.length} bytes`);
  } catch (e) {
    console.error(`FAIL ${job.name}:`, e.message);
    process.exitCode = 1;
  }
  await new Promise((r) => setTimeout(r, 400));
}

console.log(`Total de caracteres enviados a la API en esta corrida: ${totalChars}`);
