import { useRef } from "react";
import { plantArt } from "../art/plants";
import type { Language, Plant } from "../engine/types";
import { t } from "../locales";

interface Props {
  plant: Plant;
  language: Language;
}

/** The plant's illustration, or an empty vignette while it is pending. */
export function SpecimenArt({ plant, language }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const url = plantArt(plant.id);

  if (!url) {
    return (
      <div className="vignette">
        <span>{t(language, "figure_pending")}</span>
      </div>
    );
  }

  const alt = `${plant.name[language]} (${plant.scientific_name})`;
  return (
    <>
      <button
        type="button"
        className="specimen-art"
        aria-label={`${t(language, "enlarge_plate")}: ${plant.name[language]}`}
        onClick={() => dialog.current?.showModal()}
      >
        <img src={url} alt={alt} />
      </button>
      <dialog
        ref={dialog}
        className="plate-viewer"
        onClick={(event) => {
          // A click on the backdrop (the dialog itself) closes the viewer.
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        <img src={url} alt={alt} />
        <form method="dialog">
          <button type="submit">{t(language, "close")}</button>
        </form>
      </dialog>
    </>
  );
}
