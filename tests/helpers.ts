import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plant } from "../src/engine/types";

const dir = join(__dirname, "..", "data", "plants");

/** The real plant files, so the tests break if data and engine drift apart. */
export const plants: Plant[] = readdirSync(dir)
  .filter((name) => name.endsWith(".json"))
  .map((name) => JSON.parse(readFileSync(join(dir, name), "utf8")) as Plant)
  .sort((a, b) => a.unlock_order - b.unlock_order);
