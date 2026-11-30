import type { ExperimentResult } from "../engine/game";
import type { Language, Mode } from "../engine/types";
import { t } from "../locales";

interface Props {
  result: ExperimentResult | null;
  language: Language;
  mode: Mode;
}

export function Scanner({ result, language, mode }: Props) {
  return (
    <section aria-live="polite">
      <h2>{t(language, "scanner_heading")}</h2>
      {(!result || !result.ok) && <p>{t(language, "scanner_idle")}</p>}
      {result?.ok && (
        <>
          {result.effects.length === 0 && result.myths.length === 0 && (
            <p>{t(language, "scanner_nothing")}</p>
          )}
          <ul>
            {result.effects.map((effect) => (
              <li key={effect.id}>
                {result.newlyDiscovered.includes(effect.id) && (
                  <strong>{t(language, "new_entry")}: </strong>
                )}
                {t(language, `system.${effect.system}`)} {effect.direction === "up" ? "▲" : "▼"}
                {effect.magnitude}. {effect.texts[language][mode]}{" "}
                <small>
                  ({t(language, `evidence.${effect.evidence}`)}.{" "}
                  {t(language, "studied_as_label")}:{" "}
                  {t(language, `studied_as.${effect.studied_as}`)})
                </small>
              </li>
            ))}
            {result.myths.map((myth) => (
              <li key={myth.id}>
                <strong>
                  {t(language, "new_entry")}, {t(language, "myth_label")}:{" "}
                </strong>
                «{myth.claim[language]}». {myth.texts[language][mode]}{" "}
                <small>({t(language, `evidence.${myth.evidence}`)})</small>
              </li>
            ))}
          </ul>
          {result.bodyShutDown && <p role="alert">{t(language, "scanner_shutdown")}</p>}
          {result.newTools.map((tool) => (
            <p key={tool}>
              <strong>
                {t(language, "tool_unlocked")} {t(language, `tool.${tool}`)}
              </strong>
            </p>
          ))}
        </>
      )}
    </section>
  );
}
