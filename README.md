# JakubDigital — web

Osobní web Jakuba Málka (jakubdigital.cz) — externí digitální partner pro živnostníky, malé firmy, e-shopy a organizace.

**Technologie:** statický HTML + CSS + vanilla JS (žádný build, žádné frameworky)
**Nasazení:** `git push origin main` → Cloudflare Pages (projekt `jakubdigital`) → automatický deploy

## Vizuální systém (v8, 2026-11)

- `assets/css/site.css` — design systém: tokeny (papír `#f4f2eb`, inkoust `#1b2723`, oranž `#ec6444`, lime `#d9ed91`, tmavá `#1d2925`), fonty **Bricolage Grotesque** (display) a **Hanken Grotesk** (text), hlavička, patička, homepage sekce, poptávkový modal.
- `assets/css/content.css` — obsahové stránky (články, reference, služby, GDPR), scope `.page-content`.
- `assets/fonts/*.woff2` — lokální variabilní fonty (latin + latin-ext), žádné externí Google Fonts.
- `assets/js/site.js` — mobilní navigace, sticky CTA, zvýraznění aktuální stránky.
- `assets/js/funnel.js` — poptávkový průvodce (3 kroky) + odesílání na `/api/contact`.

## Struktura

- `index.html` — jednostránkový web (hero, služby, pro koho, produktová prezentace, přístup, ceník „od“, poptávka, ukázky, péče, postup, FAQ, kontakt)
- `rezervace-a-portaly.html`, `obsah-a-site.html`, `geo.html`, `tvorba-webu-liberec.html`, `o-mne.html` — obsahové stránky
- `reference-*.html` — reference; `clanky/` — 16 článků + rozcestník
- `gdpr.html`, `404.html`
- `llms.txt`, `sitemap.xml`, `robots.txt` — strojově čitelné a SEO soubory

## Poptávkový formulář

Formulář je součástí stránky jako modální průvodce (3 kroky + souhrn). Odesílá JSON na `/api/contact`
(Cloudflare Pages Function, `functions/api/contact.js`), která odešle e-mail přes iCloud SMTP
(`smtp.mail.me.com:587`, STARTTLS) na `jakub@jakubdigital.cz`.

- Povinné je jméno, e-mail a souhlas se zpracováním údajů.
- Ochrana proti spamu: honeypot pole `website` + rate limit 60 s na IP.
- V env Cloudflare Pages musí být `SMTP_USER`, `SMTP_PASS`; volitelně `CONTACT_TO`, `CONTACT_FROM`.
- Po odeslání se zobrazí souhrn zadání s možností kopírování a stažení.

## Analytika

Google Analytics 4 (`G-L9LH3NKXZY`) přes Consent Mode v2 — cookies až po kliknutí na „Přijmout“.
Bez souhlasu posílá GA jen cookieless signál. Volba se pamatuje v `localStorage` (`jd_cookie_consent`).
CSP v `_headers` musí povolovat `googletagmanager.com` a `google-analytics.com`.

## Lokální spuštění

```bash
cd repo
python3 -m http.server 8899
# → http://127.0.0.1:8899/index.html
```

Pozn.: lokální server neumí extensionless URL (`/o-mne`), produkce ano.

## Ceny (na webu jako „od“)

- Web a digitální prezentace — od 18 900 Kč (3–5 stránek 26 900, 5–7 stránek 36 900)
- Produktová fotografie — od 3 900 Kč
- Obsah a komunikace — od 6 900 Kč/měs
- GEO audit — od 6 900 Kč, monitoring 2 900 Kč/měs
- Rezervace a portály — od 4 900 Kč, portál od 19 900 Kč (pilot 14 900 Kč)
- Péče o web — od 1 900 Kč/měs
- Ceny jsou konečné (neplátce DPH). Katalogy, AI automatizace a školení podle rozsahu.

## Otevřené body

- IČO a fakturační adresa zatím nejsou doplněné (v patičce a GDPR je placeholder „doplníme“).
- Obsahová stránka ceníku jako samostatná URL neexistuje — ceník je sekce homepage `/#cenik`.

© 2026 JakubDigital · Liberec
