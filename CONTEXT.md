# Commander Suggestor

An app that recommends Magic: The Gathering Commander (EDH)-legal cards to use as a Commander, based on user-selected filters.

## Language

**Commander**:
A Magic: The Gathering card, legal to lead a Commander (EDH) format deck, that defines the deck's color identity and sits in the command zone.
_Avoid_: General, deck leader

**Color Identity**:
The set of mana colors a card is restricted to when used as/with a Commander, derived from its mana cost and any color-indicating text or symbols — distinct from a card's mana cost color.
_Avoid_: Colors, mana colors

**Theme**:
The creature tribal type a Commander card belongs to (e.g. "Elf," "Dragon," "Human"), sourced from its card type line.
_Avoid_: Archetype, strategy (this app does not classify strategic archetypes like "Group Hug" or "Voltron" — see ADR-0005)

**Suggestion**:
The app's core output: a ranked top-N list (default 4, expandable via "view more") of Commander-legal cards matching the user's filters.
_Avoid_: Recommendation, result, match
