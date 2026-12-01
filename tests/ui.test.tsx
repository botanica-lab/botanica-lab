import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { administer, newGame } from "../src/engine/game";
import { Encyclopedia } from "../src/ui/Encyclopedia";
import { Scanner } from "../src/ui/Scanner";
import { plants } from "./helpers";

// Smoke tests: the screens render in both languages and modes without throwing.
describe("screens", () => {
  const result = administer(newGame(), plants, "yerba-mate", "infusion", "normal");

  for (const language of ["es", "en"] as const) {
    for (const mode of ["adult", "child"] as const) {
      it(`render in ${language}/${mode}`, () => {
        const scanner = renderToString(<Scanner result={result} language={language} mode={mode} />);
        expect(scanner).toContain(plants.find((p) => p.id === "yerba-mate")!.effects[0].texts[language][mode].slice(0, 12));

        const game = result.ok ? result.state : newGame();
        const book = renderToString(
          <Encyclopedia plants={plants} game={game} language={language} mode={mode} />,
        );
        expect(book).toContain("Ilex paraguariensis");
        expect(book).not.toContain("Aloe vera");
      });
    }
  }
});

describe("the scanner's caution line", () => {
  const licorice = plants.find((plant) => plant.id === "licorice")!;
  const coca = plants.find((plant) => plant.id === "coca")!;
  const state = newGame();
  for (const plant of plants) state.discovered[plant.id] = [plant.effects[0].id];

  it("lists the plant's cautions in one sentence", () => {
    const result = administer(state, plants, "licorice", "infusion", "normal");
    const html = renderToString(
      <Scanner result={result} plant={licorice} language="es" mode="adult" />,
    );
    expect(html).toContain("presión alta, enfermedad del corazón o del riñón y embarazo");
  });

  it("leaves out notices about the plant itself", () => {
    const result = administer(state, plants, "coca", "infusion", "normal");
    const html = renderToString(<Scanner result={result} plant={coca} language="es" mode="adult" />);
    expect(html).toContain("uso prolongado y uso repetido");
    expect(html).not.toContain("situación legal");
  });

  it("stays out before any experiment", () => {
    const html = renderToString(<Scanner result={null} plant={licorice} language="es" mode="adult" />);
    expect(html).not.toContain("Precaución en caso de");
  });
});
