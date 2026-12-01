// Validates every file in data/plants/ against data/schema/plant.schema.json
// and runs the checks a JSON Schema cannot express.
// Usage: npm run validate

import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const plantsDir = join(root, "data", "plants");
const schemaPath = join(root, "data", "schema", "plant.schema.json");

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

const ajv = new Ajv2020({ allErrors: true });
const validate = ajv.compile(readJson(schemaPath));

const localesDir = join(root, "src", "locales");
const locales = { en: readJson(join(localesDir, "en.json")), es: readJson(join(localesDir, "es.json")) };
const plantIds = new Set(
  readdirSync(plantsDir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => basename(name, ".json")),
);

const files = readdirSync(plantsDir).filter((name) => name.endsWith(".json")).sort();
const problems = [];
const seenEntryIds = new Map();
const seenUnlockOrders = new Map();

for (const file of files) {
  const report = (message) => problems.push(`${file}: ${message}`);

  let plant;
  try {
    plant = readJson(join(plantsDir, file));
  } catch (error) {
    report(`not valid JSON (${error.message})`);
    continue;
  }

  if (!validate(plant)) {
    for (const error of validate.errors) {
      report(`${error.instancePath || "/"} ${error.message}`);
    }
    continue;
  }

  if (plant.id !== basename(file, ".json")) {
    report(`id "${plant.id}" must match the file name`);
  }

  const previous = seenUnlockOrders.get(plant.unlock_order);
  if (previous) {
    report(`unlock_order ${plant.unlock_order} is already used by ${previous}`);
  }
  seenUnlockOrders.set(plant.unlock_order, file);

  for (const effect of plant.effects) {
    if (effect.part && !plant.parts_used.includes(effect.part)) {
      report(`effect "${effect.id}" uses part "${effect.part}", which is not in parts_used`);
    }
  }

  // A companion is another plant or a drug class the game can name in every language.
  for (const interaction of plant.interactions) {
    if (plantIds.has(interaction.with)) continue;
    for (const [language, table] of Object.entries(locales)) {
      if (!table[`companion.${interaction.with}`]) {
        report(`interaction with "${interaction.with}" has no "companion.${interaction.with}" text in ${language}.json`);
      }
    }
  }

  // The encyclopedia names each caution's condition, so it needs a text in every language.
  for (const caution of plant.cautions) {
    for (const [language, table] of Object.entries(locales)) {
      if (!table[`condition.${caution.condition}`]) {
        report(`caution "${caution.condition}" has no "condition.${caution.condition}" text in ${language}.json`);
      }
    }
  }

  for (const entry of [...plant.effects, ...plant.myths]) {
    if (!entry.id.startsWith(`${plant.id}-`)) {
      report(`entry id "${entry.id}" must start with "${plant.id}-"`);
    }
    const owner = seenEntryIds.get(entry.id);
    if (owner) {
      report(`entry id "${entry.id}" is already used in ${owner}`);
    }
    seenEntryIds.set(entry.id, file);
  }
}

if (files.length === 0) {
  problems.push("data/plants/ has no plant files");
}

if (problems.length > 0) {
  console.error(`Plant validation failed (${problems.length} problem(s)):\n`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`${files.length} plant file(s) valid.`);
