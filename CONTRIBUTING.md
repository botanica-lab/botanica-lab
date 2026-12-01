# Contributing to BOTanica

Thanks for helping. BOTanica teaches about health, so a wrong fact is a serious bug. These rules apply to every contribution.

## Language

Write everything in English: code, comments, identifiers, file names, JSON keys and ids, commit messages, issues and pull requests. Spanish belongs only in `README.es.md` and in the `es` entries of game texts.

## Add a plant

1. Copy `data/plants/ginger.json` to `data/plants/<id>.json`. The `id` is the English common name in kebab-case and must match the file name.
2. Fill in every field described in `data/schema/plant.schema.json`.
3. Give each effect, myth, interaction and caution at least one link in `sources`.
4. Write every player-facing text in both `es` and `en`, each with an `adult` and a `child` version.
5. Run `npm run validate` and fix anything it reports. The same check runs on every pull request.
6. In the pull request, quote the sentence from each source that supports each claim.

## Correct a fact

Open an issue or pull request that names the plant, the field, what is wrong, and a link to an accepted source that shows it.

## Accepted sources

- Public health bodies: NCCIH, MedlinePlus, EMA and WHO herbal monographs, ANMAT.
- Other NIH references: the Office of Dietary Supplements fact sheets, LiverTox for liver injury, LactMed for breastfeeding.
- Official pharmacopoeias and their herbal formularies, such as the Farmacopea Argentina and the Farmacopeia Brasileira.
- Poison control centers, for toxic and psychoactive plants.
- Systematic reviews and clinical practice guidelines.

An EMA monograph says whether a use is well established or traditional. Use `established` for the first and `traditional` for the second.

Not accepted: blogs, supplement shops, "natural medicine" sites, or a single small study.

## Content rules

- **No source, no entry.** The schema rejects effects and myths without one.
- **Pick the evidence level the source supports.** `established`, `limited`, `traditional` or `not_demonstrated`. When in doubt, pick the weaker one.
- **No real doses.** Use the abstract `low`, `normal` and `high`. Never write quantities, frequencies or preparation instructions that work outside the game.
- **No cure claims.** Write "may ease" or "is associated with", never "cures" or "treats".
- **Flag game values.** If onset, duration or the dose trigger does not come from the source, say so in the `notes` field.
- **Do not copy text from sources.** Summarize in your own words.

## Licenses

By contributing you agree that your work is released under the license of the folder it lands in: MIT for code, CC BY-SA 4.0 for data, CC BY-NC-SA 4.0 for art. See the README.
