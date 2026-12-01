import { describe, expect, it } from "vitest";
import {
  administer,
  availableDoses,
  availablePreparations,
  canMix,
  companionsFor,
  discoveredSpeciesCount,
  drugClasses,
  isComplete,
  newGame,
  nextTool,
  overallProgress,
  plantHoldingTheNext,
  progress,
  unlockedPlants,
  unlockedTools,
  usedDoses,
  usedPreparations,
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

/** A save where every species has one discovery, so every tool is unlocked. */
function everySpeciesDiscovered(): GameState {
  const state = newGame();
  for (const plant of plants) state.discovered[plant.id] = [plant.effects[0].id];
  return state;
}

describe("the mixer", () => {
  it("stays locked until enough species are discovered", () => {
    const state = discoverFiveSpecies();
    expect(canMix(state)).toBe(false);
    const result = administer(state, plants, "garlic", "raw", "normal", "anticoagulant");
    expect(result).toEqual({ ok: false, reason: "mixer_locked" });
  });

  it("reports an interaction written in the plant file, once as new", () => {
    const state = everySpeciesDiscovered();
    expect(canMix(state)).toBe(true);

    const first = administer(state, plants, "st-johns-wort", "infusion", "normal", "anticoagulant");
    if (!first.ok) throw new Error(first.reason);
    expect(first.mix?.interaction?.outcome).toBe("weakens_other");
    expect(first.mix?.isNew).toBe(true);
    expect(first.state.interactions).toEqual({ "st-johns-wort": ["anticoagulant"] });

    const again = administer(
      first.state,
      plants,
      "st-johns-wort",
      "infusion",
      "normal",
      "anticoagulant",
    );
    if (!again.ok) throw new Error(again.reason);
    expect(again.mix?.isNew).toBe(false);
    expect(again.state.interactions).toEqual(first.state.interactions);
  });

  it("finds a plant-with-plant interaction from either side", () => {
    const state = everySpeciesDiscovered();
    const result = administer(state, plants, "green-tea", "infusion", "normal", "yerba-mate");
    if (!result.ok) throw new Error(result.reason);
    expect(result.mix?.owner).toBe("yerba-mate");
    expect(result.mix?.interaction?.outcome).toBe("adds_risk");
    expect(result.state.interactions).toEqual({ "yerba-mate": ["green-tea"] });
  });

  it("says so when the files record nothing for the pair", () => {
    const state = everySpeciesDiscovered();
    const result = administer(state, plants, "ginger", "raw", "normal", "anticoagulant");
    if (!result.ok) throw new Error(result.reason);
    expect(result.mix).toEqual({
      companion: "anticoagulant",
      interaction: null,
      owner: null,
      isNew: false,
    });
    expect(result.state.interactions).toEqual({});
  });

  it("does not change what the plant does on its own", () => {
    const state = everySpeciesDiscovered();
    const alone = administer(state, plants, "valerian", "infusion", "normal");
    const mixed = administer(state, plants, "valerian", "infusion", "normal", "sedative");
    if (!alone.ok || !mixed.ok) throw new Error("experiment failed");
    expect(ids(mixed.effects)).toEqual(ids(alone.effects));
    expect(mixed.changes).toEqual(alone.changes);
  });

  it("refuses a companion plant that is still locked, and the plant itself", () => {
    const state = everySpeciesDiscovered();
    delete state.discovered["nutmeg"]; // coca, the last plant, is now locked
    state.discovered["extra"] = ["x"]; // keep the species count at fifteen
    const locked = administer(state, plants, "ginger", "raw", "normal", "coca");
    expect(locked).toEqual({ ok: false, reason: "plant_locked" });
    const itself = administer(state, plants, "ginger", "raw", "normal", "ginger");
    expect(itself).toEqual({ ok: false, reason: "plant_locked" });
  });

  it("offers only drug classes as medicines, never plant ids", () => {
    const classes = drugClasses(plants);
    expect(classes).toContain("anticoagulant");
    expect(classes).not.toContain("green-tea");
  });

  it("offers only companions with an interaction on file, and ticks the ones found", () => {
    const state = everySpeciesDiscovered();
    expect(companionsFor(plants, state, "ginger")).toEqual([]);
    expect(companionsFor(plants, state, "valerian")).toEqual([{ id: "sedative", known: false }]);
    // The interaction is written in the yerba mate file, but green tea offers it too.
    expect(companionsFor(plants, state, "green-tea").map((entry) => entry.id)).toContain(
      "yerba-mate",
    );

    const mixed = administer(state, plants, "valerian", "infusion", "normal", "sedative");
    if (!mixed.ok) throw new Error(mixed.reason);
    expect(companionsFor(plants, mixed.state, "valerian")).toEqual([
      { id: "sedative", known: true },
    ]);
  });

  it("does not offer a companion plant that is still locked", () => {
    const state = everySpeciesDiscovered();
    state.interactions = {};
    const early = discoverFiveSpecies(); // green tea is open, the mixer is not: only the list matters here
    expect(companionsFor(plants, early, "yerba-mate").map((entry) => entry.id)).toContain(
      "green-tea",
    );
    const start = newGame();
    expect(companionsFor(plants, start, "yerba-mate").map((entry) => entry.id)).not.toContain(
      "green-tea",
    );
  });

  it("loads a save made before the mixer existed", () => {
    const old = '{"version":1,"discovered":{"ginger":["ginger-nausea"]}}';
    expect(deserialize(old)).toEqual({
      version: 1,
      discovered: { ginger: ["ginger-nausea"] },
      interactions: {},
    });
  });
});

describe("saves from older versions", () => {
  it("drop tables from features that no longer exist", () => {
    const old =
      '{"version":1,"discovered":{"ginger":["ginger-nausea"]},"interactions":{},"cautions":{"licorice":["hypertension"]}}';
    expect(deserialize(old)).toEqual({
      version: 1,
      discovered: { ginger: ["ginger-nausea"] },
      interactions: {},
    });
  });
});

describe("what the player is working towards", () => {
  it("names the next tool and how far away it is", () => {
    expect(nextTool(newGame())).toEqual({ tool: "mortar", needed: 5, have: 0 });
    expect(nextTool(discoverFiveSpecies())).toEqual({ tool: "doser", needed: 10, have: 5 });
    expect(nextTool(everySpeciesDiscovered())).toBeNull();
  });

  it("names the plant that holds the next plate", () => {
    expect(plantHoldingTheNext(plants, newGame())?.id).toBe("yerba-mate");
    expect(plantHoldingTheNext(plants, everySpeciesDiscovered())).toBeNull();
  });

  it("offers no preparation or dose that every plant file ignores", () => {
    const preparations = usedPreparations(plants);
    const doses = usedDoses(plants);
    for (const plant of plants) {
      for (const entry of [...plant.effects, ...plant.myths]) {
        for (const preparation of entry.preparation) expect(preparations.has(preparation)).toBe(true);
      }
      for (const effect of plant.effects) expect(doses.has(effect.dose)).toBe(true);
    }
    expect(doses.has("normal")).toBe(true);
  });

  it("can be completed: every finding and interaction on file is reachable", () => {
    let state = everySpeciesDiscovered();
    expect(isComplete(plants, state)).toBe(false);

    // Try every plant with every preparation, dose and companion until nothing new turns up.
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (const plant of plants) {
        for (const preparation of usedPreparations(plants)) {
          for (const dose of usedDoses(plants)) {
            const companions = [undefined, ...plant.interactions.map((entry) => entry.with)];
            for (const companion of companions) {
              const result = administer(state, plants, plant.id, preparation, dose, companion);
              if (!result.ok) throw new Error(`${plant.id}: ${result.reason}`);
              if (result.newlyDiscovered.length > 0 || result.mix?.isNew) progressed = true;
              state = result.state;
            }
          }
        }
      }
    }
    const overall = overallProgress(plants, state);
    expect(overall.found).toBe(overall.total);
    expect(overall.mixed).toBe(overall.mixable);
    expect(isComplete(plants, state)).toBe(true);
  });
});
