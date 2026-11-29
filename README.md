# JakubDigital — web

Osobní web Jakuba Málka (jakubdigital.cz) — externí digitální partner pro živnostníky, malé firmy, e-shopy a organizace.

**Technologie:** statický HTML + CSS + vanilla JS (žádný build, žádné frameworky)
**Nasazení:** `git push origin main` → Cloudflare Pages (projekt `jakubdigital`) → automatický deploy

## Vizuální systém (v8, 2026-11)

- `assets/css/site.css` — design systém: tokeny (papír `#f4f2eb`, inkoust `#1b2723`, oranž `#ec6444`, lime `#d9ed91`, tmavá `#1d2925`), fonty **Bricolage Grotesque** (display) a **Hanken Grotesk** (text), hlavička, patička, homepage sekce, poptávkový modal.
- `assets/css/content.css` — obsahové stránky (články, reference, služby, GDPR), scope `.page-content`.
- `assets/fonts/*.woff2` — lokální variabilní fonty (latin + latin-ext), žádné externí Google Fonts.
- `assets/js/site.js` — mobilní navigace, sticky CTA, zvýraznění aktuální stránky.
- `assets/js/game.js` — diagnostická hra „30 sekund“ v4: dva režimy (rychlá výzva 30 s / důkladná analýza), 14 položek s větvením, konstrukty, srážky důvěry, routing výsledku.
- `assets/js/game-fx.js` — herní efekty (canvas částice, volitelný WebAudio zvuk, reduced motion).
- `assets/js/track.js` — GA4 události (hra, funnel, zobrazení služeb).

## Struktura

- `index.html` — jednostránkový web (hero, služby, pro koho, produktová prezentace, přístup, služby, ceník „od“, diagnostická hra „30 sekund“, ukázky, péče, postup, FAQ, kontakt)
- `rezervace-a-portaly.html`, `obsah-a-site.html`, `geo.html`, `tvorba-webu-liberec.html`, `o-mne.html` — obsahové stránky
- `reference-*.html` — reference; `clanky/` — 16 článků + rozcestník
- `gdpr.html`, `404.html`
- `llms.txt`, `sitemap.xml`, `robots.txt` — strojově čitelné a SEO soubory

## Poptávkový formulář a diagnostická hra

Vstupem je diagnostická hra „30 sekund“ (4 otázky: problém, překážka, stav a adaptivní rozsah; časomíra 30 s na otázku, možnost hrát bez časomíry). Výsledek se zobrazí bez e-mailu; volitelná poptávka je předvyplněná odpověďmi a odesílá JSON na `/api/contact`
(Cloudflare Pages Function, `functions/api/contact.js`), která odešle e-mail přes iCloud SMTP
(`smtp.mail.me.com:587`, STARTTLS) na `jakub@jakubdigital.cz`.

- Povinné je jméno, e-mail a souhlas se zpracováním údajů.
- Data z hry (odpovědi, skóre, doporučená služba, ID relace) jdou v e-mailu s poptávkou; nikde se neukládají do databáze.
- Ochrana proti spamu: honeypot pole `website` + rate limit 60 s na IP.
- V env Cloudflare Pages musí být `SMTP_USER`, `SMTP_PASS`; volitelně `CONTACT_TO`, `CONTACT_FROM`.
- Po odeslání se zobrazí jednoduché potvrzení s kontaktem; výsledek hry se do e-mailu přiloží automaticky.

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

- Web a digitální prezentace — od 18 900 Kč (jednostránkový web); 3–5 stránek od 26 900 Kč; 5–7 stránek od 36 900 Kč
- Produktová fotografie — od 3 900 Kč (podle počtu produktů a záběrů)
- Obsah, katalogy a e-commerce podpora — od 6 900 Kč/měs (měsíční kapacita, rozsah dle domluvy)
- Péče o web — od 1 900 Kč/měs
- Digitální asistence, AI/automatizace, konzultace a školení — cena podle rozsahu, potvrzená písemně
- Rezervace, portály a rozsáhlé aplikace — individuální projekt po posouzení zadání, bez veřejné ceny
- Ceny jsou konečné (neplátce DPH).


## Otevřené body

- IČO a fakturační adresa zatím nejsou doplněné (v patičce a GDPR je placeholder „doplníme“).
- Obsahová stránka ceníku jako samostatná URL neexistuje — ceník je sekce homepage `/#cenik`.

© 2026 JakubDigital · Liberec

## Administrace a data

- `/admin` — zabezpečená administrace poptávek a diagnostických relací (heslo + podepsaná cookie).
- Cloudflare D1 `jakubdigital-diag`, binding `DB`; tabulky `leads`, `diagnostic_sessions`, `admin_settings`, `login_attempts`.
- API: `/api/diag` (anonymní relace), `/api/admin/login|stats|leads|delete|export|logout`.
- Citlivé údaje (token, heslo) jsou mimo git v kořeni pracovního adresáře, nikdy v repozitáři.


## Stránky služeb a GEO vrstva

- Stránky služeb: `/weby-a-digitalni-prezentace`, `/produktova-fotografie`, `/obsah-a-site`, `/ai-automatizace`, `/pece-o-web`.
- GEO/SEO: `llms.txt` (přehled pro AI), `llms-full.txt` (osnovy stránek a článků), `robots.txt` s explicitním povolením AI crawlerů, `sitemap.xml` s lastmod.
- Strukturovaná data: Organization, Person, WebSite, Service, OfferCatalog, FAQPage, BlogPosting, BreadcrumbList, ItemList.
- Každý článek má „Rychlou odpověď“, FAQ (u pilířů), odkazy na služby a obousměrné související články.
- Značka: `/img/logo-jd.svg`, `/favicon.svg`, PNG ikony, `favicon.ico`, `apple-touch-icon.png`.
