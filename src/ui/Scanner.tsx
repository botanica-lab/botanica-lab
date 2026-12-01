import type { ExperimentResult } from "../engine/game";
import type { Language, Mode, Plant } from "../engine/types";
import { t } from "../locales";
import { cautionSummary, companionName, partNames } from "./facts";

interface Props {
  result: ExperimentResult | null;
  /** The plant that was tested, so each note can say which part acted. */
  plant?: Plant;
  /** Every plant, to name a companion that is itself a plant. */
  plants?: Plant[];
  /** True while the encyclopedia is still empty: Broti introduces the lab. */
  firstVisit?: boolean;
  language: Language;
  mode: Mode;
}

/** Broti's notes: what the scanner saw in the last experiment. */
export function Scanner({
  result,
  plant,
  plants = [],
  firstVisit = false,
  language,
  mode,
}: Props) {
  const done = result?.ok ? result : null;
  const empty = done && done.effects.length === 0 && done.myths.length === 0;
  const mix = done?.mix ?? null;
  const mixedWith = mix ? companionName(language, mix.companion, plants) : "";
  const cautions = done && plant ? cautionSummary(language, plant) : "";

  return (
    <div className="scanner" aria-live="polite">
      <h2>{t(language, "scanner_heading")}</h2>
      {cautions !== "" && (
        <p className="caution-summary">
          {t(language, "caution_summary")}: {cautions}. {t(language, "caution_summary_more")}
        </p>
      )}
      {!done && firstVisit && (
        <>
          <p>{t(language, `intro_${mode}_1`)}</p>
          <p>{t(language, `intro_${mode}_2`)}</p>
          <p>{t(language, `intro_${mode}_3`)}</p>
        </>
      )}
      {!done && !firstVisit && (
        <>
          <p>{t(language, "broti_greeting")}</p>
          <p className="hint">{t(language, "scanner_idle")}</p>
        </>
      )}
      {/* The mixer answers the question the player just asked, so it goes first. */}
      {mix && (
        <div className={`mix${mix.interaction?.outcome === "adds_risk" ? " is-adverse" : ""}`}>
          {mix.isNew && <span className="stamp">{t(language, "new_entry")}</span>}
          <h3>
            {t(language, "interaction_label")}: {plant?.name[language]} + {mixedWith}
          </h3>
          {mix.interaction ? (
            <>
              <p>{mix.interaction.texts[language][mode]}</p>
              <p className="provenance">{t(language, `outcome.${mix.interaction.outcome}`)}.</p>
            </>
          ) : (
            <p>{t(language, "interaction_none").replace("{companion}", mixedWith)}</p>
          )}
        </div>
      )}
      {empty && !mix && <p>{t(language, "scanner_nothing")}</p>}
      {done && !empty && (
        <ul className="notes">
          {done.effects.map((effect) => (
            <li key={effect.id} className={effect.type === "adverse" ? "is-adverse" : undefined}>
              {done.newlyDiscovered.includes(effect.id) && (
                <span className="stamp">{t(language, "new_entry")}</span>
              )}
              <p>{effect.texts[language][mode]}</p>
              <p className="provenance">
                {t(language, `system.${effect.system}`)} {effect.direction === "up" ? "▲" : "▼"}{" "}
                {effect.magnitude}. {t(language, `evidence.${effect.evidence}`)}.{" "}
                {effect.studied_as === "not_specified"
                  ? t(language, "studied_as_unknown")
                  : `${t(language, "studied_as_label")} ${t(language, `studied_as.${effect.studied_as}`)}.`}
                {(effect.part || plant) && (
                  <>
                    {" "}
                    {t(language, "part_label")}:{" "}
                    {partNames(language, effect.part ? [effect.part] : plant!.parts_used)}.
                  </>
                )}
              </p>
            </li>
          ))}
          {done.myths.map((myth) => (
            <li key={myth.id} className="is-myth">
              <span className="stamp">{t(language, "myth_label")}</span>
              <p className="claim">«{myth.claim[language]}»</p>
              <p>{myth.texts[language][mode]}</p>
              <p className="provenance">{t(language, `evidence.${myth.evidence}`)}.</p>
            </li>
          ))}
        </ul>
      )}
      {done?.bodyShutDown && (
        <p role="alert" className="alert">
          {t(language, "scanner_shutdown")}
        </p>
      )}
      {done?.newTools.map((tool) => (
        <p key={tool} className="unlock">
          {t(language, "tool_unlocked")} <strong>{t(language, `tool.${tool}`)}</strong>
        </p>
      ))}
    </div>
  );
}
