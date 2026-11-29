# Hra „30 sekund“ — model, otázky a algoritmus (v4)

Podklad pro další úpravy. Vychází ze zadání majitele a ze tří expertních pohledů
(psycholog, marketér, copywriter). Implementace: `assets/js/game.js` + `assets/js/game-fx.js`.

## Cíl

Nástroj nemá diagnostikovat. Má za 30–60 sekund říct: **kam to patří, jak moc to hoří,
jestli je to reálné, jak velké to je a kdo to odpálí** — a hlavně kde model tápе.
Výsledek má vždy tři vrstvy: *co víme · co doporučujeme · co nevíme*.

## Dva režimy

| Režim | Rozsah | Čas | Kdy |
|---|---|---|---|
| Rychlá výzva | 4 otázky (P1 → větev → N1 → R1) | 30 s celkem, jedna časomíra | výchozí, homepage, mobil, reklama |
| Důkladná analýza | 6–7 otázek (T1, P1, větev 1–2, N1, R1, 7. slot) | bez časomíry | z výsledku rychlé verze (odpovědi zůstávají) |

Vypršení časomíry nikdy nezahazuje odpovědi — nabídne pokračování bez časomíry nebo výsledek.

## Konstrukty

1. **Doména** (WEB, FOTO, CONTENT, AI, ADMIN, CARE, CONSULT)
2. **Naléhavost** (0–3) — existuje externí datum nebo ztráta
3. **Připravenost** (0–3) — existuje artefakt (texty, fotky, přístupy, poptávka jinde)
4. **Rozsah** (1–3, 0 = neznámý) — počty a jednotky
5. **Schopnost sám** (0–3) — co už zkusili, kdo to bude dělat
6. **Rozhodovatel** (0–2) — kdo může říct ano
7. **Cenový režim** (0–3) — čím se cena poměřuje (bez částky v korunách)

## Banka položek (14)

`T1` spouštěč · `P1` doména (koš) · `W1/W2` stav a rozsah webu · `F1/F2` co dodat a objem
· `A1/A2` ruční proces a lidé · `K1` typ nejistoty · `N1` termín · `R1` rozhodovatel
· `V1` tie-break · `K2` forma spolupráce · `C1` cenový režim.

Větev podle `P1`: web → W1 (+W2), foto/obsah → F1 (+F2), ruční práce → A1 (+A2),
nejistota → K1. Sedmý slot: `V1` (nejasná doména) → `K2` (neznámá schopnost) → `C1`.

## Důvěra 0–90

`100 − srážky`, strop 90 (šest odpovědí nenahradí rozhovor). Srážky:
nekonzistence (až −40), sociálně žádoucí kombinace (−10/−20), unáhlené klikání (−15/−5),
„nevím“ (−10/−25), chybějící konstrukty (−5/−10), nejasná doména (−15/−25), nízký tlak (−10),
rychlý režim (−8), neúplný průchod (−10).

| Důvěra | Co se ukáže |
|---|---|
| 78–90 | plné doporučení + rozsah + první krok + praktický tip |
| 55–77 | doporučení s výhradou + alternativní oblast + „co nevíme“ |
| 35–54 | žádná oblast, jen „co víme“ a pozvání k rozhovoru |
| 0–34 | jen rozhovor, žádné doporučení |

## Výsledek

Štítek oblasti · titulek · co to znamená · **co víme** (z odpovědí) · **první krok**
(co uděláme my) · **můžete udělat hned** (praktický tip) · orientační rozsah ·
jistota · **co nevíme** · CTA „Probrat to se mnou (20 min)“, „Zpřesnit výsledek“, „Zkusit znovu“.

Cena se ve výsledku neuvádí — podle rozhodnutí majitele až v nabídce.

## Měření (GA4)

`diagnostic_open/start/answer/timeout/complete/result/abandon`, `lead_form_open`,
`lead_submit_success/error`, `result_cta_click`, `service_view`.
U odpovědi posíláme `question_id`, `answer_id`, `latency_ms`; u výsledku `confidence`, `route`,
`scope`. Cílové hodnoty: dokončení rychlé výzvy 70–80 %, medián času 25–40 s,
výsledek → formulář 25–35 %.

## Co dál

- A/B test znění otázek a titulku háčku (nejvýš dvě věci najednou).
- Ukládání relací do D1 pro statistiku „co lidé nejčastěji potřebují“ (vyžaduje CF token).
- Ručně psané výsledkové texty pro kombinace (cca 30 variant) místo jednoho textu na oblast.
