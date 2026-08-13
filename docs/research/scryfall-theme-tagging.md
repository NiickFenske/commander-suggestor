# Scryfall theme/archetype tagging: tribal type vs. strategic archetypes

Research date: 2026-08-13

Scope: determine whether a "Theme" filter in the app can be built from
Scryfall alone, and if so, what kind of "theme" it can actually express —
(1) literal creature tribal type (Elf, Human, Wizard, ...), (2) curated
strategic/deckbuilding archetype labels of the kind EDHREC curates (Group
Hug, Aristocrats, Voltron, Reanimator, Stax, ...), and (3) if Scryfall can't
do (2), whether any legitimate public/free API can. All findings below are
from primary sources: the official Scryfall docs
(`https://scryfall.com/docs/api/cards`, `https://scryfall.com/docs/syntax`,
`https://scryfall.com/docs/api/tags`, `https://scryfall.com/docs/tagger-tags`)
and live `GET` requests to `https://api.scryfall.com` (no auth required),
plus live requests to EDHREC's internal `json.edhrec.com` JSON backend for
question 3 (same backend already identified as non-authoritative in
`docs/research/scryfall-api-data-gaps.md`).

---

## 1. Tribal/creature type — `type_line` field + `type:`/`t:` search operator

**Conclusion: Yes, fully supported, and exactly as straightforward as
expected.**

### Doc source

`https://scryfall.com/docs/api/cards` — Card Object field table, verbatim:

> `type_line` | String | | The type line of this card.

`https://scryfall.com/docs/syntax` — "Card Types" reference block, verbatim:

> Find cards of a certain card type with the `t:` or `type:` keywords. You
> can search for any supertype, card type, or subtype.
>
> Using only partial words is allowed.

Documented examples from the same block:

> `t:merfolk t:legend` — Legendary merfolk cards
> `t:goblin -t:creature` — Goblin cards that aren't creatures

### Live API evidence

- Llanowar Elves (`GET https://api.scryfall.com/cards/named?exact=Llanowar+Elves`):
  ```json
  "type_line": "Creature — Elf Druid"
  ```
  Confirms creature subtypes (tribal types) live in `type_line` after the
  em dash, space-separated, alongside the card type itself.

- Search `GET https://api.scryfall.com/cards/search?q=type%3Aelf` →
  `"total_cards": 706`, results include cards like "Llanowar Elves" and
  "Abomination of Llanowar" — confirms `type:` matches the subtype
  substring anywhere cards are tagged "Elf," across all card types (not
  restricted to creatures only, per the docs' "any supertype, card type, or
  subtype" wording).

### Mechanism

Tribal filtering is a plain substring/keyword match against the `type_line`
string via the `type:`/`t:` search operator — there is no separate
"creature type" field or enum; `type_line` is the single source of truth,
and Scryfall's search parses it. This is a native, first-class, fully
documented mechanism requiring no extra data source.

---

## 2. Strategic archetype/theme tagging (Group Hug, Aristocrats, Voltron, Reanimator, Stax, ...)

**Conclusion: No — not as EDHREC-style curated deck archetypes. Scryfall
does have a card- and illustration-level community tagging system (the
Tagger project, queryable via `otag:`/`function:` and `atag:`/`art:`), but
it tags what an individual card *does* or *depicts*, not what strategic
archetype a *deck* belongs to. A handful of tag names happen to overlap
with archetype vocabulary, but coverage is sparse, inconsistent, and not a
designed archetype taxonomy. This distinction matters and is confirmed
directly against Scryfall's own docs and live tag data below.**

### What the tag system is, per official docs

`https://scryfall.com/docs/api/tags` (Tags API reference), verbatim:

> Scryfall provides two types of tags, both sourced from the
> community-maintained Tagger project:
> - Art tags (`type: "illustration"`) — describe what is depicted in a
>   card's artwork, such as creatures, settings, or visual motifs.
> - Oracle tags (`type: "oracle"`) — describe the functional role of a
>   card, such as removal, ramp, or draw.
>
> ⚠️ Please note: Tags are sourced from the Tagger project, a
> community-maintained database. Tag data is subject to change as the
> community adds, edits, and removes tags. Scryfall performs content
> moderation on Tagger data. However, we cannot guarantee that tag data is
> 100% free from intentional errors or abuse. Do not treat tag slugs or
> labels as permanent identifiers in your application. Use the `id` field
> (a stable UUID) to track specific tags across data updates. Downstream
> applications are strongly recommended to implement a way to temporarily
> disable display of individual tags.

`https://scryfall.com/docs/syntax` — "Tagger Tags" reference block,
verbatim:

> You can use `art:`, `atag:`, or `arttag:` to find things in a card's
> illustration, like squirrels.
>
> You can use `function:`, `otag:`, or `oracletag:` to find "Oracle" tags
> which describe the function of the card, such as cards that cause
> removal.
>
> Data for these two features comes from the Tagger project.

`https://scryfall.com/docs/tagger-tags` (tag list landing page), verbatim:

> Please note: Tagger is a community-maintained project. Tag data is
> subject to change as community members add, edit, and remove tags.
> Content is moderated, but individual tags may be updated or reorganized
> at any time.
>
> When tagging card artwork, we try to tag what we see, and not what we
> interpret or what is implied. For example, kindness is not a tag, but
> things like healing or sunlight are.

That last line is important: it's an explicit editorial policy that art
tags stay literal/descriptive and avoid interpreted/thematic labels — which
by design rules out subjective archetype-style labeling for art tags, and
oracle tags are scoped to individual card *function* ("removal," "ramp,"
"draw"), not deck-level strategy.

Note also: **tags are not part of the Card object schema.** The full Sol
Ring card JSON (`GET
https://api.scryfall.com/cards/named?fuzzy=sol+ring`) has 60+ top-level
keys and none of them is tag-related (no `oracle_tags`, `art_tags`, or
similar array on the card object itself). Tags only exist as a separate
Tag object / bulk-data type and as search-query operators (`otag:`,
`atag:`) — they are not returned inline on card lookups.

### Live evidence: what the tag vocabulary actually covers

Confirmed **present** as real, populated oracle tags (functional,
card-level):

| Query | HTTP | `total_cards` |
|---|---|---|
| `otag:removal` | 200 | 6,428 |
| `otag:reanimate` | 200 | 1,040 |
| `otag:theft` | 200 | 720 |
| `otag:group-hug` | 200 | 411 |
| `otag:group-slug` | 200 | 838 |

Confirmed **absent** — these return HTTP 404 with "Your query didn't match
any cards" for the exact EDHREC/community archetype-name spellings:

| Query | HTTP | Result |
|---|---|---|
| `otag:aristocrats` | 404 | no match |
| `otag:voltron` | 404 | no match |
| `otag:reanimator` | 404 | no match (only the verb `reanimate` exists, see above) |
| `otag:stax` | 404 | no match |
| `otag:combo` | 404 | no match |
| `otag:spellslinger` | 404 | no match |
| `otag:wincon` / `otag:political` / `otag:kingmaker` | 404 | no match |

A specific trap worth flagging: `aristocrat` **does** exist as a tag — but
only as an **art tag** (`href="/search?q=art%3Aaristocrat&unique=art"` on
the official tag list page), meaning it tags artwork depicting an
aristocrat-type character/scene, not the sacrifice-synergy "Aristocrats"
deck archetype. Confirmed via the raw tag-list HTML from
`https://scryfall.com/docs/tagger-tags` (1,900+ tags enumerated
alphabetically with direct links), where `reanimate`, `group-hug`, and
`theft` link to `oracletag:...` (function tags) while `aristocrat` links to
`art:...` (illustration tag) — same word, different tag type, different
meaning.

### Assessment

The Tagger system does contain a handful of tags whose names coincide with
archetype vocabulary at the level of "what does this single card do"
(`group-hug`, `group-slug`, `reanimate`, `theft`, `removal`, `ramp`,
`draw`), because individual cards can mechanically embody those effects.
But there is no tag for "this card belongs to a Stax deck" or "this card is
a Voltron piece" as a curated deck-archetype classification, most of the
EDHREC-style archetype names tested don't exist as tags at all, and the
official docs explicitly warn that whatever tags do exist are
community-sourced, unstable (slugs "subject to change," not to be treated
as "permanent identifiers"), and not guaranteed free of error. This is not
a foundation to build a "Theme = strategic archetype" filter on.

---

## 3. Is there a legitimate alternative for strategic archetype data?

**Conclusion: EDHREC itself has exactly this data — a real curated
archetype/theme taxonomy, richer than what was found for salt score in the
prior research doc — but only through the same undocumented internal JSON
backend already flagged as non-viable in
`docs/research/scryfall-api-data-gaps.md`. No officially published, ToS-backed
public API for this data was found from EDHREC or any other source.**

### Evidence EDHREC has a real archetype taxonomy

- Per-commander page data, e.g.
  `GET https://json.edhrec.com/pages/commanders/meren-of-clan-nel-toth.json`
  → HTTP 200, JSON body includes a `tag_counts` object listing exactly the
  kind of archetype labels in question, with sample counts:
  ```json
  "tag_counts": {
    "Warriors": 980, "Aggro": 493, "Tokens": 483, "Combo": 435,
    "cEDH": 404, "Sacrifice": 17, "Aristocrats": 16, "Stax": 16,
    "Group Slug": 12, "Enchantress": 12, "Voltron": 11, "Spellslinger": 10,
    "Group Hug": 8, "Reanimator": 6, "Hatebears": 6, "Pillow Fort": 5,
    ...
  }
  ```
- A dedicated theme/archetype page exists per archetype, e.g.
  `GET https://json.edhrec.com/pages/tags/aristocrats.json` → HTTP 200,
  `"header": "Aristocrats"`, with a full structured payload: `piechart`
  (average card-type distribution for the archetype), `taglinks` (related
  sub-themes like `reanimator`, `graveyard`, `sacrifice`, `combo`, `mill`,
  `dredge`, each with its own slug and card count), `mana_curve`,
  `rank_over_time`, `combocounts`, and `articles`. This is a genuine curated
  archetype knowledge base, not a byproduct field.

### Why this is not a recommended integration path (same standard as prior research)

This is the identical `json.edhrec.com` host already investigated in
`docs/research/scryfall-api-data-gaps.md` for salt score: an S3/CloudFront-backed
JSON endpoint that EDHREC's own frontend fetches at render time, with no
listed API documentation, no terms of service, no versioning guarantee, no
rate-limit policy, and no auth scheme. The same conclusion applies here,
now reinforced by additional evidence of scope (an entire tag/theme
sub-site, not just one metric): this is a real, technically-reachable JSON
data source, but it is an undocumented, unversioned internal implementation
detail, not a supported public API, and should not be treated as a
legitimate integration target for a shipped feature — only noted as
existing, per the same standard applied to `salt.json`.

No other candidate was found. Scryfall's own docs and search syntax were
the only other primary source checked and, per section 2, do not model
strategic archetypes at all.

---

## Summary / practical implications

A "Theme" filter built from Scryfall alone, with a stable and officially
documented data source, can only mean **tribal/creature-type filtering**
(Elf, Human, Wizard, ...) — a native, fully documented, zero-extra-data
feature via the `type_line` field and the `type:`/`t:` search operator
(e.g. `type:elf`), confirmed both in the docs and against live card data.
Scryfall's Tagger-powered `otag:`/`atag:` search operators are real and
live, but they encode community-sourced, individually-unstable tags
describing single-card function ("removal," "ramp," "reanimate") or
artwork content, not curated deck-level strategic archetypes — most
EDHREC-style archetype names (Aristocrats, Voltron, Stax, Reanimator,
Spellslinger, Combo) don't exist as Scryfall oracle tags at all, and the
handful that coincidentally do (Group Hug, Group Slug) are thin,
inconsistent, and explicitly disclaimed by Scryfall as non-permanent. The
actual curated archetype taxonomy the product wants (Aristocrats, Stax,
Voltron, Reanimator, Group Hug, etc., as deck-level classifications with
counts and related sub-themes) does exist and is well-structured, but only
on EDHREC's undocumented internal `json.edhrec.com` backend — the same
category of unofficial, unversioned dependency already ruled out for salt
score. Net effect: a "Theme" filter can ship today as a tribal-type filter
on Scryfall alone with no risk; a true strategic-archetype filter cannot be
built on any officially documented, stable, free API found in this
research, and would require either accepting the EDHREC internal-endpoint
risk (not recommended, per the standard set in the prior research doc) or
hand-curating/bundling a small static archetype dataset refreshed
periodically by hand.
