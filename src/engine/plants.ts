import type { Plant } from "./types";

// Every file in data/plants/ is bundled at build time.
// `npm run validate` guarantees they match the schema.
const modules = import.meta.glob<Plant>("../../data/plants/*.json", {
  eager: true,
  import: "default",
});

export const plants: Plant[] = Object.values(modules).sort(
  (a, b) => a.unlock_order - b.unlock_order,
);

/** Number of encyclopedia entries a plant holds: effects plus myths. */
export function discoverableCount(plant: Plant): number {
  return plant.effects.length + plant.myths.length;
}

