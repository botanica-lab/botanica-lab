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
