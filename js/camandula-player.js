import { voiceEngine } from "./voice-engine.js";

const TOTAL_CUENTAS = 12; // Padre Nuestro + 10 Ave Marías + Gloria

// Rosario a dos voces, con un toque por cuenta en el centro de la camándula.
// - Empieza la app: reza su parte, la persona responde y toca para seguir.
// - Empieza la persona (misterios 2 y 4): reza su parte, toca, la app termina
//   y pasa sola a la siguiente cuenta.
export class CamandulaPlayer {
  constructor(container, steps) {
    this.container = container;
    this.steps = steps;
    this.index = 0;
    this.estado = "inicio"; // inicio | escucha | turno | fin
    this.ultimoToque = 0;
    this.render();
  }

  get current() {
    return this.steps[this.index];
  }

  render() {
    const step = this.current;
    const cuentas = Array.from({ length: TOTAL_CUENTAS }, (_, i) => {
      const angulo = (i / TOTAL_CUENTAS) * 2 * Math.PI;
      const clases = ["cuenta"];
      if (i === 0 || i === TOTAL_CUENTAS - 1) clases.push("cuenta-grande");
      if (step.cuenta === i) clases.push("cuenta-actual");
      else if (step.cuenta > i) clases.push("cuenta-rezada");
      const x = 50 + 43 * Math.sin(angulo);
      const y = 50 - 43 * Math.cos(angulo);
      return `<span class="${clases.join(" ")}" style="left:${x}%;top:${y}%"></span>`;
    }).join("");

    const quienEmpieza = step.decena % 2 === 0 ? "empiezas tú" : "empieza la app";
    const parteApp = `
        ${step.respuesta ? `<span class="cam-label">Reza la app</span>` : ""}
        <p class="cam-texto">${step.texto}</p>`;
    const partePersona = step.respuesta
      ? `
        <span class="cam-label">${step.empiezaPersona ? "Empiezas tú" : "Tu respuesta"}</span>
        <p class="cam-texto cam-respuesta">${step.respuesta}</p>`
      : "";

    this.container.innerHTML = `
      <div class="pray-progress">${step.decena ? `Decena ${step.decena} de 5 · ${quienEmpieza}` : `Paso ${this.index + 1} de ${this.steps.length}`}</div>
      <div class="camandula">
        ${cuentas}
        <button class="cam-boton" id="btn-cuenta"></button>
      </div>
      <div class="cam-card">
        <h2 class="pray-title">${step.titulo}</h2>
        ${step.empiezaPersona ? partePersona + parteApp : parteApp + partePersona}
      </div>
      <div class="cam-controles">
        <button id="btn-anterior">‹ Anterior</button>
        <button id="btn-repetir">🔊 Repetir</button>
      </div>
    `;
    this.container.querySelector("#btn-cuenta").addEventListener("click", () => this.tocar());
    this.container.querySelector("#btn-anterior").addEventListener("click", () => this.ir(this.index - 1));
    this.container.querySelector("#btn-repetir").addEventListener("click", () => this.ir(this.index));
    this.pintarEstado();
  }

  pintarEstado() {
    const etiquetas = {
      inicio: "Comenzar",
      escucha: "Escucha…",
      turno: this.current.respuesta ? "Tu turno<br>toca al terminar" : "Siguiente",
      fin: "🌹 Amén",
    };
    this.container.classList.toggle("tu-turno", this.estado === "turno");
    this.container.querySelector("#btn-cuenta").innerHTML = etiquetas[this.estado];
    // Si la persona aún no ha rezado su inicio, no hay nada que repetir.
    this.container.querySelector("#btn-repetir").disabled =
      this.estado === "turno" && Boolean(this.current.empiezaPersona);
  }

  tocar() {
    // Evita que un doble toque se salte una oración.
    const ahora = Date.now();
    if (ahora - this.ultimoToque < 600) return;
    this.ultimoToque = ahora;

    if (this.estado === "fin") return;
    if (this.estado === "inicio") return this.ir(this.index);
    if (this.estado === "turno" && this.current.empiezaPersona) return this.rezarApp();
    if (this.index < this.steps.length - 1) return this.ir(this.index + 1);

    voiceEngine.stop();
    this.estado = "fin";
    this.pintarEstado();
    this.container.insertAdjacentHTML(
      "beforeend",
      `<div class="finish-banner">Has terminado el Santo Rosario. ¡Que la Virgen te bendiga!</div>`
    );
  }

  ir(index) {
    if (index < 0) return;
    voiceEngine.stop();
    this.index = index;
    this.estado = this.current.empiezaPersona ? "turno" : "escucha";
    this.render();
    if (!this.current.empiezaPersona) this.rezarApp();
  }

  rezarApp() {
    this.estado = "escucha";
    this.pintarEstado();
    voiceEngine.speak(this.current.texto, {
      audioSrc: this.current.audioSrc,
      onEnd: () => {
        if (this.current.empiezaPersona) {
          // Un toque justo en el cambio no debe contar para la cuenta nueva.
          this.ultimoToque = Date.now();
          this.ir(this.index + 1);
          return;
        }
        this.estado = "turno";
        this.pintarEstado();
      },
    });
  }

  destroy() {
    this.container.classList.remove("tu-turno");
    voiceEngine.stop();
  }
}
