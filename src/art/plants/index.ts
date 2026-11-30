// Plant illustrations, one file per plant id (ginger.webp, garlic.webp...).
// Drop a file in this folder and the game picks it up on the next build.
// Art: see LICENSE-ART and SOURCES.md for where each image comes from.

const files = import.meta.glob<string>("./*.{webp,png,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
});

const byId = new Map<string, string>();
for (const [path, url] of Object.entries(files)) {
  const id = path.replace(/^\.\//, "").replace(/\.[a-z]+$/, "");
  byId.set(id, url);
}

/** URL of a plant's illustration, or undefined while it is still pending. */
export function plantArt(plantId: string): string | undefined {
  return byId.get(plantId);
}
