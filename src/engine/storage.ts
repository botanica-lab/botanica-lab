import { newGame, type GameState } from "./game";

const KEY = "botanica-lab:save";

function isIdTable(value: unknown): value is Record<string, string[]> {
  if (typeof value !== "object" || value === null) return false;
  return Object.values(value).every(
    (ids) => Array.isArray(ids) && ids.every((id) => typeof id === "string"),
  );
}

/** Saves made before the mixer existed have no `interactions` table. */
type SavedGame = Omit<GameState, "interactions"> & Partial<Pick<GameState, "interactions">>;

function isSavedGame(value: unknown): value is SavedGame {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<GameState>;
  if (candidate.version !== 1) return false;
  if (!isIdTable(candidate.discovered)) return false;
  return candidate.interactions === undefined || isIdTable(candidate.interactions);
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

/** Returns a fresh game when the text is missing, corrupt or from another version. */
export function deserialize(text: string | null): GameState {
  if (!text) return newGame();
  try {
    const parsed: unknown = JSON.parse(text);
    if (!isSavedGame(parsed)) return newGame();
    // Copy field by field: a save may carry tables from features that were removed.
    return {
      version: 1,
      discovered: parsed.discovered,
      interactions: parsed.interactions ?? {},
    };
  } catch {
    return newGame();
  }
}

// Browser storage can be unavailable or throw (private mode, quota), so both
// calls fail soft: the game keeps running without a save.

export function loadGame(): GameState {
  try {
    return deserialize(globalThis.localStorage?.getItem(KEY) ?? null);
  } catch {
    return newGame();
  }
}

export function saveGame(state: GameState): void {
  try {
    globalThis.localStorage?.setItem(KEY, serialize(state));
  } catch {
    // Nothing to do: progress stays in memory for this session.
  }
}
