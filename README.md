# Website

persephoneschair.com – static site on GitHub Pages. No build step.

## Layout

- `index.html` – homepage
- `OnDemand/`, `PennyBank/`, `PlayAGame/`, `support/`, `contact/`, `privacy/` – pages
- Top bar on every page: On Demand, Penny Bank, Play, Support (site rethink stage 6,
  11 December 2026). The account is the slot at the far right (below); the nav's own
  Account link (`.nav-account`) shows only in the phone menu, where the slot is hidden
  while signed out. Footer: Twitch, Discord, Q-Forge, Contact, Privacy.
- Accounts: signing in, sign-up and the account page are the login app at
  https://login.persephoneschair.com (built in `persephones-chair-uac-manager/login/`). The website
  has no sign-in and no Firebase of its own. The header's
  account slot (`.account-slot`, at the far right after Watch live) asks the
  accounts service's `peek` once per page load (`site.js`, contract in
  `persephones-chair-uac-manager/docs/ACCOUNTS-SERVICE.md`). Signed in: picture (or first letter)
  and username, linking to https://login.persephoneschair.com/account (picture only between 960 and
  1100px wide, and on phones beside the menu button). Signed out, failed or over 3 seconds: "Sign
  in", linking to the login app with `?return=` this page (not shown on phones). The slot has a
  fixed width so nothing moves when the answer arrives.
  The nav's Admin link (`.nav-admin`, to https://admin.persephoneschair.com) is hidden unless
  `peek` answers `admin: true`.
  Locally the real call fails (localhost is not an allowed origin), so it shows "Sign in"; to try
  other states, replace `window.fetch` in the console and run `GN.refreshAccount()`.
  `account/` is only a redirect page there (meta refresh plus a link; `/account/#signin` goes
  to sign-in), and `404.html` sends `/accounts` to the account page, `/signup` and `/sign-up`
  to `/create`, and `/signin` and `/sign-in` to sign-in.
- `privacy/` – the privacy page for Persephone's Chair accounts (linked in every footer, and
  from the login app and Google's sign-in consent screen). Keep it in step with what the
  accounts store, and change its "Last updated" date with it.
- `support/` – how to get format access, and other ways to help (design: the site rethink's
  Support board, `kore/docs/mockups/site-rethink/Support.dc.html`). The "Powered by Persephone's
  Chair" tag on hosts' Broadcast screens shows this address, so the page opens with a line for
  people who saw it. Then the way to format access, "How hosting starts", Questions and Other ways
  to help. The word is "format", not "game", for what is hosted. Bigger deals are only ever "Contact us".
  **The Patreon switch**: `PATREON_OPEN` at the top of `site.js`, **off** until the Kore Engine
  Patreon page (https://www.patreon.com/c/KoreEngine) is published. `site.js` marks `<html>` with
  `patreon-open` when it is on, and `site.css` shows `[data-patreon]` parts (the three tiers, One
  Format £8, Two Formats £14 highlighted, Three Formats £18; Join on Patreon; "More than three
  formats?"; the Patreon step and questions) only then, and `[data-patreon-off]` parts (Contact us
  as the way to format access) only while it is off. The HTML reads right with scripts off (as
  switched off). Support loads `site.js` without `defer` so the class is set before the first
  paint and nothing moves. The old `#pay` and `#free` anchors land on the access block.
- `contact/` – hosting enquiries (more than three formats, venues, companies, events, your own
  branding with no "Powered by" tag) and general contact. The Patreon page's tiers and about text,
  and the account page, link here (https://persephoneschair.com/contact/). Ways in: the Discord
  (message royal_flush) and email (ben@persephoneschair.com, Ben's choice, 11 December 2026). No
  form.
- `PlayAGame/` – the Play page (design: the site rethink's Play board,
  `kore/docs/mockups/site-rethink/Play.dc.html`): a Kore Player card (Join a game,
  play.persephoneschair.com, no account needed) and a Kore Host card (open to any account, loads
  the formats the account has access to; Open Kore Host, and Getting format access to Support),
  then the formats grid: one tile per format with its art and name, alphabetical (a leading "The"
  is ignored), read on load from the live formats lookup
  (`https://admin.persephoneschair.com/api/formats`, the Live Kore formats as `[{key, name}]`,
  through `getKoreFormats` in `data.js`). The art is the login app's
  (`https://login.persephoneschair.com/img/<key>.png`; a missing image leaves a plain tile).
  While the lookup loads, blank tiles (one per fallback format) hold the grid's space, with no
  loading text, so nothing below it moves. If the lookup fails or takes more than about 4
  seconds, the grid draws `KORE_FORMATS` in `data.js` instead. Face/Off, still on its own app,
  comes from that list either way (the lookup leaves it out): it has an "Own app" note and opens
  faceoff.persephoneschair.com. No Only Connect, Wonderwall, free trial or Universal Controller.
  A format appears once it is Live in the Admin Console; keep `KORE_FORMATS` in step as the
  fallback.
- `UniCon/` – the Universal Controller is retired (players use Kore Player): a redirect page to
  `/PlayAGame/`. Its old downloads (`/Files/UniConPC.zip`, `/Files/UniConMac.zip`) are gone and
  `404.html` sends them to Play too.
- `Downloads/` – redirects to `/PlayAGame/` (kept so old links work)
- `play/`, `watch/`, `qforge/` – short links as real redirect pages, so a pasted link previews
  properly rather than as the 404 page. Only names that can't clash by case with a real folder
  (Windows checkouts are case-insensitive); everything else stays in `404.html`.
- `404.html` – also handles case-insensitive and vanity redirects (`/ondemand`, `/Contact`, `/unicon`
  and the old controller downloads to Play, …)
- `assets/css/site.css` – shared styles and colour tokens, including the section labels, button
  rows, the gold button (`.btn-gold`) and the Patreon switch's show and hide rules
- `assets/js/site.js` – shared helpers (the Patreon switch, mobile menu, escaping, ranking, the
  account slot)
- `assets/js/data.js` – **every external data read goes through here**, including the live
  formats lookup (`getKoreFormats`), and its fallback list of hostable formats (`KORE_FORMATS`,
  the only place the site itself names them, plus Face/Off's own app)
- `assets/fonts/GameOver.woff2` – repaired copy of Game Over (see below)

## Data

- **Episodes** come from the published Google Sheet, one tab per season named `S1`, `S2`, …
  New season tabs are picked up automatically from the sheet's tab list. The hardcoded list
  in `data.js` is only a fallback.
- **Penny Bank** (and the homepage's top five) has two sources, chosen by one word,
  `PENNY_SOURCE` at the top of `data.js`:
  - `github` (before go-live, 23 December 2026): `NewPennys.txt` and the format files from `persephoneschair/PennyStorage`.
    To show a new format, add it to `PENNY_FORMATS` in `data.js` (files ending
    `Leaderboard.txt` are treated as score tables).
  - `kore` (now): the Penny ledger's summary documents (`pennySummary/...`) in
    Firestore, project `persephone-s-chair-games`, over its public REST API. No library and
    no key. Each document is read when a view needs it and kept for five minutes. The ledger
    lists its own formats; `KORE_NOT_SHOWN` holds the two this site has never shown.

  **Go-live** is changing `'github'` to `'kore'` and pushing; going back is the reverse.
  **To look first**, open `/PennyBank/?pennys=kore`: only that browser tab changes, a gold
  label says so, and `?pennys=off` (or the label's Stop) ends it. After go-live,
  `?pennys=github` shows the old files the same way.
  **Receipts** on a player's page (Kore only) are read from `pennyReceipts/{holder}/items`, 20
  at a time. `PENNY_RECEIPTS = false` takes them off and changes nothing else.

## Game Over font

The original `Fonts/Game Over.ttf` has a malformed character map that Chrome, Edge and
Firefox reject, so it only rendered where the font was installed locally. `assets/fonts/GameOver.woff2`
is the same font with the character map rebuilt. Its glyphs are tiny relative to the font
size, so the `@font-face` uses `size-adjust: 330%`. Size headings with the `.display` class
and the `--d` variable so browsers without `size-adjust` are scaled correctly too.

## Local preview

`python -m http.server 8834` from the repo root, then open http://localhost:8834.
