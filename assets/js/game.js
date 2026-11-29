/* JakubDigital — diagnostická hra „30 sekund“ (v2)
 * 4 nezávislé otázky: problém → překážka → stav → adaptivní rozsah.
 * Skóre má důvěru, umí přiznat nejistotu a výsledek odkazuje na odpovědi.
 * Bez registrace, bez e-mailu pro zobrazení výsledku, odpovědi se neztrácejí.
 */
(() => {
  'use strict';

  const modal = document.getElementById('diagModal');
  if (!modal) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const track = (name, params) => { if (typeof window.jdTrack === 'function') window.jdTrack(name, params); };

  const TEST_VERSION = '2.0';
  const QUESTION_SECONDS = 30;
  const TOTAL_QUESTIONS = 4;

  const AREAS = {
    WEB: 'Weby a digitální prezentace',
    FOTO: 'Produktová fotografie a produktová prezentace',
    CONTENT: 'Obsah, katalogy a e-commerce podpora',
    AI: 'AI, automatizace a digitální nástroje',
    ADMIN: 'Digitální asistence a dlouhodobá podpora',
    CARE: 'Péče o web',
    CONSULT: 'Konzultace a školení',
    CUSTOM: 'Individuální rozhovor'
  };

  /* ---------- otázky ---------- */

  const Q_PROBLEM = {
    id: 'problem',
    label: 'Problém',
    text: 'Co vám v práci poslední dobou nejvíc bere čas nebo energii?',
    options: [
      { key: 'A', short: 'vám chybí vyřešený web', label: 'Nemám pořádně vyřešený web nebo prezentaci.', weights: { WEB: 3 } },
      { key: 'B', short: 'nestíháte produkty a obsah', label: 'Nestíhám připravovat produkty, fotografie nebo obsah.', weights: { FOTO: 2, CONTENT: 2 } },
      { key: 'C', short: 'se vám hromadí administrativa', label: 'Hromadí se mi administrativa a opakující se úkoly.', weights: { ADMIN: 3 } },
      { key: 'D', short: 'vám chybí jistota, co má smysl', label: 'Vím, že by šlo práci dělat lépe, ale nevím jak.', weights: { CONSULT: 2, AI: 1 } }
    ]
  };

  const Q_BARRIER = {
    id: 'barrier',
    label: 'Překážka',
    text: 'Co je pro vás teď největší překážka?',
    options: [
      { key: 'A', short: 'nemáte čas', label: 'Nemám na to čas.', weights: { ADMIN: 2, CARE: 1 }, flags: { time: true } },
      { key: 'B', short: 'nevíte, co přesně potřebujete', label: 'Nevím, co přesně potřebuju.', weights: { CONSULT: 3 }, flags: { needsConsult: true } },
      { key: 'C', short: 'řešíte rozpočet', label: 'Nemám na to teď rozpočet.', weights: { CONSULT: 1 }, flags: { smallScope: true } },
      { key: 'D', short: 'chybí vám know-how', label: 'Chybí mi know-how nebo člověk, který to udrží.', weights: { CONSULT: 2, ADMIN: 1 }, flags: { knowhow: true } }
    ]
  };

  const Q_STATE = {
    id: 'state',
    label: 'Stav',
    text: 'Co už dnes máte?',
    options: [
      { key: 'A', short: 'současný web už nefunguje', category: 'WEB', label: 'Web, který mi nefunguje nebo je zastaralý.', weights: { WEB: 3 } },
      { key: 'B', short: 'se o web nikdo pravidelně nestará', category: 'CARE', label: 'Web mám, ale nikdo se o něj pravidelně nestará.', weights: { CARE: 3, ADMIN: 1 } },
      { key: 'C', short: 'fotky a popisy produktů nejsou v pořádku', category: 'FOTO', label: 'Produkty, ale fotky a popisy nejsou v pořádku.', weights: { FOTO: 3, CONTENT: 1 } },
      { key: 'D', short: 'obsah a katalog děláte nárazově', category: 'CONTENT', label: 'Základ mám, ale obsah a katalog se dělají nárazově.', weights: { CONTENT: 3, ADMIN: 1 } }
    ]
  };

  // Adaptivní 4. otázka podle odpovědi na problém.
  const SCOPE_QUESTIONS = {
    A: {
      id: 'scope', label: 'Rozsah',
      text: 'Jaký web byste potřebovali?',
      options: [
        { key: 'A', short: 'jednostránkový', label: 'Jednostránkový web.', weights: { WEB: 2 }, scope: 'jednostránkový web' },
        { key: 'B', short: '3–5 stránek', label: 'Menší web, zhruba 3–5 stránek.', weights: { WEB: 2 }, scope: 'web o 3–5 stránkách' },
        { key: 'C', short: '5–7 stránek', label: 'Větší web, zhruba 5–7 stránek.', weights: { WEB: 2 }, scope: 'web o 5–7 stránkách' },
        { key: 'D', short: 'rozsah upřesníme', label: 'Nevím, potřebuju poradit.', weights: { CONSULT: 1 }, scope: 'rozsah upřesníme' }
      ]
    },
    B: {
      id: 'scope', label: 'Rozsah',
      text: 'Kolik produktů potřebujete vyfotit a popsat?',
      options: [
        { key: 'A', short: 'do 10 produktů', label: 'Do 10 produktů.', weights: { FOTO: 2 }, scope: 'do 10 produktů' },
        { key: 'B', short: '10–50 produktů', label: 'Zhruba 10–50 produktů.', weights: { FOTO: 2 }, scope: '10–50 produktů' },
        { key: 'C', short: 'více než 50 produktů', label: 'Více než 50 produktů.', weights: { FOTO: 2, CONTENT: 1 }, scope: 'více než 50 produktů' },
        { key: 'D', short: 'rozsah upřesníme', label: 'Nevím, potřebuju poradit.', weights: { CONSULT: 1 }, scope: 'rozsah upřesníme' }
      ]
    },
    C: {
      id: 'scope', label: 'Rozsah',
      text: 'Jak často byste pomoc využili?',
      options: [
        { key: 'A', short: 'jednorázově', label: 'Jednorázově — teď potřebuju vyřešit konkrétní věc.', weights: { ADMIN: 1, CARE: 1 }, scope: 'jednorázová výpomoc' },
        { key: 'B', short: 'pravidelně měsíčně', label: 'Pravidelně, měsíčně.', weights: { ADMIN: 2 }, scope: 'pravidelná měsíční spolupráce' },
        { key: 'C', short: 'častěji, týdně', label: 'Často, v podstatě průběžně.', weights: { ADMIN: 2 }, scope: 'pravidelná průběžná spolupráce' },
        { key: 'D', short: 'rozsah upřesníme', label: 'Nevím, potřebuju poradit.', weights: { CONSULT: 1 }, scope: 'rozsah upřesníme' }
      ]
    },
    D: {
      id: 'scope', label: 'Rozsah',
      text: 'Co byste potřebovali vyřešit nejdřív?',
      options: [
        { key: 'A', short: 'ujasnit priority', label: 'Ujasnit si, co má smysl a do čeho neinvestovat.', weights: { CONSULT: 3 }, scope: 'konzultace priorit' },
        { key: 'B', short: 'pochopit AI a nástroje', label: 'Pochopit, jak využít AI a nástroje v praxi.', weights: { AI: 2, CONSULT: 1 }, scope: 'školení AI a nástrojů' },
        { key: 'C', short: 'automatizovat proces', label: 'Zautomatizovat konkrétní opakující se proces.', weights: { AI: 2 }, scope: 'automatizace procesu' },
        { key: 'D', short: 'rozsah upřesníme', label: 'Nevím, potřebuju poradit.', weights: { CONSULT: 1 }, scope: 'rozsah upřesníme' }
      ]
    }
  };

  /* ---------- výsledky ---------- */

  const RESULTS = {
    WEB: {
      title: 'Vaše prezentace neukazuje naplno, co nabízíte.',
      text: 'Největší prostor je v samotném webu — struktuře, textu a tom, jak rychle člověk pochopí, co děláte. Často to není o nové grafice za každou cenu, ale o přestavbě tak, aby web fungoval pro lidi i pro vyhledávání.',
      service: 'Weby a digitální prezentace',
      cta: 'Probrat nový web'
    },
    FOTO: {
      title: 'Produkty potřebují lepší prezentaci.',
      text: 'Hlavní roli hraje produkt — fotografie, detaily, varianty a to, jak vypadá na webu nebo v e-shopu. Produktová fotografie a katalog jsou přesně to, co tuhle část posune.',
      service: 'Produktová fotografie a produktová prezentace',
      cta: 'Poptat produktové foto'
    },
    CONTENT: {
      title: 'Obsah se tvoří pomalu a nepravidelně.',
      text: 'Odpovědi ukazují na obsah jako na úzké místo — texty, produktové popisy nebo katalog. Pomůže jasný rozsah a pravidelný režim, ne jednorázový nával, který za měsíc skončí.',
      service: 'Obsah, katalogy a e-commerce podpora',
      cta: 'Probrat obsah a katalog'
    },
    ADMIN: {
      title: 'Nejvíc vás nebrzdí nedostatek nápadů. Chybí vám čas na jejich dotažení.',
      text: 'Hromadí se opakující se digitální úkoly. Místo dalšího nástroje možná potřebujete pravidelnou pomoc s webem, katalogem nebo obsahem v jasně domluveném rozsahu — s pevnou kapacitou a reakční dobou.',
      service: 'Digitální asistence a dlouhodobá podpora',
      cta: 'Probrat, co můžu předat'
    },
    CARE: {
      title: 'Web existuje, ale nikdo se o něj pravidelně nestará.',
      text: 'Jde spíš o provoz než o velký projekt: úpravy, aktualizace a drobná péče, která se odkládá. Řešením bývá domluvená pravidelná kapacita, ne stavba od nuly.',
      service: 'Péče o web',
      cta: 'Probrat péči o web'
    },
    AI: {
      title: 'Příliš mnoho práce se stále opakuje.',
      text: 'Prostor je v automatizaci a propojení nástrojů. Smysl to má tam, kde se opakuje stejný postup — ne jako cíl sám o sobě. Nejdřív se podíváme, co se skutečně vyplatí zjednodušit.',
      service: 'AI, automatizace a digitální nástroje',
      cta: 'Probrat automatizaci'
    },
    CONSULT: {
      title: 'Nejdřív potřebujete vědět, co dává smysl.',
      text: 'Chybí spíš jistota než konkrétní služba. Krátká konzultace pomůže určit priority a říct narovinu, co má smysl a co ne — včetně toho, co zvládnete sami.',
      service: 'Konzultace a školení',
      cta: 'Domluvit konzultaci'
    },
    CUSTOM: {
      title: 'Váš problém je konkrétní, ale nevejde se do jedné škatulky.',
      text: 'Z odpovědí nejde jednoznačně určit jednu oblast — a to je v pořádku. Nejlepší další krok je krátký rozhovor, kde si to projdeme spolu a řeknu narovinu, co dává smysl.',
      service: 'Individuální rozhovor',
      cta: 'Domluvit rozhovor'
    }
  };

  const FIRST_STEPS = {
    needsConsult: 'Krátký rozhovor, kde si ujasníme priority a rozsah.',
    time: 'Domluvíme rozsah a pravidelnou kapacitu, aby práce nevisela na vás.',
    smallScope: 'Začneme menším krokem a rozšíříme podle výsledku.',
    knowhow: 'Předám know-how nebo proškolím, aby to zvládl váš tým.',
    default: 'Krátký rozhovor a písemná nabídka s pevným rozsahem.'
  };

  /* ---------- stav ---------- */

  const storageKey = 'jd_diag_session';
  const state = {
    sessionId: null,
    startedAt: null,
    durationSec: 0,
    questions: [],
    answers: [],
    index: 0,
    noTimer: false,
    timer: null,
    remaining: QUESTION_SECONDS,
    questionStartedAt: 0,
    latencies: [],
    scores: {},
    primary: null,
    secondary: null,
    confidence: 0,
    scope: null,
    barrier: null,
    completed: false,
    lastFocus: null
  };

  const screens = {};
  $$('.diag-screen', modal).forEach((screen) => { screens[screen.dataset.screen] = screen; });

  function newSessionId() {
    try {
      const existing = sessionStorage.getItem(storageKey);
      if (existing) return existing;
    } catch (error) {}
    const id = (window.crypto && typeof crypto.randomUUID === 'function')
      ? crypto.randomUUID()
      : 'diag-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    try { sessionStorage.setItem(storageKey, id); } catch (error) {}
    return id;
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([key, screen]) => screen.classList.toggle('active', key === name));
    const dialog = $('.diag-modal', modal);
    if (dialog) dialog.scrollTop = 0;
    const focusTarget = screens[name]?.querySelector('button:not([disabled]), input, select, textarea');
    if (focusTarget) requestAnimationFrame(() => focusTarget.focus({ preventScroll: true }));
  }

  function setLive(message) {
    const live = $('#diagLive');
    if (live) live.textContent = message;
  }

  function resetState() {
    stopTimer();
    state.startedAt = null;
    state.durationSec = 0;
    state.questions = [Q_PROBLEM, Q_BARRIER, Q_STATE, null];
    state.answers = [];
    state.index = 0;
    state.noTimer = false;
    state.remaining = QUESTION_SECONDS;
    state.latencies = [];
    state.scores = {};
    state.primary = null;
    state.secondary = null;
    state.confidence = 0;
    state.scope = null;
    state.barrier = null;
    state.completed = false;
    state.sessionId = newSessionId();
  }

  function openModal(trigger) {
    state.lastFocus = document.activeElement;
    resetState();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    showScreen('intro');
    track('diagnostic_open', { test_version: TEST_VERSION, source: trigger?.dataset?.prefill || undefined });
  }

  function closeModal() {
    if (!state.completed && state.answers.length) {
      track('diagnostic_abandon', { test_version: TEST_VERSION, answered: state.answers.length });
    }
    stopTimer();
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') state.lastFocus.focus();
  }

  /* ---------- průchod hrou ---------- */

  function startGame(noTimer) {
    resetState();
    state.noTimer = Boolean(noTimer);
    state.startedAt = Date.now();
    track('diagnostic_start', { test_version: TEST_VERSION, no_timer: state.noTimer });
    renderQuestion();
  }

  function currentQuestion() {
    return state.questions[state.index];
  }

  function renderQuestion() {
    const question = currentQuestion();
    if (!question) return finishGame(false);
    const number = state.index + 1;
    state.questionStartedAt = Date.now();

    $('#diagCounter').textContent = `Otázka ${number} ze ${TOTAL_QUESTIONS} · ${question.label}`;
    $('#diagQuestion').textContent = question.text;
    const progress = $('#diagProgress');
    if (progress) progress.style.width = `${((number - 1) / TOTAL_QUESTIONS) * 100}%`;

    const hint = $('#diagInlineHint');
    if (hint) {
      if (number === 3) { hint.textContent = 'Půlka za námi. Poslední dvě otázky upřesní rozsah.'; hint.hidden = false; }
      else if (number === 4) { hint.textContent = 'Poslední otázka — upřesní, co má smysl řešit.'; hint.hidden = false; }
      else { hint.hidden = true; }
    }

    const options = $('#diagOptions');
    options.innerHTML = '';
    question.options.forEach((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'diag-option';
      button.dataset.key = option.key;
      button.innerHTML = `<span class="diag-key">${option.key}</span><span class="diag-option-text"></span>`;
      $('.diag-option-text', button).textContent = option.label;
      button.addEventListener('click', () => answer(option, button));
      options.appendChild(button);
    });

    showScreen('question');
    setLive(`Otázka ${number} ze ${TOTAL_QUESTIONS}: ${question.text}`);
    startTimer();
  }

  function startTimer() {
    stopTimer();
    if (state.noTimer) {
      const timerEl = $('#diagTimer');
      if (timerEl) timerEl.textContent = '∞';
      return;
    }
    state.remaining = QUESTION_SECONDS;
    updateTimerDisplay();
    state.timer = window.setInterval(() => {
      state.remaining -= 1;
      updateTimerDisplay();
      if (state.remaining === 10 || state.remaining === 5) setLive(`Zbývá ${state.remaining} sekund.`);
      if (state.remaining <= 0) {
        stopTimer();
        handleTimeout();
      }
    }, 1000);
  }

  function stopTimer() {
    if (state.timer) { window.clearInterval(state.timer); state.timer = null; }
  }

  function updateTimerDisplay() {
    const timerEl = $('#diagTimer');
    if (!timerEl) return;
    timerEl.textContent = String(Math.max(0, state.remaining));
    const bar = $('#diagTimerBar');
    if (bar) bar.style.width = `${(Math.max(0, state.remaining) / QUESTION_SECONDS) * 100}%`;
    timerEl.classList.toggle('is-low', state.remaining <= 10);
  }

  function answer(option, button) {
    stopTimer();
    const question = currentQuestion();
    const latency = Math.max(0, Date.now() - state.questionStartedAt);
    state.latencies.push(latency);
    state.answers.push({
      id: question.id,
      question: state.index + 1,
      questionText: question.text,
      key: option.key,
      answer: option.label,
      short: option.short,
      weights: option.weights,
      flags: option.flags || {},
      category: option.category || null,
      scope: option.scope || null
    });

    if (button) button.classList.add('is-picked');
    track('diagnostic_answer', {
      test_version: TEST_VERSION,
      question_id: question.id,
      question_index: state.index + 1,
      answer_id: option.key,
      latency_ms: latency,
      seconds_left: state.noTimer ? null : state.remaining
    });
    setLive(`Odpověď ${option.key} uložena.`);

    // adaptivní 4. otázka podle odpovědi na problém
    if (question.id === 'problem') {
      state.questions[3] = SCOPE_QUESTIONS[option.key] || SCOPE_QUESTIONS.D;
    }

    window.setTimeout(() => {
      state.index += 1;
      if (state.index >= TOTAL_QUESTIONS) finishGame(false);
      else renderQuestion();
    }, button ? 180 : 0);
  }

  function handleTimeout() {
    track('diagnostic_timeout', { test_version: TEST_VERSION, question: state.index + 1, answered: state.answers.length });
    const info = $('#timeoutInfo');
    if (info) {
      info.textContent = state.answers.length
        ? `Máte uloženo ${state.answers.length} ze ${TOTAL_QUESTIONS} odpovědí. O nic nepřicházíte.`
        : 'Zatím nemáte žádnou odpověď — můžete pokračovat bez časomíry.';
    }
    const resultBtn = $('#timeoutResult');
    if (resultBtn) resultBtn.hidden = state.answers.length === 0;
    showScreen('timeout');
    setLive('Čas vypršel.');
  }

  function finishGame(fromTimeout) {
    stopTimer();
    state.completed = !fromTimeout || state.answers.length === TOTAL_QUESTIONS;
    state.durationSec = state.startedAt ? Math.round((Date.now() - state.startedAt) / 1000) : 0;
    computeResult();
    track('diagnostic_complete', {
      test_version: TEST_VERSION,
      answered: state.answers.length,
      completed: state.completed,
      duration_sec: state.durationSec
    });
    renderResult();
    track('diagnostic_result', {
      test_version: TEST_VERSION,
      primary: state.primary,
      secondary: state.secondary,
      recommended_service: RESULTS[state.primary].service,
      confidence: state.confidence,
      scope: state.scope || '',
      barrier: state.barrier || '',
      completed: state.completed
    });
    showScreen('result');
  }

  /* ---------- vyhodnocení ---------- */

  function computeResult() {
    const scores = {};
    Object.keys(AREAS).forEach((key) => { scores[key] = 0; });

    const apply = (weights) => {
      Object.entries(weights || {}).forEach(([category, points]) => {
        scores[category] = (scores[category] || 0) + points;
      });
    };

    state.answers.forEach((item) => apply(item.weights));

    const barrierAnswer = state.answers.find((item) => item.id === 'barrier');
    const scopeAnswer = state.answers.find((item) => item.id === 'scope');
    const flags = barrierAnswer?.flags || {};
    state.barrier = flags.needsConsult ? 'needsConsult'
      : flags.time ? 'time'
      : flags.smallScope ? 'smallScope'
      : flags.knowhow ? 'knowhow'
      : null;
    state.scope = scopeAnswer?.scope || null;
    state.scores = scores;

    // hodnocení domény bez poradenských bodů
    const domainEntries = Object.entries(scores)
      .filter(([key]) => key !== 'CONSULT' && key !== 'CUSTOM')
      .sort((a, b) => b[1] - a[1]);
    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const [top, second] = ranked;
    const answered = state.answers.length;
    const margin = top ? top[1] - (second ? second[1] : 0) : 0;

    // důvěra: marže, počet odpovědí, rychlost klikání
    const avgLatency = state.latencies.length
      ? state.latencies.reduce((sum, value) => sum + value, 0) / state.latencies.length
      : 0;
    let confidence = 32 + margin * 7 + answered * 5;
    if (answered >= 3 && avgLatency < 1400) confidence -= 18; // rychlé proklikání
    if (flags.needsConsult) confidence = Math.max(confidence, 70);
    confidence = Math.max(25, Math.min(85, Math.round(confidence)));
    state.confidence = confidence;

    const domainTop = domainEntries[0];
    const domainSecond = domainEntries[1];

    if (answered === 0) {
      state.primary = 'CUSTOM';
      state.secondary = null;
      return;
    }

    if (flags.needsConsult) {
      state.primary = 'CONSULT';
      state.secondary = domainTop && domainTop[1] >= 4 ? domainTop[0] : null;
      return;
    }

    if (!domainTop || domainTop[1] < 3 || confidence < 45) {
      state.primary = 'CUSTOM';
      state.secondary = null;
      return;
    }

    state.primary = domainTop[0];
    state.secondary = domainSecond && domainSecond[1] > 0 && domainTop[1] - domainSecond[1] <= 2
      ? domainSecond[0]
      : null;
  }

  /* ---------- výsledek ---------- */

  function buildWhy() {
    const problem = state.answers.find((item) => item.id === 'problem');
    const stateAnswer = state.answers.find((item) => item.id === 'state');
    if (!problem) return '';
    let text = '';
    if (state.barrier === 'needsConsult') text += 'Překážkou je, že zatím nevíte, co přesně potřebujete. ';
    text += `Vyšlo to z toho, že ${problem.short}.`;
    if (stateAnswer && stateAnswer.category && stateAnswer.category !== state.primary) {
      text += ` Souvisí to i s tím, že ${stateAnswer.short}.`;
    }
    return text;
  }

  function renderResult() {
    const result = RESULTS[state.primary];

    $('#resultTitle').textContent = result.title;
    $('#resultText').textContent = result.text;

    const chip = $('#resultService');
    if (chip) chip.textContent = result.service;

    const why = $('#resultWhy');
    if (why) why.textContent = buildWhy();

    const step = $('#resultStep');
    if (step) step.textContent = FIRST_STEPS[state.barrier] || FIRST_STEPS.default;

    const scope = $('#resultScope');
    if (scope) {
      if (state.scope && state.scope !== 'rozsah upřesníme') {
        scope.textContent = `Orientační rozsah podle odpovědí: ${state.scope}.`;
        scope.hidden = false;
      } else {
        scope.hidden = true;
      }
    }

    const confidenceEl = $('#resultConfidence');
    if (confidenceEl) {
      const level = state.confidence >= 75 ? 'vysoká' : state.confidence >= 55 ? 'střední' : 'nižší';
      confidenceEl.textContent = `Jistota výsledku: ${level}`;
      confidenceEl.dataset.level = level;
    }

    const secondaryEl = $('#resultSecondary');
    if (secondaryEl) {
      if (state.secondary && state.secondary !== state.primary) {
        secondaryEl.textContent = `Může s tím souviset i: ${AREAS[state.secondary]}.`;
        secondaryEl.hidden = false;
      } else {
        secondaryEl.hidden = true;
      }
    }

    const cta = $('#resultCta');
    if (cta) cta.textContent = result.cta;

    const incomplete = $('#resultIncomplete');
    if (incomplete) {
      incomplete.hidden = state.answers.length === TOTAL_QUESTIONS;
      incomplete.textContent = `Odpověděli jste na ${state.answers.length} ze ${TOTAL_QUESTIONS} otázek — výsledek je orientační. Můžete si projít i zbytek.`;
    }
  }

  /* ---------- poptávka ---------- */

  function startLead() {
    const result = RESULTS[state.primary];
    const message = $('#leadMessage');
    if (message && !message.value.trim()) {
      message.value = `Z 30sekundové výzvy mi vyšlo: ${result.service}.`;
    }
    track('lead_form_open', { test_version: TEST_VERSION, primary: state.primary, confidence: state.confidence });
    showScreen('lead');
  }

  function setStatus(message, kind) {
    const status = $('#leadStatus');
    if (!status) return;
    status.textContent = message || '';
    status.className = 'form-status' + (message ? ' show ' + kind : '');
  }

  function collectLead() {
    const value = (id) => ($('#' + id)?.value || '').trim();
    return {
      name: value('leadName'),
      email: value('leadEmail'),
      company: value('leadCompany'),
      phone: value('leadPhone'),
      websiteUrl: value('leadWebsite'),
      message: value('leadMessage'),
      timing: value('leadTiming'),
      budget: value('leadBudget'),
      source: value('leadSource'),
      consent: $('#leadConsent')?.checked ? 'ano' : 'ne',
      website: value('leadHp'),
      diagnostic: {
        version: TEST_VERSION,
        sessionId: state.sessionId,
        startedAt: state.startedAt ? new Date(state.startedAt).toISOString() : null,
        completedAt: new Date().toISOString(),
        completed: state.completed,
        answered: state.answers.length,
        durationSec: state.durationSec,
        avgLatencyMs: state.latencies.length ? Math.round(state.latencies.reduce((a, b) => a + b, 0) / state.latencies.length) : null,
        noTimer: state.noTimer,
        answers: state.answers.map((item) => ({ id: item.id, question: item.question, key: item.key, answer: item.answer })),
        scores: state.scores,
        primary: state.primary,
        secondary: state.secondary,
        confidence: state.confidence,
        scope: state.scope,
        barrier: state.barrier,
        recommendedService: RESULTS[state.primary].service,
        firstStep: FIRST_STEPS[state.barrier] || FIRST_STEPS.default
      }
    };
  }

  async function submitLead() {
    const payload = collectLead();
    const button = $('#leadSubmit');
    const consentRow = $('#leadConsentRow');

    if (!payload.name) { setStatus('Doplňte prosím své jméno.', 'error'); $('#leadName')?.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) { setStatus('Zkontrolujte prosím e-mailovou adresu.', 'error'); $('#leadEmail')?.focus(); return; }
    if (payload.consent !== 'ano') {
      setStatus('Bez souhlasu se zpracováním údajů poptávku odeslat nemůžu.', 'error');
      consentRow?.classList.add('error');
      $('#leadConsent')?.focus();
      return;
    }
    consentRow?.classList.remove('error');
    setStatus('', '');

    const original = button ? button.innerHTML : '';
    if (button) { button.disabled = true; button.textContent = 'Odesílám…'; }

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      let data = {};
      try { data = await response.json(); } catch (error) {}
      if (response.ok && data.ok) {
        track('lead_submit_success', { test_version: TEST_VERSION, primary: state.primary, recommended_service: RESULTS[state.primary].service, confidence: state.confidence });
        showScreen('done');
      } else if (response.status === 429) {
        setStatus('Z jednoho zařízení už dnes přišlo víc poptávek. Zkuste to za chvíli, nebo napište přímo na jakub@jakubdigital.cz.', 'error');
        track('lead_submit_error', { reason: 'rate_limited' });
      } else {
        setStatus('Odeslání se nezdařilo. Zkuste to znovu, nebo napište přímo na jakub@jakubdigital.cz — údaje zůstaly vyplněné.', 'error');
        track('lead_submit_error', { reason: 'server_' + response.status });
      }
    } catch (error) {
      setStatus('Spojení se nepodařilo. Zkontrolujte internet, nebo napište přímo na jakub@jakubdigital.cz.', 'error');
      track('lead_submit_error', { reason: 'network' });
    } finally {
      if (button) { button.disabled = false; button.innerHTML = original; }
    }
  }

  /* ---------- ovládání ---------- */

  $$('[data-open-diag]').forEach((button) => {
    button.addEventListener('click', (event) => { event.preventDefault(); openModal(button); });
  });

  $('#diagClose')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });

  document.addEventListener('keydown', (event) => {
    if (!modal.classList.contains('open')) return;
    if (event.key === 'Escape') { event.preventDefault(); closeModal(); return; }

    if (screens.question?.classList.contains('active')) {
      const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
      const key = event.key.toUpperCase();
      const letter = map[event.key] || (['A', 'B', 'C', 'D'].includes(key) ? key : null);
      if (letter) {
        const option = currentQuestion()?.options.find((item) => item.key === letter);
        if (option) { event.preventDefault(); answer(option, $(`.diag-option[data-key="${letter}"]`)); }
      }
    }

    if (event.key === 'Tab') {
      const focusable = $$('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]', modal)
        .filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  $('#diagStart')?.addEventListener('click', () => startGame(false));
  $('#diagNoTimer')?.addEventListener('click', () => startGame(true));
  $('#timeoutContinue')?.addEventListener('click', () => {
    state.noTimer = true;
    state.index = Math.min(state.answers.length, TOTAL_QUESTIONS - 1);
    renderQuestion();
  });
  $('#timeoutResult')?.addEventListener('click', () => finishGame(true));
  $('#resultStartLead')?.addEventListener('click', () => { track('result_cta_click', { primary: state.primary, cta: 'lead' }); startLead(); });
  $('#resultRetry')?.addEventListener('click', () => { track('result_cta_click', { primary: state.primary, cta: 'retry' }); startGame(state.noTimer); });
  $('#leadBack')?.addEventListener('click', () => showScreen('result'));
  $('#leadSubmit')?.addEventListener('click', submitLead);
  $('#leadConsent')?.addEventListener('change', () => { $('#leadConsentRow')?.classList.remove('error'); setStatus('', ''); });
  $('#doneClose')?.addEventListener('click', closeModal);
})();
