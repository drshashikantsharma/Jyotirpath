import { en, type Dict } from "./en";
import { hi } from "./hi";

export type Locale = "en" | "hi";
export const LOCALES: Locale[] = ["en", "hi"];
export const dicts: Record<Locale, Dict> = { en, hi };
export const isLocale = (v: unknown): v is Locale => v === "en" || v === "hi";
export const term = (t: Dict, s: string) => t.terms[s] ?? s;
export type { Dict };
