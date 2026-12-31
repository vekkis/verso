import { describe, expect, it, vi, afterEach } from "vitest";
import {
  parseScovilleRange,
  parseScientificName,
  slugify,
} from "../varieties/parsers";
import { detectSpeciesGroup } from "../varieties/species-defaults";
import { lookupVarietyExternal } from "../varieties/external-lookup";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Variety parsers and species detection", () => {
  it("parses Finnish and English Scoville formats", () => {
    expect(parseScovilleRange("Tulisuus 100 000–350 000 SHU")).toEqual({
      shuMin: 100000,
      shuMax: 350000,
    });
    expect(
      parseScovilleRange("rated at 1,500,000 - 2,200,000 Scoville heat units")
    ).toEqual({
      shuMin: 1500000,
      shuMax: 2200000,
    });
    expect(parseScovilleRange("no heat rating here")).toBeNull();
  });

  it("extracts scientific names and Nordic slugs", () => {
    expect(
      parseScientificName("Habanero on Capsicum chinense -lajiin kuuluva chili.")
    ).toBe("Capsicum chinense");
    expect(slugify("Jalapeño 'Märkä' Åbo")).toBe("jalapeno-marka-abo");
  });

  it("detects species group accurately", () => {
    expect(detectSpeciesGroup("7 Pot Douglah superhot", "Capsicum chinense")).toBe(
      "capsicum_chinense"
    );
    expect(detectSpeciesGroup("Aji Cristal chili", null)).toBe("capsicum_baccatum");
    expect(detectSpeciesGroup("Avomaankurkku Profi", null)).toBe("cucumber");
    expect(detectSpeciesGroup("Kirsikkatomaatti Sungold", null)).toBe("tomato");
  });

  it("merges mocked Wikipedia / Wikidata / GBIF results cleanly", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("fi.wikipedia.org/w/api.php") && url.includes("list=search")) {
        return new Response(
          JSON.stringify({ query: { search: [{ title: "Testichili" }] } }),
          { status: 200 }
        );
      }
      if (url.includes("fi.wikipedia.org/api/rest_v1/page/summary")) {
        return new Response(
          JSON.stringify({
            title: "Testichili",
            extract: "Testichili on Capsicum chinense -lajin tulinen lajike (300 000–500 000 SHU).",
            thumbnail: { source: "https://upload.wikimedia.org/example.jpg" },
            content_urls: { desktop: { page: "https://fi.wikipedia.org/wiki/Testichili" } },
          }),
          { status: 200 }
        );
      }
      if (url.includes("prop=extracts")) {
        return new Response(
          JSON.stringify({
            query: {
              pages: {
                "1": {
                  extract: "Testichili on Capsicum chinense -lajin chili, 300 000–500 000 SHU.",
                },
              },
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    const result = await lookupVarietyExternal("Testichili");
    expect(fetchMock).toHaveBeenCalled();
    expect(result).not.toBeNull();
    expect(result?.scientificName).toBe("Capsicum chinense");
    expect(result?.shuMin).toBe(300000);
    expect(result?.shuMax).toBe(500000);
    expect(result?.potSizeLiters).toBe(12);
    expect(result?.sourcesUsed).toContain("Wikipedia (FI)");
  });
});
