const companion = document.getElementById("companion");

const stateButtons = document.querySelectorAll("[data-state]");

const colorPicker = document.getElementById("colorPicker");
const colorValue = document.getElementById("colorValue");

const writingInput = document.getElementById("writingInput");
const writingStatus = document.getElementById("writingStatus");
const wordCount = document.getElementById("wordCount");

const carriage = document.getElementById("carriage");

const STATES = [
    "idle",
    "writing",
    "walking",
    "happy",
    "sad",
    "sleepy",
    "celebrating",
    "thinking"
];

const MAX_LINE_LENGTH = 28;

const CARRIAGE_RIGHT = 14;
const CARRIAGE_LEFT = -14;

let currentState = "idle";
let typingTimeout = null;

/* =========================================
   ESTADOS
========================================= */

function setCompanionState(stateName) {
  if (!STATES.includes(stateName)) {
    console.warn(`Estado desconocido: ${stateName}`);
    return;
  }

  currentState = stateName;

  companion.classList.remove(
    "companion--idle",
    "companion--writing",
    "companion--walking",
    "companion--happy",
    "companion--sad",
    "companion--sleepy",
    "companion--celebrating",
    "companion--thinking",
    "is-typing"
  );

  companion.classList.add(`companion--${stateName}`);

  stateButtons.forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.state === stateName
    );
  });

  if (stateName !== "writing") {
    stopTyping();
  } else {
    updateCarriageFromCursor();
  }

  
}

let ideaFoundTimeout = null;

function ideaFound() {
    const companion = document.getElementById("companion");

    if (!companion) {
        console.error("Companion no encontrado");
        return false;
    }

    clearTimeout(ideaFoundTimeout);

    // Encender la bombilla sin cambiar de estado.
    companion.classList.add("companion--idea-found");

    // Apagarla después de 2,5 segundos.
    ideaFoundTimeout = setTimeout(() => {
        companion.classList.remove("companion--idea-found");
        ideaFoundTimeout = null;
    }, 2500);

    return true;
}

/* =========================================
   COLOR
========================================= */

function hexToRgb(hex) {
  const cleanHex = hex.replace("#", "");

  return {
    r: parseInt(cleanHex.substring(0, 2), 16),
    g: parseInt(cleanHex.substring(2, 4), 16),
    b: parseInt(cleanHex.substring(4, 6), 16)
  };
}

function rgbToHex({ r, g, b }) {
  const toHex = (value) => {
    return Math.round(value)
      .toString(16)
      .padStart(2, "0");
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function adjustColor(hex, amount) {
  const rgb = hexToRgb(hex);

  return rgbToHex({
    r: Math.max(0, Math.min(255, rgb.r + amount)),
    g: Math.max(0, Math.min(255, rgb.g + amount)),
    b: Math.max(0, Math.min(255, rgb.b + amount))
  });
}

function setCompanionColor(hex) {
  const dark = adjustColor(hex, -50);
  const light = adjustColor(hex, 55);

  document.documentElement.style.setProperty(
    "--companion-color",
    hex
  );

  document.documentElement.style.setProperty(
    "--companion-color-dark",
    dark
  );

  document.documentElement.style.setProperty(
    "--companion-color-light",
    light
  );

  colorValue.textContent = hex.toUpperCase();
}

/* =========================================
   ACTIVIDAD DE ESCRITURA
========================================= */

function startTyping() {
  if (currentState !== "writing") {
    setCompanionState("writing");
  }

  companion.classList.add("is-typing");

  writingStatus.textContent = "Escribiendo...";

  clearTimeout(typingTimeout);

  typingTimeout = setTimeout(() => {
    stopTyping();
  }, 550);
}

function stopTyping() {
  clearTimeout(typingTimeout);

  companion.classList.remove("is-typing");

  writingStatus.textContent = "Esperando escritura...";
}

/* =========================================
   CARRO DE LA MÁQUINA DE ESCRIBIR
========================================= */

function setCarriagePosition(position) {
  carriage.style.transform = `translateX(${position}px)`;
}

function moveCarriageToStart() {
  setCarriagePosition(CARRIAGE_RIGHT);
}

function getCursorLineInfo() {
  const text = writingInput.value;
  const cursor = writingInput.selectionStart;

  const lineStart = text.lastIndexOf("\n", cursor - 1) + 1;

  let lineEnd = text.indexOf("\n", cursor);

  if (lineEnd === -1) {
    lineEnd = text.length;
  }

  const line = text.substring(lineStart, lineEnd);
  const column = cursor - lineStart;

  return {
    line,
    lineStart,
    lineEnd,
    column
  };
}

function updateCarriageFromCursor() {
  const { column } = getCursorLineInfo();

  const progress = Math.min(
    column / MAX_LINE_LENGTH,
    1
  );

  const position =
    CARRIAGE_RIGHT +
    (CARRIAGE_LEFT - CARRIAGE_RIGHT) * progress;

  setCarriagePosition(position);
}

/* =========================================
   SALTO AUTOMÁTICO DE LÍNEA
========================================= */

function handleAutomaticLineBreak() {
  const text = writingInput.value;
  const cursor = writingInput.selectionStart;

  const { line, lineStart } = getCursorLineInfo();

  if (line.length <= MAX_LINE_LENGTH) {
    return false;
  }

  const breakPosition = lineStart + MAX_LINE_LENGTH;

  const newText =
    text.substring(0, breakPosition) +
    "\n" +
    text.substring(breakPosition);

  writingInput.value = newText;

  const newCursor = cursor >= breakPosition
    ? cursor + 1
    : cursor;

  writingInput.setSelectionRange(
    newCursor,
    newCursor
  );

  updateCarriageFromCursor();

  return true;
}

/* =========================================
   CONTADOR DE PALABRAS
========================================= */

function updateWordCount() {
  const text = writingInput.value.trim();

  const words = text.length === 0
    ? 0
    : text.split(/\s+/).length;

  wordCount.textContent =
    `${words} ${words === 1 ? "palabra" : "palabras"}`;
}

/* =========================================
   EVENTOS DEL PANEL DE ESCRITURA
========================================= */

writingInput.addEventListener("input", () => {
  startTyping();

  handleAutomaticLineBreak();

  updateCarriageFromCursor();

  updateWordCount();
});

writingInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    startTyping();
    moveCarriageToStart();
  }
});

writingInput.addEventListener("click", () => {
  updateCarriageFromCursor();
});

writingInput.addEventListener("keyup", () => {
  updateCarriageFromCursor();
});

writingInput.addEventListener("select", () => {
  updateCarriageFromCursor();
});

/* =========================================
   CONTROLES DE ESTADO
========================================= */

stateButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setCompanionState(button.dataset.state);
  });
});

/* =========================================
   CONTROL DE COLOR
========================================= */

colorPicker.addEventListener("input", (event) => {
  setCompanionColor(event.target.value);
});

/* =========================================
   INICIALIZACIÓN
========================================= */

function init() {
  setCompanionState("idle");

  setCompanionColor(colorPicker.value);

  moveCarriageToStart();

  updateWordCount();
}

init();

window.companionAPI = {
    think: () => setCompanionState("thinking"),
    ideaFound: () => ideaFound(),
    setState: (state) => setCompanionState(state)
};