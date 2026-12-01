import type { Dose, Preparation } from "./types";

// Tunable progression rules. Change numbers here, not in the engine.

export type Tool = "mortar" | "doser" | "extractor" | "mixer";

/** Number of discovered species needed to unlock each tool. */
export const TOOL_THRESHOLDS: Record<Tool, number> = {
  mortar: 5,
  doser: 10,
  extractor: 12,
  mixer: 15,
};

/** Tool a preparation needs. `null` means available from the start. */
export const PREPARATION_TOOL: Record<Preparation, Tool | null> = {
  raw: null,
  infusion: null,
  topical: "mortar",
  extract: "extractor",
  essential_oil: "extractor",
  tincture: "extractor",
};

/** Doses other than `normal` need the doser. */
export const DOSE_RANK: Record<Dose, number> = { low: 0, normal: 1, high: 2 };

/** A change of this size from an adverse effect shuts the test body down. */
export const SHUTDOWN_MAGNITUDE = 3;

/** Myths revealed per experiment, so they surface one at a time. */
export const MYTHS_PER_EXPERIMENT = 1;

/**
 * Cautions that describe the plant itself, not a situation of the person
 * taking it. The scanner leaves them out of its one-line summary; the
 * encyclopedia shows them like any other caution.
 */
export const PLANT_NOTICES: readonly string[] = ["legal_status"];
