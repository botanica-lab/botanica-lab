// Types that mirror data/schema/plant.schema.json.
// Keep the two in sync: the schema is the source of truth.

export type Language = "es" | "en";
export type Mode = "adult" | "child";

export type Localized = Record<Language, string>;
export type LocalizedByMode = Record<Language, Record<Mode, string>>;

export type Preparation =
  | "raw"
  | "infusion"
  | "topical"
  | "essential_oil"
  | "extract"
  | "tincture";

/** Form the source studied, shown so supplement results are not presented as proven for food or tea. */
export type StudiedAs =
  | "food"
  | "beverage"
  | "supplement"
  | "topical_product"
  | "inhaled"
  | "not_specified";
export type Dose = "low" | "normal" | "high";
export type TimeScale = "minutes" | "hours" | "days" | "weeks";
export type Evidence = "established" | "limited" | "traditional";
export type MythEvidence = "not_demonstrated" | "traditional";

export type BodySystem =
  | "digestive"
  | "nervous"
  | "cardiovascular"
  | "respiratory"
  | "skin"
  | "joints"
  | "hepatic_renal"
  | "reproductive"
  | "metabolic"
  | "immune";

export type PlantPart =
  | "leaf"
  | "flower"
  | "root"
  | "rhizome"
  | "bulb"
  | "bark"
  | "seed"
  | "fruit"
  | "stem"
  | "gel"
  | "latex"
  | "whole_plant";

export interface Effect {
  id: string;
  type: "benefit" | "adverse" | "neutral";
  preparation: Preparation[];
  /** Set when the plant has several parts that act differently. */
  part?: PlantPart;
  dose: Dose;
  system: BodySystem;
  variable: string;
  direction: "up" | "down";
  magnitude: 1 | 2 | 3;
  onset?: TimeScale;
  duration?: TimeScale;
  studied_as: StudiedAs;
  evidence: Evidence;
  texts: LocalizedByMode;
  sources: string[];
  notes?: string;
}

export interface Myth {
  id: string;
  claim: Localized;
  preparation: Preparation[];
  evidence: MythEvidence;
  texts: LocalizedByMode;
  sources: string[];
  notes?: string;
}

export interface Interaction {
  with: string;
  outcome: "weakens_other" | "strengthens_other" | "adds_risk";
  texts: LocalizedByMode;
  sources: string[];
}

export interface Caution {
  condition: string;
  severity: "unknown" | "caution" | "avoid";
  texts: LocalizedByMode;
  sources: string[];
}

export interface Plant {
  id: string;
  name: Localized;
  scientific_name: string;
  kind: string;
  parts_used: PlantPart[];
  compounds?: string[];
  unlock_order: number;
  effects: Effect[];
  myths: Myth[];
  interactions: Interaction[];
  cautions: Caution[];
}
