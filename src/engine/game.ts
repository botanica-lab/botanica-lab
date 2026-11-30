import {
  DOSE_RANK,
  MYTHS_PER_EXPERIMENT,
  PREPARATION_TOOL,
  SHUTDOWN_MAGNITUDE,
  TOOL_THRESHOLDS,
  type Tool,
} from "./rules";
import type { BodySystem, Dose, Effect, Myth, Plant, Preparation } from "./types";

/** Everything worth saving. Plain data, so it serializes as JSON. */
export interface GameState {
  version: 1;
  /** Plant id -> ids of the effects and myths found so far. */
  discovered: Record<string, string[]>;
}

export interface BodyChange {
  system: BodySystem;
  variable: string;
  /** Signed, summed over every effect that touched the variable. */
  delta: number;
}

export type ExperimentFailure = "plant_locked" | "preparation_locked" | "dose_locked";

export type ExperimentResult =
  | { ok: false; reason: ExperimentFailure }
  | {
      ok: true;
      /** Effects the scanner registered, in file order. */
      effects: Effect[];
      /** Myths revealed by this experiment: the scanner saw no change. */
      myths: Myth[];
      changes: BodyChange[];
      /** Ids added to the encyclopedia by this experiment. */
      newlyDiscovered: string[];
      /** True when an adverse effect shut the test body down. */
      bodyShutDown: boolean;
      /** Tools this experiment unlocked. */
      newTools: Tool[];
      state: GameState;
    };

export function newGame(): GameState {
  return { version: 1, discovered: {} };
}

/** A species counts as discovered once it has at least one entry. */
export function discoveredSpeciesCount(state: GameState): number {
  return Object.values(state.discovered).filter((ids) => ids.length > 0).length;
}

export function unlockedTools(state: GameState): Tool[] {
  const count = discoveredSpeciesCount(state);
  return (Object.keys(TOOL_THRESHOLDS) as Tool[]).filter(
    (tool) => count >= TOOL_THRESHOLDS[tool],
  );
}

export function availablePreparations(state: GameState): Preparation[] {
  const tools = unlockedTools(state);
  return (Object.keys(PREPARATION_TOOL) as Preparation[]).filter((preparation) => {
    const tool = PREPARATION_TOOL[preparation];
    return tool === null || tools.includes(tool);
  });
}

export function availableDoses(state: GameState): Dose[] {
  return unlockedTools(state).includes("doser") ? ["low", "normal", "high"] : ["normal"];
}

/**
 * Plants unlock in `unlock_order`. The first is always open; each next one
 * opens once the previous plant has at least one discovery.
 */
export function unlockedPlants(plants: Plant[], state: GameState): Plant[] {
  const ordered = [...plants].sort((a, b) => a.unlock_order - b.unlock_order);
  const open: Plant[] = [];
  for (const plant of ordered) {
    open.push(plant);
    if ((state.discovered[plant.id] ?? []).length === 0) break;
  }
  return open;
}

export function progress(plant: Plant, state: GameState): { found: number; total: number } {
  return {
    found: (state.discovered[plant.id] ?? []).length,
    total: plant.effects.length + plant.myths.length,
  };
}

function summarize(effects: Effect[]): BodyChange[] {
  const byKey = new Map<string, BodyChange>();
  for (const effect of effects) {
    const key = `${effect.system}.${effect.variable}`;
    const signed = effect.direction === "up" ? effect.magnitude : -effect.magnitude;
    const current = byKey.get(key);
    if (current) current.delta += signed;
    else byKey.set(key, { system: effect.system, variable: effect.variable, delta: signed });
  }
  return [...byKey.values()];
}

/**
 * Gives a plant to the test body and reports what the scanner sees.
 * Pure: returns a new state and never mutates its arguments.
 *
 * An effect registers when its preparation matches and the dose given is at
 * least the dose the effect needs, so a high dose also shows normal-dose effects.
 */
export function administer(
  state: GameState,
  plants: Plant[],
  plantId: string,
  preparation: Preparation,
  dose: Dose,
): ExperimentResult {
  const plant = unlockedPlants(plants, state).find((candidate) => candidate.id === plantId);
  if (!plant) return { ok: false, reason: "plant_locked" };
  if (!availablePreparations(state).includes(preparation)) {
    return { ok: false, reason: "preparation_locked" };
  }
  if (!availableDoses(state).includes(dose)) return { ok: false, reason: "dose_locked" };

  const known = new Set(state.discovered[plant.id] ?? []);

  const effects = plant.effects.filter(
    (effect) =>
      effect.preparation.includes(preparation) && DOSE_RANK[dose] >= DOSE_RANK[effect.dose],
  );
  const myths = plant.myths
    .filter((myth) => myth.preparation.includes(preparation) && !known.has(myth.id))
    .slice(0, MYTHS_PER_EXPERIMENT);

  const newlyDiscovered = [...effects, ...myths]
    .map((entry) => entry.id)
    .filter((id) => !known.has(id));

  const toolsBefore = unlockedTools(state);
  const nextState: GameState = {
    version: 1,
    discovered: {
      ...state.discovered,
      [plant.id]: [...known, ...newlyDiscovered],
    },
  };
  if (nextState.discovered[plant.id].length === 0) delete nextState.discovered[plant.id];

  return {
    ok: true,
    effects,
    myths,
    changes: summarize(effects),
    newlyDiscovered,
    bodyShutDown: effects.some(
      (effect) => effect.type === "adverse" && effect.magnitude >= SHUTDOWN_MAGNITUDE,
    ),
    newTools: unlockedTools(nextState).filter((tool) => !toolsBefore.includes(tool)),
    state: nextState,
  };
}
