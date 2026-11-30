import { progress, unlockedPlants, type GameState } from "../engine/game";
import type { Language, Mode, Plant } from "../engine/types";
import { t } from "../locales";

interface Props {
  plants: Plant[];
  game: GameState;
  language: Language;
  mode: Mode;
}

export function Encyclopedia({ plants, game, language, mode }: Props) {
  const open = new Set(unlockedPlants(plants, game).map((plant) => plant.id));

  return (
    <section>
      <h2>{t(language, "encyclopedia_heading")}</h2>
      <ol>
        {plants.map((plant) => {
          if (!open.has(plant.id)) return <li key={plant.id}>{t(language, "locked_plant")}</li>;

          const { found, total } = progress(plant, game);
          const known = new Set(game.discovered[plant.id] ?? []);
          return (
            <li key={plant.id}>
              <strong>{plant.name[language]}</strong> (<em>{plant.scientific_name}</em>): {found}/
              {total} {t(language, "discovered")}
              <ul>
                {plant.effects
                  .filter((effect) => known.has(effect.id))
                  .map((effect) => (
                    <li key={effect.id}>
                      {effect.texts[language][mode]}{" "}
                      <small>
                        ({t(language, `evidence.${effect.evidence}`)}.{" "}
                        <a href={effect.sources[0]} target="_blank" rel="noreferrer">
                          ↗
                        </a>
                        )
                      </small>
                    </li>
                  ))}
                {plant.myths
                  .filter((myth) => known.has(myth.id))
                  .map((myth) => (
                    <li key={myth.id}>
                      {t(language, "myth_label")}: «{myth.claim[language]}».{" "}
                      {myth.texts[language][mode]}{" "}
                      <small>
                        (
                        <a href={myth.sources[0]} target="_blank" rel="noreferrer">
                          ↗
                        </a>
                        )
                      </small>
                    </li>
                  ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
