# Scope filters to what Scryfall's official API supports

The original filter wishlist included power bracket and salt score, and a broad "Theme" covering strategic archetypes (Group Hug, Voltron, Aristocrats, etc.). Research (`docs/research/scryfall-api-data-gaps.md`, `docs/research/scryfall-theme-tagging.md`) found neither is available from a stable, official source: Scryfall has no salt score field at all, and no strategic-archetype tagging (only card-function tags and literal tribal type via `type_line`); EDHREC has both, but only through an undocumented, unversioned internal endpoint with no ToS or rate-limit guarantees.

We also dropped power bracket as a filter independent of the data gap: WotC's bracket system rates a full 100-card deck, not a single card, so "filter commanders by bracket" doesn't have a coherent meaning for an app that suggests commanders only (not full builds).

Decision: ship with color identity, tribal type (via `type_line`), budget (via Scryfall's `prices.usd`), and popularity ranking (via `edhrec_rank`) — all natively and reliably available from Scryfall. Power bracket, salt score, and strategic-archetype theming are out of scope for now. Revisit if the app grows into full-build suggestions (bracket) or if a legitimate API for the EDHREC data ever appears.
