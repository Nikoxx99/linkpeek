import type { Lang } from "@/lib/site";
import { type Dictionary, en } from "./en";
import { es } from "./es";

export type { Dictionary };
export const dictionaries: Record<Lang, Dictionary> = { en, es };
