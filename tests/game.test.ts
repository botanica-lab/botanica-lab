import { describe, expect, it } from "vitest";
import {
  administer,
  availableDoses,
  availablePreparations,
  discoveredSpeciesCount,
  newGame,
  progress,
  unlockedPlants,
  unlockedTools,
  type GameState,
} from "../src/engine/game";
import { deserialize, serialize } from "../src/engine/storage";
import { plants } from "./helpers";

const ids = (list: { id: string }[]) => list.map((item) => item.id);

function run(state: GameState, plantId: string, preparation: "raw" | "infusion" | "topical") {
  const result = administer(state, plants, plantId, preparation, "normal");
  if (!result.ok) throw new Error(`${plantId}/${preparation}: ${result.reason}`);
  return result;
}

/** Plays one working experiment on each of the first five plants. */
function discoverFiveSpecies(): GameState {
  let state = newGame();
  state = run(state, "yerba-mate", "infusion").state;
  state = run(state, "ginger", "raw").state;
  state = run(state, "chamomile", "infusion").state;
  state = run(state, "garlic", "raw").state;
  state = run(state, "green-tea", "infusion").state;
  return state;
}

describe("a new game", () => {
  const state = newGame();

  it("opens only the first plant", () => {
    expect(ids(unlockedPlants(plants, state))).toEqual(["yerba-mate"]);
  });

  it("starts with raw and infusion at normal dose, and no tools", () => {
    expect(availablePreparations(state)).toEqual(["raw", "infusion"]);
    expect(availableDoses(state)).toEqual(["normal"]);
    expect(unlockedTools(state)).toEqual([]);
  });
});

describe("administer", () => {
  it("registers the effects that match preparation and dose", () => {
    const result = run(newGame(), "yerba-mate", "infusion");
    expect(ids(result.effects)).toEqual(["yerba-mate-alertness"]);
    expect(result.changes).toEqual([{ system: "nervous", variable: "alertness", delta: 2 }]);
    expect(result.bodyShutDown).toBe(false);
  });

  it("reveals one myth per experiment", () => {
    const first = run(newGame(), "yerba-mate", "infusion");
    expect(ids(first.myths)).toEqual(["yerba-mate-memory"]);
    const second = run(first.state, "yerba-mate", "infusion");
    expect(ids(second.myths)).toEqual(["yerba-mate-athletic-performance"]);
    expect(second.newlyDiscovered).toEqual(["yerba-mate-athletic-performance"]);
    const third = run(second.state, "yerba-mate", "infusion");
    expect(third.myths).toEqual([]);
    expect(third.newlyDiscovered).toEqual([]);
  });

  it("finds nothing when the preparation does not apply", () => {
    const result = run(newGame(), "yerba-mate", "raw");
    expect(result.effects).toEqual([]);
    expect(result.newlyDiscovered).toEqual([]);
    expect(discoveredSpeciesCount(result.state)).toBe(0);
    expect(ids(unlockedPlants(plants, result.state))).toEqual(["yerba-mate"]);
  });

  it("does not mutate the state it receives", () => {
    const state = newGame();
    run(state, "yerba-mate", "infusion");
    expect(state).toEqual(newGame());
  });

  it("refuses locked plants, preparations and doses", () => {
    const state = newGame();
    expect(administer(state, plants, "ginger", "raw", "normal")).toEqual({
      ok: false,
      reason: "plant_locked",
    });
    expect(administer(state, plants, "yerba-mate", "topical", "normal")).toEqual({
      ok: false,
      reason: "preparation_locked",
    });
    expect(administer(state, plants, "yerba-mate", "infusion", "high")).toEqual({
      ok: false,
      reason: "dose_locked",
    });
  });
});

describe("progression", () => {
  it("opens the next plant after a discovery", () => {
    const { state } = run(newGame(), "yerba-mate", "infusion");
    expect(ids(unlockedPlants(plants, state))).toEqual(["yerba-mate", "ginger"]);
  });

  it("counts found entries against the plant total", () => {
    const { state } = run(newGame(), "yerba-mate", "infusion");
    const mate = plants.find((plant) => plant.id === "yerba-mate")!;
    expect(progress(mate, state)).toEqual({ found: 2, total: 6 });
  });

  it("unlocks the mortar on the fifth species", () => {
    let state = newGame();
    state = run(state, "yerba-mate", "infusion").state;
    state = run(state, "ginger", "raw").state;
    state = run(state, "chamomile", "infusion").state;
    state = run(state, "garlic", "raw").state;
    expect(unlockedTools(state)).toEqual([]);
    const fifth = run(state, "green-tea", "infusion");
    expect(fifth.newTools).toEqual(["mortar"]);
    expect(availablePreparations(fifth.state)).toContain("topical");
  });

  it("lets the mortar reopen a plant already known", () => {
    const state = discoverFiveSpecies();
    const result = run(state, "garlic", "topical");
    expect(ids(result.effects)).toEqual(["garlic-skin-burn"]);
    expect(result.newlyDiscovered).toEqual(["garlic-skin-burn"]);
    expect(result.bodyShutDown).toBe(true);
  });

  it("makes the sixth plant useful once the mortar exists", () => {
    const state = discoverFiveSpecies();
    const result = run(state, "aloe-vera", "topical");
    expect(ids(result.effects)).toEqual(["aloe-vera-burn-healing", "aloe-vera-acne"]);
    expect(result.bodyShutDown).toBe(false);
  });
});

describe("every MVP plant", () => {
  it("has something to discover with the starting tools or the mortar", () => {
    const reachable = ["raw", "infusion", "topical"];
    for (const plant of plants.filter((candidate) => candidate.unlock_order <= 6)) {
      const hits = plant.effects.filter(
        (effect) =>
          effect.dose !== "high" && effect.preparation.some((p) => reachable.includes(p)),
      );
      expect(hits.length, plant.id).toBeGreaterThan(0);
    }
  });

  it("can open the next plant with a starting preparation", () => {
    for (const plant of plants.filter((candidate) => candidate.unlock_order <= 5)) {
      const entries = [...plant.effects.filter((e) => e.dose !== "high"), ...plant.myths];
      const startable = entries.some((entry) =>
        entry.preparation.some((p) => p === "raw" || p === "infusion"),
      );
      expect(startable, plant.id).toBe(true);
    }
  });
});

describe("saving", () => {
  it("round-trips a game", () => {
    const state = discoverFiveSpecies();
    expect(deserialize(serialize(state))).toEqual(state);
  });

  it("falls back to a new game on missing or corrupt data", () => {
    expect(deserialize(null)).toEqual(newGame());
    expect(deserialize("not json")).toEqual(newGame());
    expect(deserialize('{"version":2,"discovered":{}}')).toEqual(newGame());
    expect(deserialize('{"version":1,"discovered":{"ginger":[1]}}')).toEqual(newGame());
  });
});
