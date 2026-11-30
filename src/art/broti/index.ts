// Broti illustrations. `broti-0` to `broti-3` are the sprout stages;
// other files (broti-surprised, broti-worried, broti-happy) are expressions.
// Art: see LICENSE-ART and SOURCES.md.

const files = import.meta.glob<string>("./*.{webp,png,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
});

const byName = new Map<string, string>();
for (const [path, url] of Object.entries(files)) {
  byName.set(path.replace(/^\.\//, "").replace(/\.[a-z]+$/, ""), url);
}

export type BrotiMood = "surprised" | "worried" | "happy";

/**
 * Picks the best image available: the mood if it exists, otherwise the
 * sprout stage, otherwise the nearest earlier stage.
 */
export function brotiArt(growth: 0 | 1 | 2 | 3, mood?: BrotiMood): string | undefined {
  if (mood && byName.has(`broti-${mood}`)) return byName.get(`broti-${mood}`);
  for (let stage = growth; stage >= 0; stage -= 1) {
    const url = byName.get(`broti-${stage}`);
    if (url) return url;
  }
  return byName.get("broti-1");
}
