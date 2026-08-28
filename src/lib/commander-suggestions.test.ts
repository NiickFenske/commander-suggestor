import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { getCommanderSuggestions } from "./commander-suggestions";

// A minimal stand-in for a Scryfall card object — only the fields this
// slice of the app cares about. Real cards have many more fields.
function scryfallCard(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    name: "Test Commander",
    color_identity: ["G"],
    type_line: "Legendary Creature — Human",
    edhrec_rank: 1000,
    prices: { usd: "5.00" },
    image_uris: { normal: "https://example.com/card.jpg" },
    ...overrides,
  };
}

describe("getCommanderSuggestions", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("returns the 4 most popular commanders (lowest edhrec_rank first) when no filters are applied", async () => {
    const cards = [
      scryfallCard({ name: "Sol Ring Commander", edhrec_rank: 500 }),
      scryfallCard({ name: "Rhystic Study Commander", edhrec_rank: 44 }),
      scryfallCard({ name: "Demonic Tutor Commander", edhrec_rank: 62 }),
      scryfallCard({ name: "Obscure Commander", edhrec_rank: 30918 }),
      scryfallCard({ name: "Popular Commander", edhrec_rank: 10 }),
      scryfallCard({ name: "Mid Commander", edhrec_rank: 200 }),
    ];

    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ object: "list", data: cards }),
    } as Response);

    const result = await getCommanderSuggestions({});

    expect(result.suggestions.map((c) => c.name)).toEqual([
      "Popular Commander", // 10
      "Rhystic Study Commander", // 44
      "Demonic Tutor Commander", // 62
      "Mid Commander", // 200
    ]);
  });
});
