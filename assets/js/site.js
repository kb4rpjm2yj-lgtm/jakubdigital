/* JakubDigital — společný shell: mobilní navigace, sticky CTA, drobnosti */
(() => {
  'use strict';

  const nav = document.getElementById('navLinks');
  const toggle = document.getElementById('menuToggle');

  const setNav = (open) => {
    if (!nav || !toggle) return;
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Zavřít navigaci' : 'Otevřít navigaci');
  };

  if (nav && toggle) {
    toggle.addEventListener('click', () => setNav(!nav.classList.contains('open')));
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setNav(false)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('open')) setNav(false);
    });
    document.addEventListener('click', (event) => {
      if (!nav.classList.contains('open')) return;
      if (nav.contains(event.target) || toggle.contains(event.target)) return;
      setNav(false);
    });
  }

  // Zvýraznění aktuální stránky v navigaci
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  document.querySelectorAll('.nav-links a[href^="/"], .footer-col a[href^="/"]').forEach((link) => {
    const href = link.getAttribute('href').replace(/\/+$/, '') || '/';
    if (href === path && href !== '/') link.setAttribute('aria-current', 'page');
  });

  // Sticky CTA na mobilu — objeví se po opuštění úvodní obrazovky
  const stickyCta = document.querySelector('.mobile-cta');
  const hero = document.querySelector('.hero');

  // …a schová se, když je na obrazovce herní sekce (má vlastní CTA)
  const diagSection = document.getElementById('poptavka');
  if (stickyCta && diagSection && 'IntersectionObserver' in window) {
    const diagObserver = new IntersectionObserver((entries) => {
      stickyCta.classList.toggle('is-hidden', entries[0].isIntersecting);
    }, { threshold: 0.25 });
    diagObserver.observe(diagSection);
  }
  if (stickyCta && hero && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      stickyCta.classList.toggle('is-visible', !entries[0].isIntersecting);
    }, { threshold: 0.02 });
    observer.observe(hero);
  } else if (stickyCta && hero) {
    const update = () => stickyCta.classList.toggle('is-visible', window.scrollY > hero.offsetHeight);
    window.addEventListener('scroll', update, { passive: true });
    update();
  }
})();
