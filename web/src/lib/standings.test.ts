import { describe, expect, it } from "vitest";
import { type Result, findResult, fixtures, standings } from "./standings";

const beat = (winnerId: string, loserId: string): Result => {
  const [aId, bId] = [winnerId, loserId].sort();
  return { aId, bId, winnerId };
};
const ranks = (ids: string[], results: Result[]) => standings(ids, results).map((s) => `${s.rank}${s.id}`);

describe("standings", () => {
  it("puts everyone level, in seed order, before any match", () => {
    expect(ranks(["c", "a", "b"], [])).toEqual(["1c", "1a", "1b"]);
  });

  it("counts wins, losses and matches left", () => {
    expect(standings(["a", "b", "c"], [beat("b", "a")])).toEqual([
      { id: "b", rank: 1, wins: 1, losses: 0, left: 1 },
      { id: "c", rank: 2, wins: 0, losses: 0, left: 2 },
      { id: "a", rank: 3, wins: 0, losses: 1, left: 1 },
    ]);
  });

  it("puts more wins first, then fewer losses", () => {
    const results = [beat("a", "b"), beat("a", "c"), beat("d", "a"), beat("b", "c")];
    expect(ranks(["a", "b", "c", "d"], results)).toEqual(["1a", "2d", "3b", "4c"]);
  });

  it("separates level players by the match between them", () => {
    // a and b finish 2-1, c and d 1-2; b beat a, and d beat c.
    const results = [
      beat("b", "a"), beat("a", "c"), beat("a", "d"),
      beat("c", "b"), beat("b", "d"), beat("d", "c"),
    ];
    expect(ranks(["a", "b", "c", "d"], results)).toEqual(["1b", "2a", "3d", "4c"]);
  });

  it("shares a rank when head-to-head goes in a circle, and skips the next ranks", () => {
    const results = [
      beat("a", "b"), beat("b", "c"), beat("c", "a"),
      beat("a", "d"), beat("b", "d"), beat("c", "d"),
    ];
    expect(ranks(["a", "b", "c", "d"], results)).toEqual(["1a", "1b", "1c", "4d"]);
  });
});

describe("fixtures", () => {
  it.each([2, 3, 4, 5, 8, 9])("pairs %i players once each", (count) => {
    const ids = Array.from({ length: count }, (_, i) => `p${i}`);
    const pairs = fixtures(ids).map((pair) => [...pair].sort().join("-"));
    expect(pairs).toHaveLength((count * (count - 1)) / 2);
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it("has everyone play once before anyone plays twice", () => {
    expect(new Set(fixtures(["a", "b", "c", "d", "e", "f"]).slice(0, 3).flat()).size).toBe(6);
  });
});

it("finds a result whichever way round the pair is given", () => {
  const result = beat("b", "a");
  expect(findResult([result], "a", "b")).toBe(result);
  expect(findResult([result], "b", "a")).toBe(result);
  expect(findResult([result], "a", "c")).toBeUndefined();
});
