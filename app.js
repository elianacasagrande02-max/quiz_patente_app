let domande = [];
let indice = 0;
let domandaCorrente = null;

let modalita = null;              // "allenamento" | "simulazione" | null
let timerInterval = null;
let tempoRimanente = 1200;        // 20 minuti in secondi
let errori = 0;
let domandeSimulazione = [];
let erroriDettaglio = [];

// DOM
const elDomanda = document.getElementById("domanda");
const elImg = document.getElementById("immagine");
const elFeedback = document.getElementById("feedback");

const btnConferma = document.getElementById("conferma");
const btnAllenamento = document.getElementById("btnAllenamento");
const btnSimulazione = document.getElementById("btnSimulazione");
const btnMenu = document.getElementById("btnMenu");

const card = document.getElementById("card");
const menu = document.getElementById("menu");

// Barra simulazione
const elBarraSim = document.getElementById("barraSimulazione");
const elTimer = document.getElementById("timer");
const elStatusErrori = document.getElementById("statusErrori");
const elStatusDomanda = document.getElementById("statusDomanda");

// Eventi
btnAllenamento.addEventListener("click", avviaAllenamento);
btnSimulazione.addEventListener("click", avviaSimulazione);
btnConferma.addEventListener("click", confermaRisposta);
btnMenu.addEventListener("click", tornaAlMenu);

function setButtonsEnabled(enabled) {
  btnConferma.disabled = !enabled;
}

async function init() {
  try {
    const res = await fetch("quiz_standard_2023.json");
    domande = await res.json();

    if (!Array.isArray(domande) || domande.length === 0) {
      elDomanda.textContent = "Errore: libreria quiz vuota.";
      return;
    }
    // all'avvio si vede il menu, niente card
    card.style.display = "none";
    menu.style.display = "block";
    if (elBarraSim) elBarraSim.style.display = "none";
  } catch (e) {
    elDomanda.textContent = "Errore nel caricamento dei quiz.";
    console.error(e);
  }
}

// --------- UI Helpers ----------
function resetRispostaUI() {
  elFeedback.textContent = "";
  elFeedback.className = "";
  document.querySelectorAll("input[name='vf']").forEach(r => (r.checked = false));
  setButtonsEnabled(true);
}

function aggiornaBarraSimulazione() {
  if (!elBarraSim) return;

  const m = String(Math.floor(tempoRimanente / 60)).padStart(2, "0");
  const s = String(tempoRimanente % 60).padStart(2, "0");
  elTimer.textContent = `Tempo: ${m}:${s}`;
  elStatusErrori.textContent = `Errori: ${errori}`;
  elStatusDomanda.textContent = `Domanda: ${Math.min(indice + 1, 30)}/30`;
}

// --------- Caricamento domande ----------
function caricaDomandaAllenamento() {
  resetRispostaUI();

  domandaCorrente = domande[indice];
  elDomanda.textContent = domandaCorrente.domanda;

  if (domandaCorrente.img) {
    elImg.src = domandaCorrente.img;
    elImg.style.display = "block";
  } else {
    elImg.style.display = "none";
  }
}

function caricaDomandaSimulazione() {
  resetRispostaUI();

  domandaCorrente = domandeSimulazione[indice];
  elDomanda.textContent = domandaCorrente.domanda;

  if (domandaCorrente.img) {
    elImg.src = domandaCorrente.img;
    elImg.style.display = "block";
  } else {
    elImg.style.display = "none";
  }

  aggiornaBarraSimulazione();
}

// --------- Modalità ----------
function avviaAllenamento() {
  modalita = "allenamento";

  menu.style.display = "none";
  card.style.display = "block";
  if (elBarraSim) elBarraSim.style.display = "none";

  // domanda casuale iniziale
  indice = Math.floor(Math.random() * domande.length);
  caricaDomandaAllenamento();
}

function avviaSimulazione() {
  modalita = "simulazione";

  menu.style.display = "none";
  card.style.display = "block";
  if (elBarraSim) elBarraSim.style.display = "block";

  tempoRimanente = 1200;
  errori = 0;
  erroriDettaglio = [];

  // scegli 30 domande casuali
  domandeSimulazione = [...domande]
    .sort(() => 0.5 - Math.random())
    .slice(0, 30);

  indice = 0;
  aggiornaBarraSimulazione();

  avviaTimer();
  caricaDomandaSimulazione();
}

function tornaAlMenu() {
  clearInterval(timerInterval);
  timerInterval = null;

  modalita = null;

  card.style.display = "none";
  menu.style.display = "block";
  if (elBarraSim) elBarraSim.style.display = "none";

  // pulizia feedback
  elFeedback.textContent = "";
  elFeedback.className = "";
}

// --------- Timer ----------
function avviaTimer() {
  clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    tempoRimanente--;
    aggiornaBarraSimulazione();

    if (tempoRimanente <= 0) {
      clearInterval(timerInterval);
      fineSimulazione();
    }
  }, 1000);
}

// --------- Risposta ----------
function confermaRisposta() {
  const selezionato = document.querySelector("input[name='vf']:checked");
  if (!selezionato) return;

  setButtonsEnabled(false);

  const rispostaUtente = selezionato.value === "true";

  if (rispostaUtente === domandaCorrente.corretta) {
    elFeedback.textContent = "Corretto";
    elFeedback.className = "corretto";
  } else {
    elFeedback.textContent = "Errato";
    elFeedback.className = "errato";
  }

  if (modalita === "allenamento") {
    indice = Math.floor(Math.random() * domande.length);
    setTimeout(caricaDomandaAllenamento, 800);
    return;
  }

  if (modalita === "simulazione") {
    if (rispostaUtente !== domandaCorrente.corretta) {
      errori++;
      erroriDettaglio.push(domandaCorrente);
    }

    indice++;
    aggiornaBarraSimulazione();

    // fine solo per 30 domande (o tempo scaduto gestito dal timer)
    if (indice >= 30) {
      clearInterval(timerInterval);
      setTimeout(fineSimulazione, 800);
      return;
    }

    setTimeout(caricaDomandaSimulazione, 800);
    return;
  }
}

// --------- Fine simulazione ----------
function fineSimulazione() {
  // esito fedele: superato se <= 3 errori
  alert(`Simulazione terminata.\nErrori: ${errori}\nEsito: ${errori <= 3 ? "SUPERATO" : "NON SUPERATO"}`);

  // per ora torniamo al menu ricaricando (semplice e stabile)
  location.reload();
}

init();

