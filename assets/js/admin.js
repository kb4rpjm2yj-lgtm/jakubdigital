/* JakubDigital — administrace poptávek (cookie auth, bez knihoven) */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);

  const loginCard = $('#loginCard');
  const dashboard = $('#dashboard');
  const loginForm = $('#loginForm');
  const loginMsg = $('#loginMsg');
  const exportLink = $('#exportLink');
  const refreshBtn = $('#refreshBtn');
  const logoutBtn = $('#logoutBtn');

  const AREA_LABELS = {
    WEB: 'Weby a digitální prezentace',
    FOTO: 'Produktová fotografie',
    CONTENT: 'Obsah, katalogy a e-commerce',
    AI: 'AI, automatizace a nástroje',
    ADMIN: 'Digitální asistence',
    CARE: 'Péče o web',
    CONSULT: 'Konzultace a školení',
    CUSTOM: 'Individuální rozhovor'
  };

  const ROUTE_LABELS = { full: 'plné doporučení', caveat: 's výhradou', invite: 'jen pozvání', talk: 'jen rozhovor' };

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function api(path, options = {}) {
    const response = await fetch(path, {
      credentials: 'same-origin',
      headers: options.body ? { 'content-type': 'application/json' } : {},
      ...options
    });
    let data = {};
    try { data = await response.json(); } catch (error) {}
    return { response, data };
  }

  function showDashboard() {
    loginCard.hidden = true;
    dashboard.hidden = false;
    exportLink.hidden = false;
    refreshBtn.hidden = false;
    logoutBtn.hidden = false;
    loadDashboard();
  }

  function showLogin(message = '') {
    loginCard.hidden = false;
    dashboard.hidden = true;
    exportLink.hidden = true;
    refreshBtn.hidden = true;
    logoutBtn.hidden = true;
    loginMsg.textContent = message;
  }

  function statCard(value, label) {
    return `<div class="admin-stat"><b>${esc(value)}</b><span>${esc(label)}</span></div>`;
  }

  function renderBars(container, rows, labels = {}) {
    if (!container) return;
    if (!rows || !rows.length) { container.innerHTML = '<p class="admin-empty">Zatím žádná data.</p>'; return; }
    const max = Math.max(...rows.map((row) => Number(row.pocet) || 0), 1);
    container.innerHTML = rows.map((row) => {
      const key = String(row.klic || '—');
      const label = labels[key] || AREA_LABELS[key] || key;
      const width = Math.round(((Number(row.pocet) || 0) / max) * 100);
      return `<div class="admin-bar"><span>${esc(label)}</span><i style="width:${Math.max(2, width)}%"></i><span>${esc(row.pocet)}</span></div>`;
    }).join('');
  }

  async function loadDashboard() {
    const { response, data } = await api('/api/admin/stats');
    if (response.status === 401) { showLogin('Přihlášení vypršelo.'); return; }
    if (!data.ok) { showLogin('Data se nepodařilo načíst.'); return; }

    const cards = [
      statCard(data.leads.total, 'poptávek celkem'),
      statCard(data.leads.week, 'poptávek za 7 dní'),
      statCard(data.leads.month, 'poptávek za 30 dní'),
      statCard(`${data.sessions.total} / ${data.sessions.completionRate} %`, 'relací / dokončených'),
    ];
    $('#statCards').innerHTML = cards.join('');
    renderBars($('#primaryBars'), data.byPrimary);
    renderBars($('#routeBars'), data.byRoute, ROUTE_LABELS);
    renderLeads();
  }

  async function renderLeads() {
    const wrap = $('#leadsWrap');
    const { response, data } = await api('/api/admin/leads?limit=50');
    if (response.status === 401) { showLogin('Přihlášení vypršelo.'); return; }
    if (!data.ok || !data.leads?.length) { wrap.innerHTML = '<p class="admin-empty">Zatím žádné poptávky.</p>'; return; }

    const rows = data.leads.map((lead) => `
      <tr>
        <td>${esc((lead.created_at || '').slice(0, 16))}</td>
        <td>${esc(lead.name)}<br><span class="muted">${esc(lead.email)}</span></td>
        <td>${esc(lead.company || '—')}</td>
        <td>${esc(AREA_LABELS[lead.primary_result] || lead.primary_result || '—')}<br><span class="muted">${lead.confidence ? 'jistota ' + esc(lead.confidence) + ' %' : ''}</span></td>
        <td><button type="button" data-detail="${esc(lead.id)}">Detail</button><br><button type="button" data-delete="${esc(lead.id)}">Smazat</button></td>
      </tr>`).join('');

    wrap.innerHTML = `<table class="admin-table">
      <thead><tr><th>Datum</th><th>Kontakt</th><th>Firma</th><th>Doporučení</th><th></th></tr></thead>
      <tbody>${rows}</tbody></table><div id="leadDetail"></div>`;
  }

  async function showDetail(id) {
    const detail = $('#leadDetail');
    if (!detail) return;
    detail.innerHTML = '<p class="admin-empty">Načítám…</p>';
    const { data } = await api('/api/admin/leads?id=' + encodeURIComponent(id));
    if (!data.ok) { detail.innerHTML = '<p class="admin-empty">Detail se nepodařilo načíst.</p>'; return; }

    const lead = data.lead;
    const answers = Array.isArray(lead.answers) ? lead.answers : [];
    detail.innerHTML = `<div class="admin-detail">
      <dl>
        <dt>Jméno</dt><dd>${esc(lead.name)}</dd>
        <dt>E-mail</dt><dd>${esc(lead.email)}</dd>
        <dt>Firma</dt><dd>${esc(lead.company || '—')}</dd>
        <dt>Telefon</dt><dd>${esc(lead.phone || '—')}</dd>
        <dt>Web</dt><dd>${esc(lead.website || '—')}</dd>
        <dt>Termín</dt><dd>${esc(lead.desired_timing || '—')}</dd>
        <dt>Rozpočet</dt><dd>${esc(lead.budget_range || '—')}</dd>
        <dt>Zdroj</dt><dd>${esc(lead.source || '—')}</dd>
        <dt>Doporučení</dt><dd>${esc(lead.recommended_service || '—')}</dd>
        <dt>Režim</dt><dd>${esc(lead.mode || '—')} · jistota ${esc(lead.confidence ?? '—')} % · ${esc(ROUTE_LABELS[lead.route] || lead.route || '')}</dd>
        <dt>Zpráva</dt><dd>${esc(lead.message || '—')}</dd>
      </dl>
      <strong>Odpovědi z výzvy</strong>
      ${answers.length ? '<ul>' + answers.map((a) => `<li><span class="muted">${esc(a.id)}:</span> ${esc(a.answer)}</li>`).join('') + '</ul>' : '<p class="muted">Bez odpovědí.</p>'}
      ${lead.diagnostic_session_id ? `<p class="muted">Relace: ${esc(lead.diagnostic_session_id)}</p>` : ''}
    </div>`;
  }

  async function deleteLead(id) {
    if (!window.confirm('Opravdu smazat tuto poptávku? Akce je nevratná.')) return;
    const { data } = await api('/api/admin/delete', { method: 'POST', body: JSON.stringify({ id: Number(id) }) });
    if (data.ok) { loadDashboard(); } else { window.alert('Smazání se nepodařilo.'); }
  }

  $('#leadsWrap')?.addEventListener('click', (event) => {
    const detailBtn = event.target.closest('[data-detail]');
    if (detailBtn) { showDetail(detailBtn.dataset.detail); return; }
    const deleteBtn = event.target.closest('[data-delete]');
    if (deleteBtn) deleteLead(deleteBtn.dataset.delete);
  });

  loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const password = $('#adminPassword')?.value || '';
    loginMsg.textContent = '';
    const { response, data } = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) });
    if (response.ok && data.ok) { showDashboard(); return; }
    loginMsg.textContent = response.status === 429
      ? 'Příliš mnoho pokusů. Zkuste to za minutu.'
      : 'Špatné heslo.';
  });

  refreshBtn?.addEventListener('click', loadDashboard);
  logoutBtn?.addEventListener('click', async () => { await api('/api/admin/logout', { method: 'POST' }); showLogin('Odhlášeno.'); });

  // Po načtení zkusit rovnou dashboard (cookie může být platná).
  (async () => {
    const { response } = await api('/api/admin/stats');
    if (response.ok) showDashboard();
    else showLogin('');
  })();
})();
