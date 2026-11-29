/* JakubDigital — diagnostická hra „30 sekund“
 * 4 otázky → vyhodnocení potřeby → doporučená služba → volitelná poptávka.
 * Bez registrace, bez e-mailu pro zobrazení výsledku, odpovědi se neztrácejí.
 */
(() => {
  'use strict';

  const modal = document.getElementById('diagModal');
  if (!modal) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const track = (name, params) => { if (typeof window.jdTrack === 'function') window.jdTrack(name, params); };

  const TEST_VERSION = '1.0';
  const QUESTION_SECONDS = 30;

  const AREAS = {
    WEB: { label: 'Weby a digitální prezentace' },
    FOTO: { label: 'Produktová fotografie a produktová prezentace' },
    CONTENT: { label: 'Obsah, katalogy a e-commerce podpora' },
    AI: { label: 'AI, automatizace a digitální nástroje' },
    ADMIN: { label: 'Digitální asistence a dlouhodobá podpora' },
    CARE: { label: 'Péče o web' },
    CONSULT: { label: 'Konzultace a školení' },
    CUSTOM: { label: 'Individuální rozhovor' }
  };

  // Každá odpověď přiděluje body jedné nebo více oblastem.
  const QUESTIONS = [
    {
      text: 'Co vám v práci poslední dobou nejvíc bere čas nebo energii?',
      options: [
        { key: 'A', label: 'Nemám pořádně vyřešený web nebo prezentaci.', weights: { WEB: 3, CONTENT: 1 } },
        { key: 'B', label: 'Nestíhám připravovat produkty, fotografie nebo obsah.', weights: { FOTO: 3, CONTENT: 2 } },
        { key: 'C', label: 'Hromadí se mi administrativa a opakující se úkoly.', weights: { ADMIN: 3, AI: 1 } },
        { key: 'D', label: 'Vím, že by šlo práci dělat lépe, ale nevím jak.', weights: { CONSULT: 3, AI: 1 } }
      ]
    },
    {
      text: 'Kdybyste mohli jednu věc předat někomu jinému, co by to bylo?',
      options: [
        { key: 'A', label: 'Vytvořit nebo upravit web.', weights: { WEB: 3, CARE: 1 } },
        { key: 'B', label: 'Nafotit, popsat a doplnit produkty.', weights: { FOTO: 2, CONTENT: 3 } },
        { key: 'C', label: 'Pravidelně spravovat web, katalog nebo digitální agendu.', weights: { ADMIN: 2, CARE: 3 } },
        { key: 'D', label: 'Najít chytřejší postup, nástroj nebo automatizaci.', weights: { AI: 3, CONSULT: 1 } }
      ]
    },
    {
      text: 'Co vám dnes nejvíc chybí?',
      options: [
        { key: 'A', label: 'Důvěryhodná prezentace, která dobře vysvětluje, co nabízím.', weights: { WEB: 2, CONTENT: 1 } },
        { key: 'B', label: 'Kvalitní fotografie a obsah, které pomohou prodávat.', weights: { FOTO: 2, CONTENT: 2 } },
        { key: 'C', label: 'Čas a člověk, který dotahuje digitální a administrativní úkoly.', weights: { ADMIN: 3, CARE: 1 } },
        { key: 'D', label: 'Jistota, co má smysl udělat a do čeho neinvestovat.', weights: { CONSULT: 3, AI: 1 } }
      ]
    },
    {
      text: 'Jaký výsledek by vám nejvíc pomohl?',
      options: [
        { key: 'A', label: 'Hotový web nebo lepší online prezentace.', weights: { WEB: 3 } },
        { key: 'B', label: 'Připravený katalog a produktový obsah.', weights: { CONTENT: 3, FOTO: 1 } },
        { key: 'C', label: 'Pravidelná pomoc a méně starostí.', weights: { ADMIN: 2, CARE: 3 } },
        { key: 'D', label: 'Jednodušší proces, automatizace nebo konkrétní rada.', weights: { AI: 2, CONSULT: 2 } }
      ]
    }
  ];

  const RESULTS = {
    WEB: {
      title: 'Vaše prezentace neukazuje naplno, co nabízíte.',
      text: 'Z odpovědí vyplývá, že největší prostor je v samotném webu — struktuře, textu a tom, jak rychle člověk pochopí, co děláte. Nejde o novou grafiku za každou cenu: často stačí web přestavět tak, aby fungoval pro lidi i pro vyhledávání.',
      service: 'Weby a digitální prezentace',
      areas: ['Web a digitální prezentace', 'Obsah a komunikace'],
      cta: 'Probrat nový web'
    },
    FOTO: {
      title: 'Produkty potřebují lepší prezentaci.',
      text: 'Podle odpovědí hraje hlavní roli produkt — fotografie, detaily, varianty a to, jak produkt vypadá na webu nebo v e-shopu. Produktová fotografie a katalog jsou přesně to, co tuhle část posune.',
      service: 'Produktová fotografie a produktová prezentace',
      areas: ['Produktová fotografie a katalog', 'Produktový katalog a e-shop'],
      cta: 'Poptat produktové foto'
    },
    CONTENT: {
      title: 'Obsah se tvoří pomalu a nepravidelně.',
      text: 'Odpovědi ukazují na obsah jako na úzké místo — texty, produktové popisy nebo katalog. Pomůže jasný rozsah a pravidelný režim, ne jednorázový nával, který za měsíc skončí.',
      service: 'Obsah, katalogy a e-commerce podpora',
      areas: ['Obsah a komunikace', 'Produktový katalog a e-shop'],
      cta: 'Probrat obsah a katalog'
    },
    ADMIN: {
      title: 'Nejvíc vás nebrzdí nedostatek nápadů. Chybí vám čas na jejich dotažení.',
      text: 'Z odpovědí vyplývá, že se vám hromadí opakující se digitální úkoly. Místo dalšího nástroje možná potřebujete pravidelnou pomoc s webem, katalogem nebo obsahem v jasně domluveném rozsahu.',
      service: 'Digitální asistence a dlouhodobá podpora',
      areas: ['Digitální asistence'],
      cta: 'Probrat, co můžu předat'
    },
    CARE: {
      title: 'Web existuje, ale nikdo se o něj pravidelně nestará.',
      text: 'Odpovědi ukazují na provozní část: úpravy, aktualizace a drobnou péči, která se odkládá. Řešením bývá domluvená pravidelná kapacita, ne velký projekt.',
      service: 'Péče o web',
      areas: ['Digitální asistence'],
      cta: 'Probrat péči o web'
    },
    AI: {
      title: 'Příliš mnoho práce se stále opakuje.',
      text: 'Podle odpovědí je prostor v automatizaci a propojení nástrojů. Smysl to má tam, kde se opakuje stejný postup — ne jako cíl sám o sobě. Nejdřív se podíváme, co se skutečně vyplatí zjednodušit.',
      service: 'AI, automatizace a digitální nástroje',
      areas: ['AI a automatizace', 'Mikroaplikace a digitální systémy'],
      cta: 'Probrat automatizaci'
    },
    CONSULT: {
      title: 'Nejdřív potřebujete vědět, co dává smysl.',
      text: 'Z odpovědí vyplývá, že vám chybí spíš jistota než konkrétní služba. Krátká konzultace pomůže určit priority a říct narovinu, co má smysl a co ne.',
      service: 'Konzultace a školení',
      areas: ['Školení a konzultace'],
      cta: 'Domluvit konzultaci'
    },
    CUSTOM: {
      title: 'Váš problém je konkrétní, ale nevejde se do jedné škatulky.',
      text: 'Z odpovědí nejde jednoznačně určit jednu oblast — a to je v pořádku. Nejlepší další krok je krátký rozhovor, kde si to projdeme spolu.',
      service: 'Individuální rozhovor',
      areas: ['Digitální asistence'],
      cta: 'Domluvit rozhovor'
    }
  };

  const storageKey = 'jd_diag_session';
  const state = {
    sessionId: null,
    startedAt: null,
    durationSec: 0,
    answers: [],
    index: 0,
    noTimer: false,
    timer: null,
    remaining: QUESTION_SECONDS,
    scores: {},
    primary: null,
    secondary: null,
    completed: false,
    lastFocus: null,
    leadSent: false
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
    Object.entries(screens).forEach(([key, screen]) => {
      screen.classList.toggle('active', key === name);
    });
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
    state.answers = [];
    state.index = 0;
    state.noTimer = false;
    state.remaining = QUESTION_SECONDS;
    state.scores = {};
    state.primary = null;
    state.secondary = null;
    state.completed = false;
    state.leadSent = false;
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
    stopTimer();
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') state.lastFocus.focus();
  }

  /* ---------- otázky a časomíra ---------- */

  function startGame(noTimer) {
    resetState();
    state.noTimer = Boolean(noTimer);
    state.startedAt = Date.now();
    track('diagnostic_start', { test_version: TEST_VERSION, no_timer: state.noTimer });
    renderQuestion();
  }

  function renderQuestion() {
    const question = QUESTIONS[state.index];
    if (!question) return finishGame(false);
    const number = state.index + 1;

    $('#diagCounter').textContent = `Otázka ${number} ze ${QUESTIONS.length}`;
    $('#diagQuestion').textContent = question.text;
    const progress = $('#diagProgress');
    if (progress) progress.style.width = `${((number - 1) / QUESTIONS.length) * 100}%`;

    const options = $('#diagOptions');
    options.innerHTML = '';
    question.options.forEach((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'diag-option';
      button.dataset.key = option.key;
      button.innerHTML = `<span class="diag-key">${option.key}</span><span class="diag-option-text"></span>`;
      $('.diag-option-text', button).textContent = option.label;
      button.addEventListener('click', () => answer(option));
      options.appendChild(button);
    });

    showScreen('question');
    setLive(`Otázka ${number} ze ${QUESTIONS.length}: ${question.text}`);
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
    if (state.timer) {
      window.clearInterval(state.timer);
      state.timer = null;
    }
  }

  function updateTimerDisplay() {
    const timerEl = $('#diagTimer');
    if (!timerEl) return;
    timerEl.textContent = String(Math.max(0, state.remaining));
    const bar = $('#diagTimerBar');
    if (bar) bar.style.width = `${(Math.max(0, state.remaining) / QUESTION_SECONDS) * 100}%`;
    timerEl.classList.toggle('is-low', state.remaining <= 10);
  }

  function answer(option) {
    stopTimer();
    const question = QUESTIONS[state.index];
    state.answers.push({
      question: state.index + 1,
      questionText: question.text,
      key: option.key,
      answer: option.label,
      weights: option.weights
    });
    track('diagnostic_answer', {
      test_version: TEST_VERSION,
      question: state.index + 1,
      choice: option.key,
      seconds_left: state.noTimer ? null : state.remaining
    });
    setLive(`Odpověď ${option.key} uložena.`);
    state.index += 1;
    if (state.index >= QUESTIONS.length) finishGame(false);
    else renderQuestion();
  }

  function handleTimeout() {
    track('diagnostic_timeout', { test_version: TEST_VERSION, question: state.index + 1, answered: state.answers.length });
    const info = $('#timeoutInfo');
    if (info) {
      info.textContent = state.answers.length
        ? `Máte uloženo ${state.answers.length} z ${QUESTIONS.length} odpovědí. O nic nepřicházíte.`
        : 'Zatím nemáte žádnou odpověď — můžete pokračovat bez časomíry.';
    }
    const resultBtn = $('#timeoutResult');
    if (resultBtn) resultBtn.hidden = state.answers.length === 0;
    showScreen('timeout');
    setLive('Čas vypršel.');
  }

  function finishGame(fromTimeout) {
    stopTimer();
    state.completed = !fromTimeout || state.answers.length === QUESTIONS.length;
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
      completed: state.completed
    });
    showScreen('result');
  }

  function computeResult() {
    const scores = {};
    Object.keys(AREAS).forEach((key) => { scores[key] = 0; });
    state.answers.forEach((answerItem) => {
      Object.entries(answerItem.weights || {}).forEach(([category, points]) => {
        scores[category] = (scores[category] || 0) + points;
      });
    });
    state.scores = scores;

    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const [top, second] = ranked;
    const answered = state.answers.length;

    if (answered === 0 || !top || top[1] < 3) {
      state.primary = 'CUSTOM';
      state.secondary = null;
      return;
    }
    state.primary = top[0];
    state.secondary = second && second[1] > 0 && top[1] - second[1] <= 1 ? second[0] : null;
  }

  /* ---------- výsledek ---------- */

  function renderResult() {
    const result = RESULTS[state.primary];
    $('#resultTitle').textContent = result.title;
    $('#resultText').textContent = result.text;

    const chip = $('#resultService');
    if (chip) chip.textContent = result.service;

    const secondaryEl = $('#resultSecondary');
    if (secondaryEl) {
      if (state.secondary && state.secondary !== state.primary) {
        secondaryEl.textContent = `Může s tím souviset i: ${AREAS[state.secondary].label}.`;
        secondaryEl.hidden = false;
      } else {
        secondaryEl.hidden = true;
      }
    }

    const cta = $('#resultCta');
    if (cta) cta.textContent = result.cta;

    const incomplete = $('#resultIncomplete');
    if (incomplete) {
      incomplete.hidden = state.answers.length === QUESTIONS.length;
      incomplete.textContent = `Odpověděli jste na ${state.answers.length} ze ${QUESTIONS.length} otázek — výsledek je orientační. Můžete si projít i zbytek.`;
    }
  }

  function startLead() {
    const result = RESULTS[state.primary];
    const message = $('#leadMessage');
    if (message && !message.value.trim()) {
      const answers = state.answers.map((item) => `${item.question}. ${item.answer}`).join(' ');
      message.value = `Z 30sekundové výzvy mi vyšlo: ${result.service}. ${answers ? 'Odpovědi: ' + answers : ''}`;
    }
    track('lead_form_open', { test_version: TEST_VERSION, primary: state.primary });
    showScreen('lead');
  }

  /* ---------- odeslání poptávky ---------- */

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
        noTimer: state.noTimer,
        answers: state.answers.map((item) => ({ question: item.question, key: item.key, answer: item.answer })),
        scores: state.scores,
        primary: state.primary,
        secondary: state.secondary,
        recommendedService: RESULTS[state.primary].service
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
        state.leadSent = true;
        track('lead_submit_success', { test_version: TEST_VERSION, primary: state.primary, recommended_service: RESULTS[state.primary].service });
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
    button.addEventListener('click', (event) => {
      event.preventDefault();
      openModal(button);
    });
  });

  $('#diagClose')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });

  document.addEventListener('keydown', (event) => {
    if (!modal.classList.contains('open')) return;
    if (event.key === 'Escape') { event.preventDefault(); closeModal(); return; }

    const questionScreen = screens.question?.classList.contains('active');
    if (questionScreen) {
      const key = event.key.toUpperCase();
      const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
      const letter = map[event.key] || (['A', 'B', 'C', 'D'].includes(key) ? key : null);
      if (letter) {
        const option = QUESTIONS[state.index]?.options.find((item) => item.key === letter);
        if (option) { event.preventDefault(); answer(option); }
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
    state.index = Math.min(state.answers.length, QUESTIONS.length - 1);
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
