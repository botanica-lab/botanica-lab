import { useEffect, useState } from "react";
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
import { Scanner } from "./Scanner";

// Plain, unstyled lab screen. It makes the whole loop playable so the rules
// can be tuned before any art exists.
export function App() {
  const [language, setLanguage] = useState<Language>(detectLanguage);
  const [mode, setMode] = useState<Mode>("adult");
  const [game, setGame] = useState<GameState>(loadGame);
  const [plantId, setPlantId] = useState(plants[0]?.id ?? "");
  const [preparation, setPreparation] = useState<Preparation>("infusion");
  const [dose, setDose] = useState<Dose>("normal");
  const [result, setResult] = useState<ExperimentResult | null>(null);

  useEffect(() => saveGame(game), [game]);

  const openPlants = unlockedPlants(plants, game);
  const preparations = availablePreparations(game);
  const doses = availableDoses(game);

  function runExperiment() {
    const outcome = administer(game, plants, plantId, preparation, dose);
    setResult(outcome);
    if (outcome.ok) setGame(outcome.state);
  }

  function reset() {
    if (!globalThis.confirm?.(t(language, "reset_confirm"))) return;
    setGame(newGame());
    setResult(null);
    setPlantId(plants[0]?.id ?? "");
  }

  return (
    <main lang={language}>
      <h1>{t(language, "title")}</h1>
      <p>{t(language, "broti_greeting")}</p>

      <label>
        {t(language, "language")}{" "}
        <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
          <option value="es">Español</option>
          <option value="en">English</option>
        </select>
      </label>{" "}
      <label>
        {t(language, "mode")}{" "}
        <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
          <option value="adult">{t(language, "mode_adult")}</option>
          <option value="child">{t(language, "mode_child")}</option>
        </select>
      </label>

      <section>
        <h2>{t(language, "lab_heading")}</h2>
        <label>
          {t(language, "plant")}{" "}
          <select value={plantId} onChange={(e) => setPlantId(e.target.value)}>
            {openPlants.map((plant) => {
              const { found, total } = progress(plant, game);
              return (
                <option key={plant.id} value={plant.id}>
                  {plant.name[language]} ({found}/{total})
                </option>
              );
            })}
          </select>
        </label>{" "}
        <label>
          {t(language, "preparation")}{" "}
          <select
            value={preparation}
            onChange={(e) => setPreparation(e.target.value as Preparation)}
          >
            {preparations.map((option) => (
              <option key={option} value={option}>
                {t(language, `preparation.${option}`)}
              </option>
            ))}
          </select>
        </label>{" "}
        {doses.length > 1 && (
          <label>
            {t(language, "dose")}{" "}
            <select value={dose} onChange={(e) => setDose(e.target.value as Dose)}>
              {doses.map((option) => (
                <option key={option} value={option}>
                  {t(language, `dose.${option}`)}
                </option>
              ))}
            </select>
          </label>
        )}{" "}
        <button type="button" onClick={runExperiment}>
          {t(language, "administer")}
        </button>
      </section>

      <Scanner result={result} language={language} mode={mode} />
      <Encyclopedia plants={plants} game={game} language={language} mode={mode} />

      <footer>
        <p>
          <button type="button" onClick={reset}>
            {t(language, "reset")}
          </button>
        </p>
        <small>{t(language, "disclaimer")}</small>
      </footer>
    </main>
  );
}
