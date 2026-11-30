import { useEffect, useState } from "react";
import { Broti } from "../art/Broti";
import type { BrotiMood } from "../art/broti-art";
import { TestBody } from "../art/TestBody";
import {
  administer,
  availableDoses,
  availablePreparations,
  newGame,
  progress,
  unlockedPlants,
  type ExperimentResult,
  type GameState,
} from "../engine/game";
import { plants } from "../engine/plants";
import { loadGame, saveGame } from "../engine/storage";
import type { Dose, Language, Mode, Preparation } from "../engine/types";
import { detectLanguage, t } from "../locales";
import { Encyclopedia } from "./Encyclopedia";
import { roman } from "./roman";
import { PlantFacts } from "./facts";
import { Scanner } from "./Scanner";
import { SpecimenArt } from "./SpecimenArt";

/** Share of all entries found, as a sprout growth stage. */
function growthStage(game: GameState): 0 | 1 | 2 | 3 {
  let found = 0;
  let total = 0;
  for (const plant of plants) {
    const count = progress(plant, game);
    found += count.found;
    total += count.total;
  }
  if (found === 0 || total === 0) return 0;
  const share = found / total;
  return share >= 0.6 ? 3 : share >= 0.25 ? 2 : 1;
}

/** How Broti reacts to the last experiment. */
function brotiMood(result: Extract<ExperimentResult, { ok: true }> | null): BrotiMood | undefined {
  if (!result) return undefined;
  if (result.bodyShutDown) return "worried";
  if (result.newTools.length > 0) return "happy";
  if (result.newlyDiscovered.length > 0) return "surprised";
  return undefined;
}

export function App() {
  const [language, setLanguage] = useState<Language>(detectLanguage);
  const [mode, setMode] = useState<Mode>("adult");
  const [game, setGame] = useState<GameState>(loadGame);
  const [plantId, setPlantId] = useState(plants[0]?.id ?? "");
  const [preparation, setPreparation] = useState<Preparation>("infusion");
  const [dose, setDose] = useState<Dose>("normal");
  const [result, setResult] = useState<ExperimentResult | null>(null);

  useEffect(() => saveGame(game), [game]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t(language, "title");
  }, [language]);

  // Broti's note floats over the bench; clicking Broti folds it away.
  const [notesOpen, setNotesOpen] = useState(true);

  const openPlants = unlockedPlants(plants, game);
  const openIds = new Set(openPlants.map((plant) => plant.id));
  const selected = openPlants.find((plant) => plant.id === plantId) ?? openPlants[0];
  const preparations = availablePreparations(game);
  const doses = availableDoses(game);
  const done = result?.ok ? result : null;

  function choosePlant(id: string) {
    setPlantId(id);
    setResult(null);
  }

  function runExperiment() {
    if (!selected) return;
    const outcome = administer(game, plants, selected.id, preparation, dose);
    setResult(outcome);
    if (outcome.ok) setGame(outcome.state);
    setNotesOpen(true);
  }

  function reset() {
    if (!globalThis.confirm?.(t(language, "reset_confirm"))) return;
    setGame(newGame());
    setResult(null);
    setPlantId(plants[0]?.id ?? "");
  }

  return (
    <div className="sheet">
      <header className="masthead">
        <h1>{t(language, "title")}</h1>
        <div className="settings">
          <label>
            {t(language, "language")}
            <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </label>
          <label>
            {t(language, "mode")}
            <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
              <option value="adult">{t(language, "mode_adult")}</option>
              <option value="child">{t(language, "mode_child")}</option>
            </select>
          </label>
        </div>
      </header>

      <main className="bench">
        <section className="specimen" aria-labelledby="specimens-heading">
          <h2 id="specimens-heading" className="visually-hidden">
            {t(language, "specimens_heading")}
          </h2>
          <div className="plate-tabs" role="group" aria-labelledby="specimens-heading">
            {plants.map((plant, index) => {
              const open = openIds.has(plant.id);
              return (
                <button
                  key={plant.id}
                  type="button"
                  disabled={!open}
                  aria-pressed={selected?.id === plant.id}
                  aria-label={
                    open
                      ? plant.name[language]
                      : `${t(language, "locked_plant")} ${roman(index + 1)}`
                  }
                  onClick={() => choosePlant(plant.id)}
                >
                  {roman(index + 1)}
                </button>
              );
            })}
          </div>

          {selected && (
            <figure className="plate">
              <SpecimenArt plant={selected} language={language} />
              <figcaption>
                <span className="plate-number">
                  {t(language, "plate_abbr")} {roman(plants.indexOf(selected) + 1)}
                </span>
                <strong>{selected.name[language]}</strong>
                <em>{selected.scientific_name}</em>
                <PlantFacts plant={selected} language={language} />
                <span className="tally">
                  {progress(selected, game).found}/{progress(selected, game).total}{" "}
                  {t(language, "discovered")}
                </span>
              </figcaption>
            </figure>
          )}

          <div className="controls">
            <fieldset>
              <legend>{t(language, "preparation")}</legend>
              {preparations.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={preparation === option}
                  onClick={() => setPreparation(option)}
                >
                  {t(language, `preparation.${option}`)}
                </button>
              ))}
            </fieldset>
            {doses.length > 1 && (
              <fieldset>
                <legend>{t(language, "dose")}</legend>
                {doses.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={dose === option}
                    onClick={() => setDose(option)}
                  >
                    {t(language, `dose.${option}`)}
                  </button>
                ))}
              </fieldset>
            )}
            <button type="button" className="administer" onClick={runExperiment}>
              {t(language, "administer")}
            </button>
          </div>
        </section>

        <figure className="body-plate">
          <TestBody
            changes={done?.changes ?? []}
            adverseSystems={
              done?.effects.filter((e) => e.type === "adverse").map((e) => e.system) ?? []
            }
            shutDown={done?.bodyShutDown ?? false}
            label={(system) => t(language, `system.${system}`)}
            title={t(language, "test_body")}
          />
          <figcaption>
            <strong>{t(language, "test_body")}</strong>
            {t(language, "test_body_caption")}
          </figcaption>
        </figure>

        <section className="notebook">
          <button
            type="button"
            className="broti-toggle"
            aria-expanded={notesOpen}
            aria-controls="broti-note"
            aria-label={t(language, notesOpen ? "notes_hide" : "notes_show")}
            onClick={() => setNotesOpen(!notesOpen)}
          >
            <Broti growth={growthStage(game)} mood={brotiMood(done)} title="" />
          </button>
          <div className="note" id="broti-note" hidden={!notesOpen}>
            <Scanner result={result} plant={selected} language={language} mode={mode} />
          </div>
        </section>
      </main>

      <Encyclopedia plants={plants} game={game} language={language} mode={mode} />

      <footer className="colophon">
        <small>{t(language, "disclaimer")}</small>
        <button type="button" className="quiet" onClick={reset}>
          {t(language, "reset")}
        </button>
      </footer>
    </div>
  );
}
