import { useState } from "react";
import { discoverableCount, plants } from "../engine/plants";
import type { Language, Mode } from "../engine/types";
import { detectLanguage, t } from "../locales";

// Placeholder screen. It proves the data pipeline works end to end:
// plant files -> bundle -> localized UI. The real lab replaces it.
export function App() {
  const [language, setLanguage] = useState<Language>(detectLanguage);
  const [mode, setMode] = useState<Mode>("adult");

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

      <h2>{t(language, "plants_heading")}</h2>
      <ul>
        {plants.map((plant) => (
          <li key={plant.id}>
            <strong>{plant.name[language]}</strong> (<em>{plant.scientific_name}</em>):{" "}
            {discoverableCount(plant)} {t(language, "to_discover")}
            <ul>
              {plant.effects.map((effect) => (
                <li key={effect.id}>{effect.texts[language][mode]}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <footer>
        <small>{t(language, "disclaimer")}</small>
      </footer>
    </main>
  );
}
