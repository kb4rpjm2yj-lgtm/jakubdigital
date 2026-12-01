/* JakubDigital — samostatný kontaktní formulář na homepage (POST /api/contact) */
(() => {
  'use strict';
  const form = document.getElementById('contactForm');
  if (!form) return;

  const status = document.getElementById('contactStatus');
  const button = document.getElementById('contactSubmit');
  const consentRow = document.getElementById('contactConsentRow');
  const value = (id) => (document.getElementById(id)?.value || '').trim();

  const setStatus = (message, kind) => {
    if (!status) return;
    status.textContent = message || '';
    status.className = 'form-status' + (message ? ' show ' + kind : '');
  };
  const fail = (message, focusId) => {
    setStatus(message, 'error');
    if (focusId) document.getElementById(focusId)?.focus();
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const payload = {
      name: value('contactName'),
      email: value('contactEmail'),
      company: value('contactCompany'),
      message: value('contactMessage'),
      consent: document.getElementById('contactConsent')?.checked ? 'ano' : 'ne',
      website: value('contactHp'),
      source: 'homepage-form',
      diagnostic: null
    };

    if (!payload.name) return fail('Doplňte prosím své jméno.', 'contactName');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) return fail('Zkontrolujte prosím e-mailovou adresu.', 'contactEmail');
    if (payload.consent !== 'ano') {
      consentRow?.classList.add('error');
      return fail('Bez souhlasu se zpracováním údajů zprávu odeslat nemůžu.', 'contactConsent');
    }
    consentRow?.classList.remove('error');
    setStatus('', '');

    const original = button ? button.textContent : '';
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
        form.reset();
        if (typeof window.jdTrack === 'function') window.jdTrack('contact_form_submit', { source: 'homepage' });
        setStatus('Děkuji, zpráva je odeslaná. Ozvu se do 24 hodin, obvykle dřív.', 'success');
      } else if (response.status === 429) {
        setStatus('Z jednoho zařízení už dnes přišlo víc zpráv. Zkuste to za chvíli, nebo napište přímo na jakub@jakubdigital.cz.', 'error');
      } else {
        setStatus('Odeslání se nezdařilo. Zkuste to znovu, nebo napište přímo na jakub@jakubdigital.cz.', 'error');
      }
    } catch (error) {
      setStatus('Spojení se nepodařilo. Zkontrolujte internet, nebo napište přímo na jakub@jakubdigital.cz.', 'error');
    } finally {
      if (button) { button.disabled = false; button.textContent = original; }
    }
  });

  document.getElementById('contactConsent')?.addEventListener('change', () => {
    consentRow?.classList.remove('error');
    setStatus('', '');
  });
})();
