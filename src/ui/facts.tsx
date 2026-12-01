import type { Language, Plant, PlantPart } from "../engine/types";
import { PLANT_NOTICES } from "../engine/rules";
import { t, type UiKey } from "../locales";

function list(language: Language, items: string[]): string {
  return new Intl.ListFormat(language, { type: "conjunction" }).format(items);
}

/** "leaf and flower", in the player's language. */
export function partNames(language: Language, parts: PlantPart[]): string {
  return list(
    language,
    parts.map((part) => t(language, `part.${part}`)),
  );
}

/** Compound names are English in the data; untranslated ones are shown as they are. */
function compoundNames(language: Language, compounds: string[]): string {
  return list(
    language,
    compounds.map(
      (name) => t(language, `compound.${name.replaceAll(" ", "_")}` as UiKey) ?? name,
    ),
  );
}

/** Which part of the plant is used and what it contains. */
export function PlantFacts({ plant, language }: { plant: Plant; language: Language }) {
  return (
    <span className="facts">
      {t(language, "used_part_label")}: {partNames(language, plant.parts_used)}.
      {plant.compounds && plant.compounds.length > 0 && (
        <>
          {" "}
          {t(language, "contains_label")}: {compoundNames(language, plant.compounds)}.
        </>
      )}
    </span>
  );
}

/** A companion is another plant or a drug class. */
export function companionName(language: Language, companion: string, plants: Plant[]): string {
  const plant = plants.find((candidate) => candidate.id === companion);
  if (plant) return plant.name[language];
  return t(language, `companion.${companion}` as UiKey) ?? companion;
}

export function conditionName(language: Language, condition: string): string {
  return t(language, `condition.${condition}` as UiKey) ?? condition;
}

/** "pregnancy, breastfeeding and high blood pressure": who should take care with this plant. */
export function cautionSummary(language: Language, plant: Plant): string {
  const conditions = plant.cautions
    .filter((caution) => !PLANT_NOTICES.includes(caution.condition))
    .map((caution) => conditionName(language, caution.condition).toLowerCase());
  return list(language, conditions);
}
