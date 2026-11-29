/* JakubDigital — poptávkový průvodce (modal) + odesílání na /api/contact */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const modal = $('#funnelModal');
  const form = $('#briefForm');
  if (!modal || !form) return;

  let lastFocus = null;
  let selectedSegment = '';
  const selectedServices = new Set();
  const steps = $$('[data-modal-step]', modal);
  const progress = $$('#modalProgress span');
  const finishButton = $('#modalFinish');
  const statusBox = $('#formStatus');

  const getValue = (id) => ($('#' + id)?.value || '').trim();
  const setError = (id, message = '') => {
    const el = $('#' + id);
    if (el) el.textContent = message;
  };
  const setStatus = (kind, message = '') => {
    if (!statusBox) return;
    statusBox.textContent = message;
    statusBox.className = 'form-status' + (message ? ' show ' + kind : '');
  };

  function refreshChoices() {
    $$('#segmentOptions [data-segment]').forEach((button) => {
      const selected = button.dataset.segment === selectedSegment;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $$('#serviceOptions [data-value]').forEach((button) => {
      const selected = selectedServices.has(button.dataset.value);
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function showStep(index) {
    steps.forEach((step, i) => {
      step.classList.toggle('active', i === index);
      step.setAttribute('aria-hidden', String(i !== index));
    });
    progress.forEach((bar, i) => bar.classList.toggle('active', i < Math.min(index + 1, 3)));
    const progressEl = $('#modalProgress');
    if (progressEl) {
      progressEl.setAttribute('aria-valuenow', String(Math.min(index + 1, 3)));
      progressEl.setAttribute('aria-valuetext', `Krok ${Math.min(index + 1, 3)} ze 3`);
    }
    const dialog = modal.querySelector('.funnel-modal');
    if (dialog) dialog.scrollTop = 0;
    const focusTarget = steps[index]?.querySelector('button, input, select, textarea');
    if (focusTarget && index < 3) requestAnimationFrame(() => focusTarget.focus());
  }

  function resetWizard(trigger) {
    form.reset();
    selectedSegment = trigger?.dataset.segment || '';
    selectedServices.clear();
    if (trigger?.dataset.prefill) selectedServices.add(trigger.dataset.prefill);
    ['modalError', 'serviceError', 'contactError'].forEach((id) => setError(id));
    setStatus('', '');
    if (finishButton) {
      finishButton.disabled = false;
      finishButton.innerHTML = 'Odeslat poptávku <span>→</span>';
    }
    refreshChoices();
  }

  function openModal(trigger) {
    lastFocus = document.activeElement;
    resetWizard(trigger);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    showStep(0);
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  $$('[data-open-funnel]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      openModal(button);
    });
  });

  $('#modalClose')?.addEventListener('click', closeModal);
  $('#modalCancel')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (!modal.classList.contains('open')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key === 'Tab') {
      const focusable = $$('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]', modal)
        .filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  $$('#segmentOptions [data-segment]').forEach((button) => button.addEventListener('click', () => {
    selectedSegment = button.dataset.segment;
    setError('modalError');
    refreshChoices();
  }));

  $$('#serviceOptions [data-value]').forEach((button) => button.addEventListener('click', () => {
    const value = button.dataset.value;
    if (selectedServices.has(value)) selectedServices.delete(value);
    else selectedServices.add(value);
    setError('serviceError');
    refreshChoices();
  }));

  $('#modalNext0')?.addEventListener('click', () => {
    if (!selectedSegment) {
      setError('modalError', 'Vyberte prosím možnost, která je vaší situaci nejbližší.');
      return;
    }
    setError('modalError');
    showStep(1);
  });

  $('#modalBack1')?.addEventListener('click', () => showStep(0));
  $('#modalNext1')?.addEventListener('click', () => {
    if (!selectedServices.size) {
      setError('serviceError', 'Vyberte alespoň jednu oblast, nebo se vraťte a upřesněte svou situaci.');
      return;
    }
    setError('serviceError');
    showStep(2);
  });
  $('#modalBack2')?.addEventListener('click', () => showStep(1));

  const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

  function buildBrief() {
    const areas = [...selectedServices].map((value) => '• ' + value).join('\n');
    return [
      'JAKUBDIGITAL — ZADÁNÍ POPTÁVKY',
      '========================================',
      '',
      'Typ zákazníka / projektu:',
      selectedSegment || 'Neuvedeno',
      '',
      'Oblasti zájmu:',
      areas || 'Neuvedeno',
      '',
      'Co potřebuji vyřešit:',
      getValue('modalMessage') || 'Bude upřesněno při rozhovoru.',
      '',
      'Termín:', getValue('modalTiming') || 'Neuvedeno',
      'Rozpočtová představa:', getValue('modalBudget') || 'Neuvedeno',
      '',
      'Kontakt:',
      'Jméno: ' + (getValue('modalName') || 'Neuvedeno'),
      'Firma / organizace: ' + (getValue('modalCompany') || 'Neuvedeno'),
      'E-mail: ' + (getValue('modalEmail') || 'Neuvedeno'),
      'Telefon: ' + (getValue('modalPhone') || 'Neuvedeno'),
      'Zdroj: ' + (getValue('modalSource') || 'Neuvedeno')
    ].join('\n');
  }

  function collectedPayload() {
    return {
      segment: selectedSegment,
      services: [...selectedServices],
      message: getValue('modalMessage'),
      timing: getValue('modalTiming'),
      budget: getValue('modalBudget'),
      name: getValue('modalName'),
      company: getValue('modalCompany'),
      email: getValue('modalEmail'),
      phone: getValue('modalPhone'),
      source: getValue('modalSource'),
      consent: $('#modalConsent')?.checked ? 'ano' : 'ne',
      website: getValue('modalWebsite')
    };
  }

  function showResult(ok, message) {
    $('#modalSummary').textContent = buildBrief();
    const title = $('#resultTitle');
    const lead = $('#resultLead');
    if (ok) {
      if (title) title.textContent = 'Zadání je odeslané.';
      if (lead) lead.textContent = 'Díky. Ozvu se do 24 hodin — obvykle dřív. Souhrn si můžete zkopírovat nebo stáhnout.';
    } else {
      if (title) title.textContent = 'Zadání je připravené.';
      if (lead) lead.textContent = message || 'Odeslání se nezdařilo. Zkuste to prosím znovu, nebo napište přímo na jakub@jakubdigital.cz.';
    }
    showStep(3);
  }

  function showSendError(reason) {
    setStatus('error', reason + ' Zkuste to prosím znovu, nebo napište přímo na jakub@jakubdigital.cz (údaje zůstaly vyplněné).');
    showStep(2);
  }

  async function submitBrief() {
    const name = getValue('modalName');
    const email = getValue('modalEmail');
    const consent = $('#modalConsent')?.checked;

    if (!name) {
      setError('contactError', 'Doplňte prosím své jméno.');
      $('#modalName')?.focus();
      return;
    }
    if (!validEmail(email)) {
      setError('contactError', 'Zkontrolujte prosím e-mailovou adresu.');
      $('#modalEmail')?.focus();
      return;
    }
    if (!consent) {
      setError('contactError', 'Bez souhlasu se zpracováním údajů poptávku odeslat nemůžu.');
      $('#consentRow')?.classList.add('error');
      $('#modalConsent')?.focus();
      return;
    }
    setError('contactError');
    $('#consentRow')?.classList.remove('error');
    setStatus('', '');

    if (finishButton) {
      finishButton.disabled = true;
      finishButton.textContent = 'Odesílám…';
    }

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(collectedPayload())
      });
      let data = {};
      try { data = await response.json(); } catch {}
      if (response.ok && data.ok) {
        showResult(true);
      } else if (response.status === 429) {
        showSendError('Z jednoho zařízení už dnes přišlo víc poptávek.');
      } else if (response.status === 400) {
        showSendError('Něco v zadání chybí nebo je špatně vyplněné.');
      } else {
        showSendError('Odeslání se nezdařilo.');
      }
    } catch (error) {
      showSendError('Spojení se nepodařilo.');
    } finally {
      if (finishButton) {
        finishButton.disabled = false;
        finishButton.innerHTML = 'Odeslat poptávku <span>→</span>';
      }
    }
  }

  finishButton?.addEventListener('click', submitBrief);
  $('#modalConsent')?.addEventListener('change', () => {
    $('#consentRow')?.classList.remove('error');
    setError('contactError');
  });

  $('#modalBack3')?.addEventListener('click', () => showStep(2));

  function downloadBrief() {
    const blob = new Blob(['\uFEFF', buildBrief()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'jakubdigital-zadani.txt';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $('#modalDownload')?.addEventListener('click', downloadBrief);
  $('#modalCopy')?.addEventListener('click', async () => {
    const text = buildBrief();
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const temporary = document.createElement('textarea');
        temporary.value = text;
        temporary.style.position = 'fixed';
        temporary.style.opacity = '0';
        document.body.appendChild(temporary);
        temporary.select();
        const copied = document.execCommand('copy');
        temporary.remove();
        if (!copied) throw new Error('Kopírování není dostupné.');
      }
      $('#modalCopy').textContent = 'Zkopírováno ✓';
    } catch (error) {
      $('#modalCopy').textContent = 'Kopírování se nezdařilo';
    }
  });
})();
