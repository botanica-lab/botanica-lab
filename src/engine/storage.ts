import { newGame, type GameState } from "./game";

const KEY = "botanica-lab:save";

function isGameState(value: unknown): value is GameState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<GameState>;
  if (candidate.version !== 1) return false;
  if (typeof candidate.discovered !== "object" || candidate.discovered === null) return false;
  return Object.values(candidate.discovered).every(
    (ids) => Array.isArray(ids) && ids.every((id) => typeof id === "string"),
  );
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

/** Returns a fresh game when the text is missing, corrupt or from another version. */
export function deserialize(text: string | null): GameState {
  if (!text) return newGame();
  try {
    const parsed: unknown = JSON.parse(text);
    return isGameState(parsed) ? parsed : newGame();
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
