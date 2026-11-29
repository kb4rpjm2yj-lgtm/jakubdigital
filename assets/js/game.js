/* JakubDigital — diagnostická hra „30 sekund“ v4
 * Model podle psychologa: 7 konstruktů (doména, naléhavost, připravenost,
 * rozsah, schopnost sám, rozhodovatel, cenový režim), větvené položky,
 * srážky důvěry a poctivé „co víme / co nevíme“.
 * Herní vrstva: canvas částice, 3D karty, volitelný zvuk (assets/js/game-fx.js).
 */
(() => {
  'use strict';

  const modal = document.getElementById('diagModal');
  if (!modal) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const fx = window.jdFx || null;
  const track = (name, params) => { if (typeof window.jdTrack === 'function') window.jdTrack(name, params); };

  const TEST_VERSION = '4.0';
  const QUICK_TIME = 30;
  const MAX_DEEP = 7;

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

  /* ================= položky ================= */

  const ITEMS = {
    T1: {
      id: 'T1', label: 'Situace',
      text: 'Co se stalo, že to řešíte právě teď?',
      options: [
        { key: 'A', label: 'Nic konkrétního. Narazil jsem na váš web a přišlo mi to zajímavé.', short: 'narazil jste na web', u: 0, r: 0 },
        { key: 'B', label: 'Přišel jsem o zakázku nebo o zákazníka.', short: 'přišel jste o zakázku', u: 3, r: 1 },
        { key: 'C', label: 'Blíží se termín — sezóna, veletrh, spuštění.', short: 'blíží se termín', u: 2, r: 1 },
        { key: 'D', label: 'Někdo mi řekl, že to, co máme, vypadá špatně.', short: 'někdo řekl, že to vypadá špatně', u: 1, r: 0 }
      ]
    },
    P1: {
      id: 'P1', label: 'Problém',
      text: 'Co vás teď nejvíc zdržuje?',
      options: [
        { key: 'A', label: 'Web je starý nebo nepřehledný, nikdo ho neaktualizuje.', short: 'web je starý a nikdo ho neaktualizuje', domain: { WEB: 2, CARE: 2 }, basket: 'web' },
        { key: 'B', label: 'Nemáme čím prodat — chybí fotky, texty nebo katalog.', short: 'chybí fotky, texty nebo katalog', domain: { FOTO: 2, CONTENT: 2 }, basket: 'media' },
        { key: 'C', label: 'Dost věcí děláme ručně a bere to čas.', short: 'hodně věcí děláte ručně', domain: { AI: 2, ADMIN: 2 }, u: 1, basket: 'manual' },
        { key: 'D', label: 'Nevím, co přesně potřebuju. Chci to nejdřív probrat.', short: 'nevíte, co přesně potřebujete', domain: { CONSULT: 3 }, r: -1, basket: 'unsure' }
      ]
    },
    W1: {
      id: 'W1', label: 'Web', text: 'Jaký web dnes máte?',
      options: [
        { key: 'A', label: 'Žádný. Jedeme přes sociální sítě a doporučení.', short: 'web nemáte, jedete přes sítě', domain: { WEB: 3 }, s: 1, a: 0 },
        { key: 'B', label: 'Máme starý web a sami ho neupravíme.', short: 'máte starý web a sami ho neupravíte', domain: { WEB: 3 }, s: 2, a: 0 },
        { key: 'C', label: 'Máme web, který funguje. Potřebuje průběžnou péči a úpravy.', short: 'web funguje, chcete péči', domain: { CARE: 3 }, s: 1, a: 1 },
        { key: 'D', label: 'Máme e-shop a k němu web.', short: 'máte e-shop a web', domain: { WEB: 2, CARE: 1 }, s: 3, a: 1 }
      ]
    },
    W2: {
      id: 'W2', label: 'Rozsah', text: 'Kolik toho na webu bude?',
      options: [
        { key: 'A', label: 'Jedna stránka — kdo jsme, co děláme, kontakt.', short: 'jedna stránka', s: 1, scope: 'jednostránkový web' },
        { key: 'B', label: 'Tři až sedm stránek — služby, ceník, o nás, kontakt.', short: 'tři až sedm stránek', s: 2, scope: 'web o 3–7 stránkách' },
        { key: 'C', label: 'Víc než sedm stránek nebo víc jazyků.', short: 'více než sedm stránek', s: 3, scope: 'rozsáhlejší web' },
        { key: 'D', label: 'Nevím. Potřebuju to navrhnout.', short: 'rozsah nevíte', s: 0, r: -1, unknown: true }
      ]
    },
    F1: {
      id: 'F1', label: 'Co dodat', text: 'Co potřebujete dodat?',
      options: [
        { key: 'A', label: 'Fotky produktů na e-shop.', short: 'fotky produktů na e-shop', domain: { FOTO: 3 }, s: 2, scope: 'produktové fotografie' },
        { key: 'B', label: 'Fotky lidí, prostor nebo realizací.', short: 'fotky lidí, prostor nebo realizací', domain: { FOTO: 3 }, s: 1, scope: 'fotografie lidí a prostor' },
        { key: 'C', label: 'Texty — na web, články, popisky produktů.', short: 'texty na web a popisky', domain: { CONTENT: 3 }, s: 2, scope: 'texty a popisy' },
        { key: 'D', label: 'Celý katalog — fotky, texty i sazbu.', short: 'celý katalog', domain: { CONTENT: 3, FOTO: 2 }, s: 3, scope: 'kompletní katalog' }
      ]
    },
    F2: {
      id: 'F2', label: 'Objem', text: 'Kolik toho je?',
      options: [
        { key: 'A', label: 'Do 20 položek.', short: 'do 20 položek', s: 1 },
        { key: 'B', label: '20 až 100 položek.', short: '20–100 položek', s: 2 },
        { key: 'C', label: 'Víc než 100 položek.', short: 'více než 100 položek', s: 3 },
        { key: 'D', label: 'Nevím. Musím to spočítat.', short: 'objem nevíte', s: 0, r: -1, unknown: true }
      ]
    },
    A1: {
      id: 'A1', label: 'Ruční práce', text: 'Kde dnes přepisujete data ručně?',
      options: [
        { key: 'A', label: 'Objednávky z e-shopu do Excelu nebo do fakturace.', short: 'objednávky přepisujete do Excelu', domain: { AI: 3 }, s: 2, scope: 'automatizace objednávek' },
        { key: 'B', label: 'Poptávky a e-maily. Každý řeším zvlášť.', short: 'poptávky a e-maily řešíte zvlášť', domain: { ADMIN: 3 }, s: 1, scope: 'evidence poptávek' },
        { key: 'C', label: 'Faktury a doklady do účetnictví.', short: 'faktury a doklady přepisujete', domain: { AI: 2, ADMIN: 1 }, s: 2, scope: 'automatizace faktur' },
        { key: 'D', label: 'Nikde. Jen mě napadlo, že by to šlo.', short: 'nikde nic nepřepisujete', domain: { CONSULT: 1 }, s: 0, r: -1, unknown: true }
      ]
    },
    A2: {
      id: 'A2', label: 'Lidé', text: 'Kolik lidí to dělá?',
      options: [
        { key: 'A', label: 'Já sám/sama.', short: 'děláte to sám', s: 1, a: 1 },
        { key: 'B', label: 'Dva až tři lidé.', short: 'dělají to dva až tři lidé', s: 2, a: 2 },
        { key: 'C', label: 'Čtyři a víc, nebo celý tým.', short: 'dělá to čtyři a víc lidí', s: 3, a: 2 },
        { key: 'D', label: 'Nevím. Musím to zjistit.', short: 'počet lidí nevíte', s: 0, r: -1, unknown: true }
      ]
    },
    K1: {
      id: 'K1', label: 'Nejistota', text: 'Co potřebujete vědět, než se do toho pustíte?',
      options: [
        { key: 'A', label: 'Jestli se to vůbec vyplatí.', short: 'chcete vědět, jestli se to vyplatí', domain: { CONSULT: 3 }, r: -1, p: 0 },
        { key: 'B', label: 'Jak to udělat sám, bez dodavatele.', short: 'chcete to umět sám', domain: { CONSULT: 2 }, a: 3 },
        { key: 'C', label: 'Jak vybrat dodavatele a co si ohlídat.', short: 'chcete vybrat dodavatele', domain: { CONSULT: 3 }, a: 1 },
        { key: 'D', label: 'Jak to obhájit u vedení.', short: 'potřebujete to obhájit u vedení', domain: { CONSULT: 3 }, w: 0, r: -1 }
      ]
    },
    V1: {
      id: 'V1', label: 'Shrnutí', text: 'Když si to shrneme — co je pro vás to hlavní?',
      options: [
        { key: 'A', label: 'Nový nebo předělaný web.', short: 'hlavní je web', domain: { WEB: 2 } },
        { key: 'B', label: 'Péče o to, co už máme.', short: 'hlavní je péče', domain: { CARE: 2 } },
        { key: 'C', label: 'Fotky, texty, katalog.', short: 'hlavní jsou fotky a obsah', domain: { FOTO: 2, CONTENT: 2 } },
        { key: 'D', label: 'Míň ruční práce — systémy a pomoc.', short: 'hlavní je méně ruční práce', domain: { AI: 2, ADMIN: 2 } }
      ]
    },
    K2: {
      id: 'K2', label: 'Spolupráce', text: 'Jak si to představujete?',
      options: [
        { key: 'A', label: 'Uděláte to celé za nás.', short: 'chcete to celé od nás', a: 0, r: 1 },
        { key: 'B', label: 'Uděláte část, zbytek zvládneme sami.', short: 'chcete část a zbytek sami', a: 2, r: 1 },
        { key: 'C', label: 'Naučíte nás to a pak to budeme dělat sami.', short: 'chcete se to naučit', a: 3, r: 0 },
        { key: 'D', label: 'Zatím jen potřebuju poradit, jak na to.', short: 'chcete jen poradit', a: 2, r: -1, domain: { CONSULT: 2 } }
      ]
    },
    C1: {
      id: 'C1', label: 'Peníze', text: 'Jak se u vás rozhoduje o penězích na tuhle věc?',
      options: [
        { key: 'A', label: 'Mám částku a hledám, co se do ní vejde.', short: 'máte částku', p: 0, r: 1 },
        { key: 'B', label: 'Částku nemám. Chci nabídku a pak se rozhodnu.', short: 'chcete nabídku', p: 1, r: 0 },
        { key: 'C', label: 'Rozhoduje, co to přinese.', short: 'rozhoduje přínos', p: 3, r: 1 },
        { key: 'D', label: 'Rozhoduje, jestli to jde zaplatit po částech nebo měsíčně.', short: 'rozhoduje cashflow', p: 1, r: 0 }
      ]
    },
    N1: {
      id: 'N1', label: 'Termín', text: 'Kdy to musí být hotové?',
      options: [
        { key: 'A', label: 'Do dvou týdnů. Hoří to.', short: 'do dvou týdnů', u: 3, r: 1 },
        { key: 'B', label: 'Do šesti týdnů. Termín je daný.', short: 'do šesti týdnů', u: 2, r: 1 },
        { key: 'C', label: 'Do půl roku, třeba na sezónu.', short: 'do půl roku', u: 1, r: 0 },
        { key: 'D', label: 'Termín nemáme. Zatím zjišťuju.', short: 'termín nemáte', u: 0, r: 0 }
      ]
    },
    R1: {
      id: 'R1', label: 'Rozhodnutí', text: 'Kdo o tom bude rozhodovat?',
      options: [
        { key: 'A', label: 'Já sám/sama.', short: 'rozhodujete sám', w: 2, r: 1 },
        { key: 'B', label: 'Já a partner nebo spolumajitel.', short: 'rozhodujete ve dvou', w: 1, r: 1 },
        { key: 'C', label: 'Šéf nebo klient. Já to připravuju.', short: 'rozhoduje šéf nebo klient', w: 0, r: 0 },
        { key: 'D', label: 'Vedení nebo víc lidí.', short: 'rozhoduje vedení', w: 0, r: -1 }
      ]
    }
  };

  // Větev podle prvního problému.
  const BASKET_BRANCH = { web: 'W1', media: 'F1', manual: 'A1', unsure: 'K1' };
  const SECOND_BRANCH = { W1: 'W2', F1: 'F2', A1: 'A2' };

  /* ================= texty výsledků ================= */

  const RESULTS = {
    WEB: {
      title: 'Web, který dělá svou práci.',
      text: 'Postavíme nebo předěláme web tak, aby se v něm člověk vyznal a našel cestu k vám. Nezáleží na počtu stránek — záleží na tom, jestli z něj lidé odejdou s tím, že vědí, co nabízíte.',
      service: 'Weby a digitální prezentace'
    },
    FOTO: {
      title: 'Fotky, které unesou srovnání.',
      text: 'Vyfotíme produkty tak, aby vypadaly jako vy, ne jako sklad. K fotkám patří i popisy, parametry a varianty — bez nich fotka sama neprodá.',
      service: 'Produktová fotografie a produktová prezentace'
    },
    CONTENT: {
      title: 'Texty a katalogy, které někdo dočte.',
      text: 'Sepíšeme obsah, který má hlavu a patu, a udržíme ho v pořádku. Ať už jde o web, produktové popisy nebo katalog, důležité je, že to někdo průběžně drží.',
      service: 'Obsah, katalogy a e-commerce podpora'
    },
    AI: {
      title: 'Méně rutiny, víc klidu.',
      text: 'Předáme opakující se práci nástrojům a necháme vám to, co má smysl dělat ručně. Nejdřív se podíváme, co se skutečně vyplatí zjednodušit.',
      service: 'AI, automatizace a digitální nástroje'
    },
    ADMIN: {
      title: 'Někdo, kdo to pohlídá.',
      text: 'Budeme vaše digitální zázemí držet v chodu, když na to nemáte čas — v jasně domluveném rozsahu, s pevnou kapacitou a reakční dobou.',
      service: 'Digitální asistence a dlouhodobá podpora'
    },
    CARE: {
      title: 'Web, který nezůstane ležet.',
      text: 'Budeme se o web starat průběžně, ne jednou za dva roky zhurta. Úpravy, aktualizace, drobná péče — domluvená pravidelná kapacita, ne velký projekt.',
      service: 'Péče o web'
    },
    CONSULT: {
      title: 'Nejdřív se v tom vyznat.',
      text: 'Projdeme s vámi, co má smysl řešit a co počká. Krátký rozhovor, ze kterého odejdete s prioritami — včetně toho, co zvládnete sami.',
      service: 'Konzultace a školení'
    },
    CUSTOM: {
      title: 'Zatím toho vím málo na doporučení.',
      text: 'Z odpovědí nejde jednoznačně určit jednu oblast — a to je v pořádku. Nejlepší další krok je krátký rozhovor, kde si to projdeme spolu.',
      service: 'Individuální rozhovor'
    }
  };

  const PRICE_RANGES = {
    WEB: 'Jednostránkový web od 18 900 Kč · 3–5 stránek od 26 900 Kč · 5–7 stránek od 36 900 Kč. Ceny jsou konečné, nejsem plátce DPH.',
    FOTO: 'Produktová fotografie od 3 900 Kč podle počtu produktů a záběrů. Přesnou cenu potvrdím před začátkem.',
    CONTENT: 'Obsah a katalogy od 6 900 Kč měsíčně podle rozsahu a kapacity.',
    ADMIN: 'Digitální asistence — cena podle rozsahu a kapacity, potvrzená písemně.',
    CARE: 'Péče o web od 1 900 Kč měsíčně podle rozsahu úprav a reakční doby.',
    AI: 'AI a automatizace — cena podle posouzení zadání, potvrzená písemně.',
    CONSULT: 'Konzultace a školení — cena podle rozsahu, potvrzená předem.',
    CUSTOM: 'Cena podle posouzení zadání. Bez potvrzeného rozsahu ji nestanovuji.'
  };

  const FIRST_STEPS_BY_AREA = {
    WEB: 'Projdu váš web a sepíšu, co kde drhne. Hodina, nic to nezavazuje.',
    FOTO: 'Projdu produkty a řeknu, co nafotit první a co může počkat.',
    CONTENT: 'Projdu obsah a katalog a řeknu, co dodat první.',
    AI: 'Projdeme spolu, které úkoly se dají přesunout mimo vás.',
    ADMIN: 'Projdeme, co se dá předat, a domluvíme rozsah.',
    CARE: 'Projdu, co web potřebuje, a navrhnu rozsah péče.',
    CONSULT: 'Půlhodinový rozhovor, ze kterého odejdete s prioritami.',
    CUSTOM: 'Krátký rozhovor, kde si to projdeme spolu.'
  };

  const TIPS = {
    WEB: 'Sepište pět věcí, které má zákazník na webu najít, a zkuste je najít do deseti sekund.',
    FOTO: 'Vyberte pět produktů, které prodávají nejvíc, a nafoťte je telefonem na denním světle.',
    CONTENT: 'Sepište deset otázek, na které se zákazníci ptají, a odpovězte na ně na webu.',
    ADMIN: 'Sepište úkoly, které děláte opakovaně každý týden. Tam se ztrácí nejvíc času.',
    CARE: 'Zkontrolujte, kdy jste naposledy aktualizovali web a jestli běží zálohy.',
    AI: 'Vypište tři činnosti, které děláte pořád dokola. U nich má automatizace největší smysl.',
    CONSULT: 'Sepište, co vás na současném webu štve a co by mělo být jinak.',
    CUSTOM: 'Sepište, co dnes funguje a co ne. Ušetříte tím první půlhodinu rozhovoru.'
  };

  /* ================= stav ================= */

  const storageKey = 'jd_diag_session';
  const state = {
    mode: 'quick',
    sessionId: null,
    startedAt: null,
    durationSec: 0,
    answers: [],
    index: 0,
    noTimer: false,
    timer: null,
    remaining: QUICK_TIME,
    questionStartedAt: 0,
    latencies: [],
    skipped: 0,
    completed: false,
    lastFocus: null,
    // výsledek
    scores: {}, constructs: {}, primary: null, secondary: null,
    confidence: 0, scope: null, route: 'custom', notes: []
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
    state.answers = [];
    state.index = 0;
    state.noTimer = false;
    state.remaining = QUICK_TIME;
    state.latencies = [];
    state.skipped = 0;
    state.completed = false;
    state.scores = {};
    state.constructs = {};
    state.primary = null;
    state.secondary = null;
    state.confidence = 0;
    state.scope = null;
    state.route = 'custom';
    state.notes = [];
    state.sessionId = newSessionId();
  }

  function openModal(trigger) {
    state.lastFocus = document.activeElement;
    resetState();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    showScreen('intro');
    if (fx) { fx.attach($('#diagCanvas')); fx.start(); }
    track('diagnostic_open', { test_version: TEST_VERSION, source: trigger?.dataset?.prefill || undefined });
  }

  function closeModal() {
    if (!state.completed && state.answers.length) {
      track('diagnostic_abandon', { test_version: TEST_VERSION, answered: state.answers.length, mode: state.mode });
    }
    stopTimer();
    if (fx) fx.stop();
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') state.lastFocus.focus();
  }

  /* ================= průchod ================= */

  const answered = (id) => state.answers.some((item) => item.id === id);
  const answerOf = (id) => state.answers.find((item) => item.id === id);

  function branchFor(basket) { return BASKET_BRANCH[basket] || 'K1'; }

  function nextQuestionId() {
    if (state.mode === 'deep' && !answered('T1')) return 'T1';
    if (!answered('P1')) return 'P1';

    const basket = answerOf('P1')?.basket;
    const first = branchFor(basket);
    if (!answered(first)) return first;

    if (state.mode === 'deep') {
      const second = SECOND_BRANCH[first];
      if (second) {
        const skipSecond = first === 'W1' && answerOf('W1')?.key === 'C';
        if (!skipSecond && !answered(second)) return second;
      }
    }

    if (!answered('N1')) return 'N1';
    if (!answered('R1')) return 'R1';

    if (state.mode === 'deep') {
      const slot = deepSlot();
      if (slot && !answered(slot)) return slot;
    }
    return null;
  }

  function deepSlot() {
    const domain = domainScores();
    const ranked = Object.entries(domain).sort((a, b) => b[1] - a[1]);
    const margin = ranked[0][1] - (ranked[1]?.[1] || 0);
    if (margin < 2) return 'V1';
    if (answerOf('P1')?.basket === 'media' && !answered('K2')) return 'K2';
    if (!answered('C1')) return 'C1';
    return null;
  }

  function domainScores() {
    const scores = {};
    Object.keys(AREAS).forEach((key) => { scores[key] = 0; });
    state.answers.forEach((item) => {
      Object.entries(item.domain || {}).forEach(([area, points]) => {
        scores[area] = (scores[area] || 0) + points;
      });
    });
    return scores;
  }

  function startGame(modeId, carry) {
    const previous = carry ? state.answers.slice() : [];
    const previousLatencies = carry ? state.latencies.slice() : [];
    const previousSession = state.sessionId;
    const previousStarted = state.startedAt;

    resetState();
    state.mode = modeId;
    state.sessionId = carry ? previousSession : state.sessionId;
    state.answers = previous;
    state.latencies = previousLatencies;
    state.startedAt = carry && previousStarted ? previousStarted : Date.now();
    state.noTimer = modeId !== 'quick';
    state.remaining = modeId === 'quick' ? QUICK_TIME : 0;
    state.index = state.answers.length;

    track('diagnostic_start', { test_version: TEST_VERSION, mode: modeId, no_timer: state.noTimer, carried: state.answers.length });
    renderQuestion();
  }

  function currentItem() {
    const id = nextQuestionId();
    return id ? ITEMS[id] : null;
  }

  function renderSteps() {
    const container = $('#diagSteps');
    if (!container) return;
    container.innerHTML = '';
    const limit = state.mode === 'quick' ? 4 : MAX_DEEP;
    for (let i = 0; i < limit; i += 1) {
      const span = document.createElement('span');
      span.textContent = String(i + 1);
      if (i < state.answers.length) span.className = 'done';
      if (i === state.answers.length) span.className = 'current';
      container.appendChild(span);
    }
  }

  function renderQuestion() {
    const item = currentItem();
    if (!item) return finishGame(false);
    state.questionStartedAt = Date.now();
    state.index = state.answers.length;

    const counter = $('#diagCounter');
    if (counter) {
      counter.textContent = state.mode === 'quick' && !state.noTimer
        ? `Rychlá výzva · zbývá ${Math.max(0, state.remaining)} s`
        : state.mode === 'quick'
          ? `Bez časomíry · otázka ${state.answers.length + 1}`
          : `Důkladná analýza · otázka ${state.answers.length + 1}`;
    }
    $('#diagQuestion').textContent = item.text;
    renderSteps();

    const progress = $('#diagProgress');
    if (progress) {
      const limit = state.mode === 'quick' ? 4 : MAX_DEEP;
      progress.style.width = `${(state.answers.length / limit) * 100}%`;
    }

    const options = $('#diagOptions');
    options.innerHTML = '';
    item.options.forEach((option, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'diag-option';
      button.dataset.key = option.key;
      button.style.setProperty('--i', String(i));
      button.innerHTML = `<span class="diag-key">${option.key}</span><span class="diag-option-text"></span>`;
      $('.diag-option-text', button).textContent = option.label;
      button.addEventListener('click', () => answer(item, option, button));
      options.appendChild(button);
    });

    const back = $('#diagBack');
    if (back) back.hidden = state.answers.length === 0;

    const hint = $('#diagInlineHint');
    if (hint) {
      if (state.mode === 'quick' && state.answers.length === 2) {
        hint.textContent = 'Půlka za námi. Zbytek je rychlý.';
        hint.hidden = false;
      } else if (state.mode === 'deep' && state.answers.length === MAX_DEEP - 1) {
        hint.textContent = 'Poslední otázka. Pak uvidíte výsledek.';
        hint.hidden = false;
      } else {
        hint.hidden = true;
      }
    }

    showScreen('question');
    setLive(`Otázka ${state.answers.length + 1}: ${item.text}`);
    startTimer();
  }

  function startTimer() {
    stopTimer();
    if (state.mode !== 'quick' || state.noTimer) {
      const timerEl = $('#diagTimer');
      if (timerEl) timerEl.textContent = '∞';
      return;
    }
    updateTimerDisplay();
    state.timer = window.setInterval(() => {
      state.remaining -= 1;
      updateTimerDisplay();
      const counter = $('#diagCounter');
      if (counter) counter.textContent = `Rychlá výzva · zbývá ${Math.max(0, state.remaining)} s`;
      if (state.remaining === 10 || state.remaining === 5) setLive(`Zbývá ${state.remaining} sekund.`);
      if (state.remaining <= 0) { stopTimer(); handleTimeout(); }
    }, 1000);
  }

  function stopTimer() {
    if (state.timer) { window.clearInterval(state.timer); state.timer = null; }
  }

  function updateTimerDisplay() {
    const timerEl = $('#diagTimer');
    if (!timerEl) return;
    if (state.mode !== 'quick' || state.noTimer) { timerEl.textContent = '∞'; return; }
    timerEl.textContent = String(Math.max(0, state.remaining));
    const bar = $('#diagTimerBar');
    if (bar) bar.style.width = `${(Math.max(0, state.remaining) / QUICK_TIME) * 100}%`;
    timerEl.classList.toggle('is-low', state.remaining <= 10);
  }

  function answer(item, option, button) {
    stopTimer();
    const latency = Math.max(0, Date.now() - state.questionStartedAt);
    state.latencies.push(latency);

    // odpověď na P1 může změnit větev — starou větev zahodit
    if (item.id === 'P1') {
      const oldBasket = answerOf('P1')?.basket;
      if (oldBasket && oldBasket !== option.basket) {
        state.answers = state.answers.filter((entry) => !['W1', 'W2', 'F1', 'F2', 'A1', 'A2', 'K1'].includes(entry.id));
      }
    }

    state.answers.push({
      id: item.id,
      question: state.answers.length + 1,
      questionText: item.text,
      key: option.key,
      answer: option.label,
      short: option.short,
      domain: option.domain || {},
      basket: option.basket || null,
      u: option.u || 0,
      r: option.r || 0,
      s: typeof option.s === 'number' ? option.s : null,
      a: typeof option.a === 'number' ? option.a : null,
      w: typeof option.w === 'number' ? option.w : null,
      p: typeof option.p === 'number' ? option.p : null,
      scope: option.scope || null,
      unknown: Boolean(option.unknown)
    });

    if (button) button.classList.add('is-picked');
    if (fx) fx.sounds.click();
    track('diagnostic_answer', {
      test_version: TEST_VERSION,
      mode: state.mode,
      question_id: item.id,
      question_index: state.answers.length,
      answer_id: option.key,
      latency_ms: latency,
      seconds_left: state.mode === 'quick' && !state.noTimer ? state.remaining : null
    });
    setLive(`Odpověď ${option.key} uložena.`);

    window.setTimeout(() => {
      if (!nextQuestionId()) finishGame(false);
      else renderQuestion();
    }, button ? 180 : 0);
  }

  function goBack() {
    if (!state.answers.length) return;
    const last = state.answers.pop();
    state.latencies.pop();
    if (last.id === 'P1') {
      state.answers = state.answers.filter((entry) => !['W1', 'W2', 'F1', 'F2', 'A1', 'A2', 'K1'].includes(entry.id));
    }
    renderQuestion();
  }

  function handleTimeout() {
    track('diagnostic_timeout', { test_version: TEST_VERSION, mode: state.mode, answered: state.answers.length });
    if (fx) fx.sounds.timeout();
    const info = $('#timeoutInfo');
    if (info) {
      info.textContent = state.answers.length
        ? `Máte uloženo ${state.answers.length} odpovědí. O nic nepřicházíte — můžeme pokračovat bez časomíry.`
        : 'Zatím nemáte žádnou odpověď — můžete pokračovat bez časomíry.';
    }
    const resultBtn = $('#timeoutResult');
    if (resultBtn) resultBtn.hidden = state.answers.length < 1;
    showScreen('timeout');
    setLive('Čas vypršel.');
  }

  function finishGame(fromTimeout) {
    stopTimer();
    state.completed = !fromTimeout;
    state.durationSec = state.startedAt ? Math.round((Date.now() - state.startedAt) / 1000) : 0;
    computeResult();
    track('diagnostic_complete', {
      test_version: TEST_VERSION, mode: state.mode,
      answered: state.answers.length, completed: state.completed, duration_sec: state.durationSec
    });
    renderResult();
    track('diagnostic_result', {
      test_version: TEST_VERSION, mode: state.mode,
      primary: state.primary, secondary: state.secondary,
      confidence: state.confidence, route: state.route,
      scope: state.scope || '', completed: state.completed
    });
    showScreen('result');
    sendSession();
    if (fx) {
      fx.sounds.success();
      const rect = $('.diag-modal', modal)?.getBoundingClientRect();
      fx.burst(rect ? rect.width / 2 : null, rect ? rect.height * 0.3 : null, 28);
    }
  }

  /* ================= vyhodnocení ================= */

  function computeResult() {
    const scores = domainScores();
    const constructs = { u: 0, r: 0, s: null, a: null, w: null, p: null };
    let unknowns = 0;

    state.answers.forEach((item) => {
      if (item.u) constructs.u = Math.max(constructs.u, item.u);
      if (item.r) constructs.r += item.r;
      if (typeof item.s === 'number') constructs.s = constructs.s === null ? item.s : Math.max(constructs.s, item.s);
      if (typeof item.a === 'number') constructs.a = item.a;
      if (typeof item.w === 'number') constructs.w = item.w;
      if (typeof item.p === 'number') constructs.p = item.p;
      if (item.unknown) unknowns += 1;
    });

    state.scores = scores;
    state.constructs = constructs;
    state.scope = answerOf('W2')?.scope || answerOf('F2')?.scope || answerOf('A1')?.scope || null;

    // --- srážky důvěry podle psychologova modelu ---
    let deductions = 0;
    const notes = [];

    // nekonzistence
    const t1 = answerOf('T1');
    const n1 = answerOf('N1');
    if (t1?.key === 'B' && n1?.key === 'D') { deductions += 20; notes.push('spouštěč a termín si odporují'); }
    const p1 = answerOf('P1');
    if (p1?.basket === 'manual' && answerOf('A1')?.key === 'D') { deductions += 20; notes.push('ruční práce se nepotvrdila'); }
    if (p1?.basket === 'web' && answerOf('W1')?.key === 'A') { deductions += 20; notes.push('stav webu si odporuje (starý web vs. žádný web)'); }
    if (p1?.basket === 'web' && answerOf('W1')?.key === 'C' && answerOf('V1')?.key === 'A') { deductions += 20; notes.push('web vs. péče se rozchází'); }
    if (answerOf('R1')?.key === 'A' && answerOf('K2')?.key === 'D') { deductions += 10; notes.push('rozhodování vs. forma spolupráce'); }

    // sociálně žádoucí kombinace
    const desirable = [answerOf('C1')?.key === 'C', answerOf('K2')?.key === 'C', answerOf('K1')?.key === 'B'].filter(Boolean).length;
    if (desirable >= 3) deductions += 20;
    else if (desirable === 2) deductions += 10;

    // unáhlené klikání
    const avgLatency = state.latencies.length ? state.latencies.reduce((a, b) => a + b, 0) / state.latencies.length : 0;
    const quickClicks = state.latencies.filter((value) => value < 1200).length;
    if (quickClicks >= Math.ceil(state.latencies.length / 2) && state.latencies.length >= 3) deductions += 15;
    if (state.durationSec > 0 && state.latencies.length >= 4 && avgLatency < 1300) deductions += 5;

    // nevím
    if (unknowns === 1) deductions += 10;
    else if (unknowns >= 2) deductions += 25;

    // chybějící konstrukty
    if (constructs.s === null) deductions += 10;
    if (constructs.a === null) deductions += 5;
    if (constructs.p === null) deductions += 5;

    // nejasná doména
    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const margin = ranked[0][1] - (ranked[1]?.[1] || 0);
    if (margin < 2) deductions += 15;
    if (ranked[0][1] === 0) deductions += 25;

    // nízký tlak
    if ((constructs.u || 0) === 0 && n1?.key === 'D') deductions += 10;

    // rychlý režim je sám o sobě méně jistý
    if (state.mode === 'quick') deductions += 8;
    // neúplný průchod
    if (!state.completed) deductions += 10;

    let confidence = Math.max(0, Math.min(90, 100 - deductions));
    state.confidence = confidence;
    state.notes = notes;

    // --- routing ---
    if (confidence >= 78) state.route = 'full';
    else if (confidence >= 55) state.route = 'caveat';
    else if (confidence >= 35) state.route = 'invite';
    else state.route = 'talk';

    if (state.route === 'invite' || state.route === 'talk') {
      state.primary = null;
      state.secondary = null;
      return;
    }

    const top = ranked[0][0];
    state.primary = top;
    const second = ranked[1];
    state.secondary = state.route === 'caveat' && second && second[1] > 0 ? second[0] : null;
  }

  /* ================= výsledek ================= */

  function confidenceLabel(value) {
    const num = Number(value) || 0;
    if (num >= 78) return 'vysoká';
    if (num >= 55) return 'střední';
    if (num >= 35) return 'nižší';
    return 'nízká';
  }

  function buildKnow() {
    const parts = [];
    const p1 = answerOf('P1');
    const w1 = answerOf('W1');
    const f1 = answerOf('F1');
    const a1 = answerOf('A1');
    const s = state.constructs.s;
    const n1 = answerOf('N1');
    const r1 = answerOf('R1');

    if (p1) parts.push(p1.short);
    if (w1) parts.push(w1.short);
    if (f1) parts.push(f1.short);
    if (a1) parts.push(a1.short);
    if (s !== null && s > 0) parts.push(`rozsah ${['', 'malý', 'střední', 'velký'][s]}`);
    if (n1) parts.push(n1.short);
    if (r1) parts.push(r1.short);
    return parts.length ? `Co víme: ${parts.join(' · ')}.` : '';
  }

  function buildUnknown() {
    const missing = [];
    if (state.constructs.s === null) missing.push('rozsah');
    if (state.constructs.a === null) missing.push('kdo to bude dělat');
    if (state.constructs.p === null) missing.push('jak se rozhoduje o penězích');
    if (!answerOf('N1')) missing.push('termín');
    if (!answerOf('R1')) missing.push('kdo rozhoduje');
    return missing.length ? `Co nevíme: ${missing.join(', ')}.` : '';
  }

  function renderResult() {
    const route = state.route;
    const result = state.primary ? RESULTS[state.primary] : RESULTS.CUSTOM;

    $('#resultTitle').textContent = result.title;
    $('#resultText').textContent = result.text;

    const chip = $('#resultService');
    if (chip) chip.textContent = state.primary ? result.service : 'Individuální rozhovor';

    const why = $('#resultWhy');
    if (why) why.textContent = buildKnow();

    const step = $('#resultStep');
    if (step) {
      step.textContent = state.primary
        ? FIRST_STEPS_BY_AREA[state.primary]
        : FIRST_STEPS_BY_AREA.CUSTOM;
    }

    const scope = $('#resultScope');
    if (scope) {
      if (state.scope && state.primary) {
        scope.textContent = `Orientační rozsah podle odpovědí: ${state.scope}.`;
        scope.hidden = false;
      } else scope.hidden = true;
    }

    const price = $('#resultPrice');
    if (price) price.hidden = true; // cena až v nabídce, ne ve hře

    const tip = $('#resultTip');
    if (tip) {
      if (state.primary && route === 'full') {
        tip.innerHTML = '<strong>Můžete udělat hned</strong>' + TIPS[state.primary];
        tip.hidden = false;
      } else tip.hidden = true;
    }

    const confidenceEl = $('#resultConfidence');
    if (confidenceEl) {
      confidenceEl.textContent = `Jistota: ${confidenceLabel(state.confidence)}`;
      confidenceEl.dataset.level = confidenceLabel(state.confidence);
    }

    const secondaryEl = $('#resultSecondary');
    if (secondaryEl) {
      if (state.secondary && state.secondary !== state.primary) {
        secondaryEl.textContent = `Může s tím souviset i: ${AREAS[state.secondary]}.`;
        secondaryEl.hidden = false;
      } else secondaryEl.hidden = true;
    }

    const cta = $('#resultCta');
    if (cta) cta.textContent = state.primary && route === 'full' ? 'Probrat to se mnou (20 min)' : 'Domluvit rozhovor';

    const deepBtn = $('#resultDeep');
    if (deepBtn) deepBtn.hidden = state.mode === 'deep';

    const incomplete = $('#resultIncomplete');
    if (incomplete) {
      const unknown = buildUnknown();
      incomplete.textContent = unknown;
      incomplete.hidden = !unknown;
    }
  }

  /* ================= poptávka ================= */

  function startLead() {
    const message = $('#leadMessage');
    if (message && !message.value.trim()) {
      const area = state.primary ? RESULTS[state.primary].service : 'individuální rozhovor';
      message.value = `Z 30sekundové výzvy mi vyšlo: ${area}.`;
    }
    track('lead_form_open', { test_version: TEST_VERSION, mode: state.mode, primary: state.primary, confidence: state.confidence });
    showScreen('lead');
  }

  function setStatus(message, kind) {
    const status = $('#leadStatus');
    if (!status) return;
    status.textContent = message || '';
    status.className = 'form-status' + (message ? ' show ' + kind : '');
  }

  function buildDiagnostic() {
    return {
      version: TEST_VERSION,
      sessionId: state.sessionId,
      mode: state.mode,
      startedAt: state.startedAt ? new Date(state.startedAt).toISOString() : null,
      completedAt: new Date().toISOString(),
      completed: state.completed,
      answered: state.answers.length,
      durationSec: state.durationSec,
      avgLatencyMs: state.latencies.length ? Math.round(state.latencies.reduce((a, b) => a + b, 0) / state.latencies.length) : null,
      noTimer: state.noTimer,
      answers: state.answers.map((item) => ({ id: item.id, question: item.question, key: item.key, answer: item.answer })),
      scores: state.scores,
      constructs: state.constructs,
      primary: state.primary,
      secondary: state.secondary,
      confidence: state.confidence,
      route: state.route,
      notes: state.notes || [],
      scope: state.scope,
      recommendedService: state.primary ? RESULTS[state.primary].service : 'Individuální rozhovor'
    };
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
      diagnostic: buildDiagnostic()
    };
  }

  // Anonymní uložení relace (bez osobních údajů) pro statistiku.
  function sendSession() {
    try {
      const campaignSource = document.referrer ? (() => { try { return new URL(document.referrer).hostname.slice(0, 80); } catch (error) { return null; } })() : null;
      fetch('/api/diag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diagnostic: buildDiagnostic(), campaignSource }),
        keepalive: true
      }).catch(() => {});
    } catch (error) { /* statika nesmí rozbít hru */ }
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
        track('lead_submit_success', { test_version: TEST_VERSION, mode: state.mode, primary: state.primary, confidence: state.confidence });
        showScreen('done');
        if (fx) fx.sounds.success();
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

  /* ================= ovládání ================= */

  $$('[data-open-diag]').forEach((button) => {
    button.addEventListener('click', (event) => { event.preventDefault(); openModal(button); });
  });

  $('#diagClose')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });

  $('#diagSound')?.addEventListener('click', (event) => {
    event.preventDefault();
    const button = $('#diagSound');
    const next = button?.getAttribute('aria-pressed') !== 'true';
    if (fx) fx.setSound(next);
    button?.setAttribute('aria-pressed', String(next));
    button?.setAttribute('aria-label', next ? 'Vypnout zvuk' : 'Zapnout zvuk');
    if (button) button.textContent = next ? '♫' : '♪';
    if (next && fx) fx.sounds.click();
  });

  document.addEventListener('keydown', (event) => {
    if (!modal.classList.contains('open')) return;
    if (event.key === 'Escape') { event.preventDefault(); closeModal(); return; }

    if (screens.question?.classList.contains('active')) {
      const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
      const key = event.key.toUpperCase();
      const letter = map[event.key] || (['A', 'B', 'C', 'D'].includes(key) ? key : null);
      if (letter) {
        const option = currentItem()?.options.find((item) => item.key === letter);
        if (option) { event.preventDefault(); answer(currentItem(), option, $(`.diag-option[data-key="${letter}"]`)); }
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

  $('#diagStart')?.addEventListener('click', () => startGame('quick'));
  $('#diagDeep')?.addEventListener('click', () => startGame('deep', state.mode === 'quick' && state.answers.length > 0));
  $('#diagBack')?.addEventListener('click', goBack);
  $('#timeoutContinue')?.addEventListener('click', () => {
    state.noTimer = true;
    state.mode = 'quick';
    renderQuestion();
  });
  $('#timeoutResult')?.addEventListener('click', () => finishGame(true));
  $('#resultStartLead')?.addEventListener('click', () => { track('result_cta_click', { mode: state.mode, primary: state.primary, cta: 'lead' }); startLead(); });
  $('#resultRetry')?.addEventListener('click', () => startGame(state.mode));
  $('#resultDeep')?.addEventListener('click', () => {
    track('result_cta_click', { mode: state.mode, primary: state.primary, cta: 'deep' });
    startGame('deep', state.mode === 'quick');
  });
  $('#leadBack')?.addEventListener('click', () => showScreen('result'));
  $('#leadSubmit')?.addEventListener('click', submitLead);
  $('#leadConsent')?.addEventListener('change', () => { $('#leadConsentRow')?.classList.remove('error'); setStatus('', ''); });
  $('#doneClose')?.addEventListener('click', closeModal);
})();
