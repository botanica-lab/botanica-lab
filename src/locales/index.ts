import type { Language } from "../engine/types";
import en from "./en.json";
import es from "./es.json";

export type UiKey = keyof typeof en;

// Typing `es` against `en` makes a missing Spanish key a compile error.
const tables: Record<Language, Record<UiKey, string>> = { en, es };

export function t(language: Language, key: UiKey): string {
  return tables[language][key];
}

export function detectLanguage(): Language {
  return navigator.language.toLowerCase().startsWith("es") ? "es" : "en";
}
