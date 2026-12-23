const PASOS = 16;
const NOTAS = ["La", "Do", "Re", "Mi", "Sol", "La↑"];

const PISTAS = [
  { id: "bombo", nombre: "Bombo", figura: '<circle cx="50" cy="50" r="46" />' },
  { id: "caja", nombre: "Caja", figura: '<rect x="8" y="8" width="84" height="84" />' },
  { id: "palma", nombre: "Palma", figura: '<path d="M50 4l46 88H4z" />' },
  { id: "platillo", nombre: "Platillo", figura: '<path d="M4 72a46 46 0 0 1 92 0z" />' },
  { id: "guiro", nombre: "Güiro", figura: '<path d="M8 8h16v84H8zM42 8h16v84H42zM76 8h16v84H76z" />' },
  { id: "cencerro", nombre: "Cencerro", figura: '<path d="M30 8h40l24 84H6z" />' },
  { id: "bajo", nombre: "Bajo", figura: '<path d="M6 94A88 88 0 0 1 94 6v88z" />', notas: true },
  { id: "melodia", nombre: "Melodía", figura: '<path d="M50 2l48 48-48 48L2 50z" />', notas: true },
];

const BASES = {
  Cumbia: {
    tempo: 94,
    swing: 0,
    pasos: ["1000100010001000", "0000000000000000", "0000100000001000", "0000000000000000", "1011101110111011", "1000100010001000", "1000404010004040", "0000000060504030"],
  },
  Reguetón: {
    tempo: 92,
    swing: 0,
    pasos: ["1000100010001000", "0001001000010010", "0000000000000000", "1010101010101010", "0000000000000000", "0000000000000000", "1001001010010030", "4000300010000000"],
  },
  House: {
    tempo: 124,
    swing: 10,
    pasos: ["1000100010001000", "0000000000000000", "0000100000001000", "0010001000100010", "0000000000000000", "0000000000100000", "0010101000203020", "1004004000300300"],
  },
  "Hip hop": {
    tempo: 86,
    swing: 35,
    pasos: ["1000000100100000", "0000100000001000", "0000000000000000", "1010101010101011", "0000000000000000", "0000000000000000", "1000000100200000", "0040300010000000"],
  },
};

const elemento = (id) => document.getElementById(id);
const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

const estado = {
  tempo: 94,
  swing: 0,
  patron: PISTAS.map(() => Array(PASOS).fill(0)),
  silenciadas: new Set(),
  tocando: false,
};

let sonidos;
let paso = 0;
let proximo = 0;
let temporizador = 0;
let pendientes = [];
let pasoVisible = -1;
const botones = [];
const figuras = [];

function construirEscenario() {
  elemento("escenario").innerHTML = PISTAS.map(
    ({ figura }, i) => `
      <g transform="translate(${i * 100 + 8} 22) scale(0.84)">
        <g class="figura" fill="${i % 2 ? "#ffd9e0" : "#1c1440"}">${figura}</g>
      </g>`,
  ).join("");
  figuras.push(...document.querySelectorAll(".figura"));
}

function construirRejilla() {
  PISTAS.forEach((pista, fila) => {
    const contenedor = document.createElement("div");
    const nombre = document.createElement("button");

    contenedor.className = "pista";
    nombre.type = "button";
    nombre.className = "pista-nombre";
    nombre.setAttribute("aria-pressed", "false");
    nombre.setAttribute("aria-label", `Silenciar ${pista.nombre}`);
    nombre.title = "Toca para silenciar";
    nombre.innerHTML = `<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">${pista.figura}</svg>${pista.nombre}`;
    nombre.addEventListener("click", () => silenciar(pista.id, contenedor, nombre));
    contenedor.append(nombre);

    botones[fila] = Array.from({ length: PASOS }, (_, columna) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = `paso ${columna % 4 === 0 ? "tiempo-fuerte" : ""}`;
      boton.addEventListener("click", () => cambiarPaso(fila, columna));
      contenedor.append(boton);
      return boton;
    });

    elemento("rejilla").append(contenedor);
  });
}

function construirBases() {
  Object.keys(BASES).forEach((nombre) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = nombre;
    boton.dataset.base = nombre;
    boton.addEventListener("click", () => cargarBase(nombre));
    elemento("bases").append(boton);
  });
}

function pintarPaso(fila, columna) {
  const valor = estado.patron[fila][columna];
  const boton = botones[fila][columna];
  const { nombre, notas } = PISTAS[fila];
  const nota = notas && valor ? NOTAS[valor - 1] : "";

  boton.classList.toggle("encendido", valor > 0);
  boton.textContent = nota;
  boton.setAttribute("aria-pressed", valor > 0);
  boton.setAttribute("aria-label", `${nombre}, paso ${columna + 1}${nota ? `, ${nota}` : ""}`);
}

function pintarTodo() {
  estado.patron.forEach((fila, i) => fila.forEach((_, j) => pintarPaso(i, j)));
  elemento("tempo").value = estado.tempo;
  elemento("swing").value = estado.swing;
  elemento("valor-tempo").textContent = estado.tempo;
  elemento("valor-swing").textContent = `${estado.swing}%`;
}

function marcarBase(nombre) {
  document.querySelectorAll("[data-base]").forEach((boton) => {
    boton.classList.toggle("activa", boton.dataset.base === nombre);
  });
}

function cargarBase(nombre) {
  const base = BASES[nombre];
  estado.tempo = base.tempo;
  estado.swing = base.swing;
  estado.patron = base.pasos.map((fila) => [...fila].map(Number));
  pintarTodo();
  marcarBase(nombre);
}

function prepararSonidos() {
  sonidos ??= new Sonidos();
  if (sonidos.contexto.state === "suspended") sonidos.contexto.resume();
}

function cambiarPaso(fila, columna) {
  const { id, notas } = PISTAS[fila];
  const actual = estado.patron[fila][columna];
  const valor = notas ? (actual + 1) % (NOTAS.length + 1) : 1 - Math.min(actual, 1);

  estado.patron[fila][columna] = valor;
  pintarPaso(fila, columna);
  marcarBase("");

  if (valor && !estado.tocando) {
    prepararSonidos();
    sonidos[id](sonidos.contexto.currentTime + 0.01, valor - 1);
    animar(fila);
  }
}

function silenciar(id, contenedor, boton) {
  const callada = !estado.silenciadas.has(id);
  if (callada) estado.silenciadas.add(id);
  else estado.silenciadas.delete(id);
  contenedor.classList.toggle("silenciada", callada);
  boton.setAttribute("aria-pressed", callada);
}

function animar(fila) {
  if (reducido) return;
  figuras[fila].animate(
    [
      { transform: `scale(1.32) rotate(${fila % 2 ? 14 : -14}deg)` },
      { transform: "scale(1) rotate(0deg)" },
    ],
    { duration: 300, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
  );
}

function programar() {
  const { contexto } = sonidos;
  const duracion = 60 / estado.tempo / 4;

  while (proximo < contexto.currentTime + 0.12) {
    const retraso = paso % 2 ? (duracion * estado.swing) / 100 : 0;
    const momento = proximo + retraso;
    const golpes = [];

    PISTAS.forEach(({ id }, fila) => {
      const valor = estado.patron[fila][paso];
      if (!valor || estado.silenciadas.has(id)) return;
      sonidos[id](momento, valor - 1);
      golpes.push(fila);
    });

    pendientes.push({ momento, paso, golpes });
    proximo += duracion;
    paso = (paso + 1) % PASOS;
  }
}

function marcarColumna(columna) {
  if (pasoVisible >= 0) botones.forEach((fila) => fila[pasoVisible].classList.remove("actual"));
  pasoVisible = columna;
  if (columna >= 0) botones.forEach((fila) => fila[columna].classList.add("actual"));
}

function seguir() {
  if (!estado.tocando) return;

  while (pendientes.length && pendientes[0].momento <= sonidos.contexto.currentTime) {
    const golpe = pendientes.shift();
    marcarColumna(golpe.paso);
    golpe.golpes.forEach(animar);
  }

  requestAnimationFrame(seguir);
}

function alternar() {
  prepararSonidos();
  estado.tocando = !estado.tocando;

  if (estado.tocando) {
    paso = 0;
    pendientes = [];
    proximo = sonidos.contexto.currentTime + 0.08;
    programar();
    temporizador = setInterval(programar, 25);
    requestAnimationFrame(seguir);
  } else {
    clearInterval(temporizador);
    marcarColumna(-1);
  }

  elemento("tocar").setAttribute("aria-pressed", estado.tocando);
  elemento("texto-tocar").textContent = estado.tocando ? "Detener" : "Tocar";
  elemento("icono-tocar").setAttribute("d", estado.tocando ? "M4 4h16v16H4z" : "M6 3l15 9-15 9z");
}

function codificar() {
  return [estado.tempo, estado.swing, ...estado.patron.map((fila) => fila.join(""))].join("-");
}

function decodificar(texto) {
  const [tempo, swing, ...filas] = texto.split("-");
  const valido =
    filas.length === PISTAS.length &&
    filas.every((fila) => /^[0-6]{16}$/.test(fila)) &&
    Number(tempo) >= 60 &&
    Number(tempo) <= 180 &&
    Number(swing) >= 0 &&
    Number(swing) <= 60;

  if (!valido) return false;
  estado.tempo = Number(tempo);
  estado.swing = Number(swing);
  estado.patron = filas.map((fila, i) => [...fila].map((valor) => (PISTAS[i].notas ? Number(valor) : Math.min(valor, 1))));
  return true;
}

async function compartir(evento) {
  const boton = evento.currentTarget;
  history.replaceState(null, "", `#${codificar()}`);

  try {
    await navigator.clipboard.writeText(location.href);
    boton.textContent = "Enlace copiado";
    elemento("aviso").textContent = "Enlace copiado";
  } catch {
    boton.textContent = "Copia la dirección";
  }

  setTimeout(() => {
    boton.textContent = "Copiar enlace";
  }, 1800);
}

elemento("tocar").addEventListener("click", alternar);
elemento("compartir").addEventListener("click", compartir);

elemento("limpiar").addEventListener("click", () => {
  estado.patron.forEach((fila) => fila.fill(0));
  pintarTodo();
  marcarBase("");
});

["tempo", "swing"].forEach((id) => {
  elemento(id).addEventListener("input", (evento) => {
    estado[id] = Number(evento.target.value);
    elemento(`valor-${id}`).textContent = id === "swing" ? `${estado.swing}%` : estado.tempo;
  });
});

addEventListener("keydown", (evento) => {
  if (evento.code !== "Space" || evento.repeat) return;
  if (document.activeElement.matches("button")) return;
  evento.preventDefault();
  alternar();
});

document.addEventListener("pointerup", (evento) => {
  evento.target.closest("button")?.blur();
});

construirEscenario();
construirRejilla();
construirBases();
if (decodificar(location.hash.slice(1))) pintarTodo();
else cargarBase("Cumbia");
