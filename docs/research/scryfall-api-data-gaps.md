# Scryfall API data gaps for Commander popularity, brackets, and salt

Research date: 2026-08-13

Scope: determine whether the Scryfall REST API alone can support (1) ranking
cards by EDHREC popularity, (2) filtering/flagging cards on WotC's official
"Game Changers" list for Commander Bracket classification, and (3) surfacing
EDHREC's community "salt score." All findings below are from primary sources:
the official Scryfall docs (`https://scryfall.com/docs/api/cards`) and live
`GET` requests to `https://api.scryfall.com` (no auth required), plus the
official WotC announcement article and live requests to EDHREC's own JSON
backend for question 3.

---

## 1. EDHREC popularity ranking — `edhrec_rank`

**Conclusion: Yes, the field exists, confirmed via the official docs schema
and live card responses. It is present only on some cards, not all.**

### Doc source

`https://scryfall.com/docs/api/cards` — Card Object field table, verbatim:

> `edhrec_rank` | Integer | *Nullable* | This card's overall rank/popularity
> on EDHREC. Not all cards are ranked.

So the documented type is `Integer`, explicitly marked **Nullable**, and the
description explicitly states not every card gets a rank. Lower numbers mean
more popular (rank 1 = most played on EDHREC).

### Live API evidence

- Sol Ring (`GET https://api.scryfall.com/cards/named?fuzzy=sol+ring`):
  ```json
  "edhrec_rank": 1
  ```
  Sol Ring — arguably the single most-played nonland Commander card — sits at
  rank 1, confirming low numbers = high popularity.

- Rhystic Study (`GET .../cards/named?exact=Rhystic Study`):
  ```json
  "edhrec_rank": 44
  ```

- Demonic Tutor (`GET .../cards/named?exact=Demonic Tutor`):
  ```json
  "edhrec_rank": 62
  ```

- Ambush Party, an obscure/rarely-played Commander-legal common
  (`GET .../cards/named?exact=Ambush Party`):
  ```json
  "edhrec_rank": 30918
  ```
  Still present, but a very high (unpopular) number — confirms the field is a
  dense ranking across the card pool, not a curated top-N list.

- B.O.B. (Bevy of Beebles), a silver-bordered "Un-set" joke card that is
  **not** Commander legal (`legalities.commander == "not_legal"`)
  (`GET .../cards/named?exact=B.O.B. (Bevy of Beebles)`):
  ```json
  // "edhrec_rank" key is absent from the response entirely
  ```
  This confirms the "not all cards are ranked" claim in the docs: cards
  EDHREC doesn't track (e.g. cards outside constructed/Commander play) simply
  omit the key rather than returning `null` in the sample observed, so
  consuming code must treat both `undefined` and `null` as "unranked."

### Practical note

`edhrec_rank` is populated as a side effect of Scryfall syncing metadata from
EDHREC, and it is available on the plain `GET /cards/named`, `GET
/cards/:id`, and card-search endpoints with no extra parameters or auth —
i.e., it is free to use in a "top N most popular Commander-legal cards"
feature. Filtering to Commander-legal cards with a non-null `edhrec_rank` and
sorting ascending gives exactly a popularity-ranked list.

---

## 2. Game Changers flag — `game_changer`

**Conclusion: Yes, the field exists, confirmed via the official docs schema
and live card responses.** (This is a definitive "field exists" answer —
Scryfall added this as a first-class boolean field, so no static/bundled list
is needed for this specific check.)

### Doc source

`https://scryfall.com/docs/api/cards` — Card Object field table, verbatim:

> `game_changer` | Boolean | *Nullable* | True if this card is on the
> [Commander Game Changer list](https://mtg.wiki/page/Commander_(format)/Game_Changers).

Scryfall's own docs cite `https://mtg.wiki/page/Commander_(format)/Game_Changers`
as the canonical source list they sync this flag against.

### Live API evidence

- Sol Ring:
  ```json
  "game_changer": false
  ```
  (Confirms the flag is specifically about the WotC Game Changers list, not a
  generic "is this card strong/staple" heuristic — Sol Ring is a top-1
  EDHREC-popularity staple but is *not* on the Game Changers list.)

- Rhystic Study:
  ```json
  "game_changer": true
  ```

- Demonic Tutor:
  ```json
  "game_changer": true
  ```

### Origin of the underlying list (for context)

The official WotC/Magic.com article introducing the Commander Bracket system
and defining "Game Changers":

- **Title:** "Introducing Commander Brackets Beta"
- **URL:** `https://magic.wizards.com/en/news/announcements/introducing-commander-brackets-beta`
- **Published:** February 11, 2025

It defines Game Changers as cards that "dramatically warp Commander games,"
and ties bracket eligibility to them (Brackets 1–2: zero Game Changers
allowed; Bracket 3: up to three allowed; Brackets 4–5: unrestricted beyond
the ban list). Scryfall's `game_changer` boolean is kept in sync with this
list, so a static bundled dataset is **not** necessary — the live API field
can be queried/filtered directly (e.g. via Scryfall search syntax
`is:gamechanger`, or by checking `game_changer` on returned card objects).

---

## 3. EDHREC salt score

**Conclusion: No, Scryfall does not expose a salt score — confirmed absent
from the full official field-list docs and absent from live card JSON. Yes,
EDHREC itself computes and serves salt scores as structured JSON, but only
through an undocumented, unofficial internal endpoint — not a published
public API — so it should not be relied on as a stable integration point.**

### Scryfall: confirmed absent

- A full-text search of the entire `https://scryfall.com/docs/api/cards`
  field-list page for the substring "salt" (case-insensitive) returned **zero
  matches** — no field name, description, or mention anywhere on the page.
- The full live Sol Ring card JSON (`GET
  https://api.scryfall.com/cards/named?fuzzy=sol+ring`) has 60+ top-level
  keys (`edhrec_rank`, `game_changer`, `prices`, `legalities`, `keywords`,
  etc.) and none of them is salt-related. Grepping the raw response for
  `salt` (case-insensitive) also returned zero matches.

Scryfall's card object schema simply does not model this metric.

### EDHREC: has the data, but no documented public API

- `https://edhrec.com/robots.txt` lists only sitemaps and a handful of
  disallowed crawl paths (`/articles/preview/`, `/articles/search/`,
  `/deckpreview/`, `/puzzlebookvegas/`); it contains no API documentation
  reference.
- `https://edhrec.com/api` returns HTTP 404 — there is no published API
  landing page.
- No terms-of-service page was found at the conventional path
  (`/pages/terms-of-service` → 404), and the site's `/about` page (fetched
  live) contains no mention of a public API, data-licensing terms, or
  scraping policy.
- However, EDHREC's own site is a client-rendered SPA that pulls its data
  from a separate JSON host, `json.edhrec.com` (an S3/CloudFront-backed
  bucket), which **does** return structured JSON — not HTML — and **does**
  include salt scores directly as a field:

  - `GET https://json.edhrec.com/pages/top/salt.json` → HTTP 200,
    `content-type: application/json`, body includes:
    ```json
    {"header":"Top 100 Saltiest Cards", ... "cardviews":[
      {"name":"Stasis", "salt":3.0572033898305087, ...},
      {"name":"Winter Orb", ...}
    ]}
    ```
  - Per-card page: `GET https://json.edhrec.com/pages/cards/sol-ring.json` →
    HTTP 200, containing:
    ```json
    "container.json_dict.card.salt": 1.46268656716418
    ```
    confirming salt is available per-card, not just on the top-100 list.

### Why this is not a recommended integration path

This `json.edhrec.com` host is not mentioned anywhere in EDHREC's own public
pages as an API, has no versioning guarantees, no rate-limit documentation,
no terms of use, and no authentication/API-key scheme — it is simply the
backend data source their own frontend JavaScript fetches at render time.
Building against it means depending on an undocumented, unversioned internal
implementation detail that EDHREC could change, rename, or block at any time
without notice, and doing so without any stated permission from EDHREC. It is
technically not "HTML scraping" (it's a real JSON payload), but it carries
the same reliability and legitimacy risk as scraping and should be treated
that way — **not** as a supported public API. If salt score is wanted,
either treat it as an out-of-scope stretch feature revisited only if EDHREC
ever documents/publishes an official API, or bundle a manually-curated static
snapshot (refreshed occasionally by hand) with a UI disclaimer, rather than
querying `json.edhrec.com` live in production.

---

## Summary / practical implications

Of the three filters, **two are fully implementable from Scryfall alone,
with no scraping and no extra data source**: popularity ranking via
`edhrec_rank` (Integer, nullable, present on most but not all cards — filter
out unranked cards) and Game Changers/bracket-signpost filtering via
`game_changer` (Boolean, nullable, kept in sync by Scryfall against WotC's
published list, also queryable via Scryfall search syntax like
`is:gamechanger`). Neither requires bundling a static dataset. The third,
**salt score, is not available from Scryfall and has no officially published
public API from EDHREC either** — the data exists and is technically
reachable as JSON from EDHREC's internal `json.edhrec.com` backend, but
that's an undocumented implementation detail with no usage terms, not a
supported integration point, and should not be treated as a real API option
for a shipped feature. If salt score is desired, the realistic choices are
(a) skip it, (b) hand-curate/refresh a small static list periodically from
EDHREC's public "Saltiest Cards" page as a manual, low-frequency data entry
task (not live scraping in the app), or (c) revisit if EDHREC ever ships a
documented API.
