import {
  canMix,
  isComplete,
  overallProgress,
  plantHoldingTheNext,
  progress,
  unlockedPlants,
  type GameState,
} from "../engine/game";
import type { Language, Mode, Plant } from "../engine/types";
import { t } from "../locales";
import { companionName, conditionName, PlantFacts } from "./facts";
import { roman } from "./roman";

interface Props {
  plants: Plant[];
  game: GameState;
  language: Language;
  mode: Mode;
}

/** The index of plates: one entry per plant, filled in as findings arrive. */
export function Encyclopedia({ plants, game, language, mode }: Props) {
  const open = new Set(unlockedPlants(plants, game).map((plant) => plant.id));
  const overall = overallProgress(plants, game);
  const holding = plantHoldingTheNext(plants, game);
  const fill = (text: string, values: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

  return (
    <section className="encyclopedia" aria-labelledby="encyclopedia-heading">
      <h2 id="encyclopedia-heading">{t(language, "encyclopedia_heading")}</h2>
      <p className="overall">
        {fill(t(language, "overall_findings"), overall)}
        {canMix(game) && <>. {fill(t(language, "overall_interactions"), overall)}</>}.
        {isComplete(plants, game) && <strong> {t(language, "complete")}</strong>}
      </p>
      <ol>
        {plants.map((plant, index) => {
          const numeral = roman(index + 1);
          if (!open.has(plant.id)) {
            return (
              <li key={plant.id} className="is-locked">
                <span className="numeral">{numeral}</span>
                <span>
                  {t(language, "locked_plant")}
                  {/* Only the next plate says how it opens; the rest would repeat it. */}
                  {holding && index === open.size && (
                    <>
                      .{" "}
                      {fill(t(language, "locked_plant_hint"), { plant: holding.name[language] })}
                    </>
                  )}
                </span>
              </li>
            );
          }

          const { found, total } = progress(plant, game);
          const known = new Set(game.discovered[plant.id] ?? []);
          const mixed = new Set(game.interactions[plant.id] ?? []);
          return (
            <li key={plant.id}>
              <span className="numeral">{numeral}</span>
              <div>
                <h3>
                  {plant.name[language]} <em>{plant.scientific_name}</em>
                  <span className="tally">
                    {found}/{total} {t(language, "discovered")}
                  </span>
                </h3>
                <PlantFacts plant={plant} language={language} />
                <ul>
                  {plant.effects
                    .filter((effect) => known.has(effect.id))
                    .map((effect) => (
                      <li key={effect.id}>
                        {effect.texts[language][mode]}{" "}
                        <a href={effect.sources[0]} target="_blank" rel="noreferrer">
                          {t(language, `evidence.${effect.evidence}`)}
                        </a>
                      </li>
                    ))}
                  {plant.myths
                    .filter((myth) => known.has(myth.id))
                    .map((myth) => (
                      <li key={myth.id}>
                        {t(language, "myth_label")}: «{myth.claim[language]}».{" "}
                        {myth.texts[language][mode]}{" "}
                        <a href={myth.sources[0]} target="_blank" rel="noreferrer">
                          {t(language, `evidence.${myth.evidence}`)}
                        </a>
                      </li>
                    ))}
                  {plant.interactions
                    .filter((interaction) => mixed.has(interaction.with))
                    .map((interaction) => (
                      <li key={interaction.with}>
                        {t(language, "interaction_label")} (
                        {companionName(language, interaction.with, plants)}):{" "}
                        {interaction.texts[language][mode]}{" "}
                        <a href={interaction.sources[0]} target="_blank" rel="noreferrer">
                          {t(language, `outcome.${interaction.outcome}`)}
                        </a>
                      </li>
                    ))}
                  {/* Cautions are not something to discover: they show as soon as the plant is open. */}
                  {plant.cautions.map((caution) => (
                    <li key={caution.condition} className="caution">
                      {t(language, "caution_label")} (
                      {conditionName(language, caution.condition).toLowerCase()}):{" "}
                      {caution.texts[language][mode]}{" "}
                      <a href={caution.sources[0]} target="_blank" rel="noreferrer">
                        {t(language, `severity.${caution.severity}`)}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
