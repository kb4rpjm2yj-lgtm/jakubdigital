/* JakubDigital — analytika: GA4 události + měření zobrazení služeb
 * Události jdou přes gtag (Consent Mode v2 — bez souhlasu jen cookieless signál).
 * Nikdy neposíláme jméno, e-mail ani volný text poptávky.
 */
(() => {
  'use strict';

  const safe = (name, params = {}) => {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, params);
      }
    } catch (error) {
      /* analytika nesmí nikdy rozbít stránku */
    }
  };

  // Veřejný pomocník pro ostatní skripty (hra, formulář)
  window.jdTrack = safe;

  // service_view — když se sekce/oblast služby dostane do viewportu
  const sections = document.querySelectorAll('[data-service-view]');
  if (sections.length && 'IntersectionObserver' in window) {
    const seen = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const name = entry.target.getAttribute('data-service-view');
        if (seen.has(name)) return;
        seen.add(name);
        safe('service_view', { service: name });
      });
    }, { threshold: 0.4 });
    sections.forEach((section) => observer.observe(section));
  }

  // Kliknutí na doporučenou službu / CTA s datovým atributem
  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-track]');
    if (!el) return;
    const name = el.getAttribute('data-track');
    const service = el.getAttribute('data-service') || undefined;
    safe(name, service ? { service } : {});
  });
})();
