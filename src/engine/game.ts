import {
  DOSE_RANK,
  MYTHS_PER_EXPERIMENT,
  PREPARATION_TOOL,
  SHUTDOWN_MAGNITUDE,
  TOOL_THRESHOLDS,
  type Tool,
} from "./rules";
import type { BodySystem, Dose, Effect, Interaction, Myth, Plant, Preparation } from "./types";

/** Everything worth saving. Plain data, so it serializes as JSON. */
export interface GameState {
  version: 1;
  /** Plant id -> ids of the effects and myths found so far. */
  discovered: Record<string, string[]>;
  /** Plant id -> companions (drug classes or plant ids) whose interaction was found. */
  interactions: Record<string, string[]>;
}

/** What the mixer found when the plant was given together with a companion. */
export interface MixResult {
  /** A drug class such as `anticoagulant`, or the id of another plant. */
  companion: string;
  /** `null` when the plant files record nothing for this pair. */
  interaction: Interaction | null;
  /** Id of the plant whose file holds the interaction. */
  owner: string | null;
  /** True when this experiment added the interaction to the encyclopedia. */
  isNew: boolean;
}

export interface BodyChange {
  system: BodySystem;
  variable: string;
  /** Signed, summed over every effect that touched the variable. */
  delta: number;
}

export type ExperimentFailure =
  | "plant_locked"
  | "preparation_locked"
  | "dose_locked"
  | "mixer_locked";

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
      /** Set when a companion was given along with the plant. */
      mix: MixResult | null;
      state: GameState;
    };

export function newGame(): GameState {
  return { version: 1, discovered: {}, interactions: {} };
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

/** The next tool to unlock and how far away it is, or `null` once all are open. */
export function nextTool(state: GameState): { tool: Tool; needed: number; have: number } | null {
  const have = discoveredSpeciesCount(state);
  const pending = (Object.keys(TOOL_THRESHOLDS) as Tool[])
    .filter((tool) => TOOL_THRESHOLDS[tool] > have)
    .sort((a, b) => TOOL_THRESHOLDS[a] - TOOL_THRESHOLDS[b]);
  return pending.length > 0 ? { tool: pending[0], needed: TOOL_THRESHOLDS[pending[0]], have } : null;
}

/** The open plant that still needs a finding before the next plate opens, if any is locked. */
export function plantHoldingTheNext(plants: Plant[], state: GameState): Plant | null {
  const open = unlockedPlants(plants, state);
  return open.length < plants.length ? open[open.length - 1] : null;
}

/** Findings and interactions across every plant. */
export function overallProgress(
  plants: Plant[],
  state: GameState,
): { found: number; total: number; mixed: number; mixable: number } {
  let found = 0;
  let total = 0;
  let mixed = 0;
  let mixable = 0;
  for (const plant of plants) {
    const own = progress(plant, state);
    found += own.found;
    total += own.total;
    mixed += (state.interactions[plant.id] ?? []).length;
    mixable += plant.interactions.length;
  }
  return { found, total, mixed, mixable };
}

/** True once every finding and every interaction on file is in the encyclopedia. */
export function isComplete(plants: Plant[], state: GameState): boolean {
  const { found, total, mixed, mixable } = overallProgress(plants, state);
  return total > 0 && found === total && mixed === mixable;
}

/** Preparations that at least one plant file uses, so no button leads nowhere. */
export function usedPreparations(plants: Plant[]): Set<Preparation> {
  const used = new Set<Preparation>();
  for (const plant of plants) {
    for (const entry of [...plant.effects, ...plant.myths]) {
      for (const preparation of entry.preparation) used.add(preparation);
    }
  }
  return used;
}

/** Doses that matter: `normal`, plus any dose an effect on file asks for. */
export function usedDoses(plants: Plant[]): Set<Dose> {
  const used = new Set<Dose>(["normal"]);
  for (const plant of plants) for (const effect of plant.effects) used.add(effect.dose);
  return used;
}

export function canMix(state: GameState): boolean {
  return unlockedTools(state).includes("mixer");
}

/** Every drug class named in a plant file, in alphabetical order. */
export function drugClasses(plants: Plant[]): string[] {
  const plantIds = new Set(plants.map((plant) => plant.id));
  const classes = new Set<string>();
  for (const plant of plants) {
    for (const interaction of plant.interactions) {
      if (!plantIds.has(interaction.with)) classes.add(interaction.with);
    }
  }
  return [...classes].sort();
}

/**
 * Looks a pair up in both directions: an interaction between two plants is
 * written in one file only, so either plant may hold it.
 */
export function findInteraction(
  plants: Plant[],
  plantId: string,
  companion: string,
): { owner: string; key: string; interaction: Interaction } | null {
  const plant = plants.find((candidate) => candidate.id === plantId);
  const direct = plant?.interactions.find((entry) => entry.with === companion);
  if (direct) return { owner: plantId, key: companion, interaction: direct };

  const other = plants.find((candidate) => candidate.id === companion);
  const reverse = other?.interactions.find((entry) => entry.with === plantId);
  if (reverse) return { owner: companion, key: plantId, interaction: reverse };

  return null;
}

/**
 * What the mixer offers for a plant: only companions with an interaction on
 * file, from either side, and only plants that are already open. `known` is
 * true once the player has found that interaction.
 */
export function companionsFor(
  plants: Plant[],
  state: GameState,
  plantId: string,
): { id: string; known: boolean }[] {
  const plantIds = new Set(plants.map((plant) => plant.id));
  const openIds = new Set(unlockedPlants(plants, state).map((plant) => plant.id));
  const plant = plants.find((candidate) => candidate.id === plantId);

  const candidates = [
    ...(plant?.interactions.map((interaction) => interaction.with) ?? []),
    ...plants
      .filter((other) => other.interactions.some((interaction) => interaction.with === plantId))
      .map((other) => other.id),
  ];

  const offered: { id: string; known: boolean }[] = [];
  for (const id of candidates) {
    if (id === plantId || offered.some((entry) => entry.id === id)) continue;
    if (plantIds.has(id) && !openIds.has(id)) continue;
    const found = findInteraction(plants, plantId, id);
    if (!found) continue;
    offered.push({ id, known: (state.interactions[found.owner] ?? []).includes(found.key) });
  }
  return offered;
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
 *
 * A companion never changes those effects: the mixer only reports whether the
 * plant files record an interaction for the pair.
 */
export function administer(
  state: GameState,
  plants: Plant[],
  plantId: string,
  preparation: Preparation,
  dose: Dose,
  /** A drug class or another plant to give at the same time. Needs the mixer. */
  companion?: string,
): ExperimentResult {
  const plant = unlockedPlants(plants, state).find((candidate) => candidate.id === plantId);
  if (!plant) return { ok: false, reason: "plant_locked" };
  if (!availablePreparations(state).includes(preparation)) {
    return { ok: false, reason: "preparation_locked" };
  }
  if (!availableDoses(state).includes(dose)) return { ok: false, reason: "dose_locked" };
  if (companion !== undefined) {
    if (!canMix(state)) return { ok: false, reason: "mixer_locked" };
    const companionIsPlant = plants.some((candidate) => candidate.id === companion);
    const companionIsOpen = unlockedPlants(plants, state).some(
      (candidate) => candidate.id === companion,
    );
    if (companion === plant.id || (companionIsPlant && !companionIsOpen)) {
      return { ok: false, reason: "plant_locked" };
    }
  }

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

  let mix: MixResult | null = null;
  let interactions = state.interactions;
  if (companion !== undefined) {
    const found = findInteraction(plants, plant.id, companion);
    const alreadyKnown = found ? (interactions[found.owner] ?? []).includes(found.key) : false;
    if (found && !alreadyKnown) {
      interactions = {
        ...interactions,
        [found.owner]: [...(interactions[found.owner] ?? []), found.key],
      };
    }
    mix = {
      companion,
      interaction: found?.interaction ?? null,
      owner: found?.owner ?? null,
      isNew: found !== null && !alreadyKnown,
    };
  }

  const toolsBefore = unlockedTools(state);
  const nextState: GameState = {
    version: 1,
    discovered: {
      ...state.discovered,
      [plant.id]: [...known, ...newlyDiscovered],
    },
    interactions,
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
    mix,
    state: nextState,
  };
}
