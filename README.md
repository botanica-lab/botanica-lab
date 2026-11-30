# BOTanica: The Plant Lab

*Leé esto en español: [README.es.md](README.es.md)*

An open-source browser game about what plants do to the human body.

You play as **Broti**, a small botanist robot with a sprout growing on its head. Broti cannot eat or feel, so it feeds each plant to a **test body** that reacts like a human one, scans what changes, and records the finding in an encyclopedia. Every discovery unlocks the next plant or a new tool, such as the teapot for infusions.

> **BOTanica is an educational game. It is not medical advice.** Talk to a health professional before using any plant for medicinal purposes.

## Status

Early development. There is no playable game yet: the repository holds the data format, the first plant file and a plain lab screen where the discovery loop already works.

## How it works

- **Real species, sourced data.** Every effect links to a public health source and carries an evidence level: `established`, `limited`, `traditional` or `not_demonstrated`.
- **Myths count too.** Testing a popular use that the evidence does not support unlocks an encyclopedia entry saying so.
- **No real doses.** The game uses abstract doses (low, normal, high) and never gives quantities or preparation instructions.
- **Two modes.** Adult and child modes share the same data and tell it differently.
- **Two languages.** Spanish and English from day one.

## Repository layout

```
data/
  plants/     one JSON file per species
  schema/     plant.schema.json, the format every plant file must follow
src/
  engine/     game logic, no UI
  ui/         React components
  locales/    interface texts, one file per language
scripts/      validate-plants.mjs
public/art/   illustrations
```

## Run it locally

You need Node.js 22 or newer.

```
npm install
npm run dev        # start the game at http://localhost:5173
npm run validate   # check every plant file against the schema
npm test           # run the engine tests
npm run build      # type-check and build for production
```

## Contributing

The easiest way to help is to add a plant or correct a fact. See [CONTRIBUTING.md](CONTRIBUTING.md).

Everything in this repository is written in English: code, comments, JSON keys, commits, issues and pull requests. Spanish appears only in `README.es.md` and in the translated game texts.

## Licenses

| Part | License | File |
| --- | --- | --- |
| Code (`src/`, except `src/art/`) | MIT | [LICENSE](LICENSE) |
| Plant data (`data/`) | CC BY-SA 4.0 | [LICENSE-DATA](LICENSE-DATA) |
| Art and the Broti character (`public/art/`, `src/art/`) | CC BY-NC-SA 4.0 | [LICENSE-ART](LICENSE-ART) |

The name and logo are not covered by these licenses.
