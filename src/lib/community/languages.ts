/** The languages the builder community builds for.

    Source: the Eighth Schedule to the Constitution of India (22 languages,
    as amended by the 92nd Amendment, 2003), plus English, which most
    bubbles pair with an Indian language. Tags are BCP-47 primary subtags,
    the same form a `yazhi.bubble/v1` manifest declares in `languages` and
    `GET /api/bubbles?lang=` matches by prefix.

    `native` is each language's own name in its own script. These are
    listing terms, not UI copy: they render in every locale unchanged, and
    a native speaker of each language checks its own line (Aram rule 1 and
    the Tamil-style rule extend to every script here). Never letter-space
    any of them.

    Tamil is first because yazhi.dev is Tamil-first; the rest follow the
    Schedule's own alphabetical order. */

import type { BubbleVersion } from "@/lib/api/types";

export interface CommunityLanguage {
  /** BCP-47 primary subtag, e.g. "ta" */
  tag: string;
  /** English name */
  en: string;
  /** the language's own name, in its own script */
  native: string;
  /** writing direction of `native` */
  dir: "ltr" | "rtl";
  /** listed in the Eighth Schedule (false only for English) */
  scheduled: boolean;
}

export const COMMUNITY_LANGUAGES: readonly CommunityLanguage[] = [
  { tag: "ta", en: "Tamil", native: "தமிழ்", dir: "ltr", scheduled: true },
  { tag: "as", en: "Assamese", native: "অসমীয়া", dir: "ltr", scheduled: true },
  { tag: "bn", en: "Bengali", native: "বাংলা", dir: "ltr", scheduled: true },
  { tag: "brx", en: "Bodo", native: "बड़ो", dir: "ltr", scheduled: true },
  { tag: "doi", en: "Dogri", native: "डोगरी", dir: "ltr", scheduled: true },
  { tag: "gu", en: "Gujarati", native: "ગુજરાતી", dir: "ltr", scheduled: true },
  { tag: "hi", en: "Hindi", native: "हिन्दी", dir: "ltr", scheduled: true },
  { tag: "kn", en: "Kannada", native: "ಕನ್ನಡ", dir: "ltr", scheduled: true },
  { tag: "ks", en: "Kashmiri", native: "کٲشُر", dir: "rtl", scheduled: true },
  { tag: "kok", en: "Konkani", native: "कोंकणी", dir: "ltr", scheduled: true },
  { tag: "mai", en: "Maithili", native: "मैथिली", dir: "ltr", scheduled: true },
  { tag: "ml", en: "Malayalam", native: "മലയാളം", dir: "ltr", scheduled: true },
  { tag: "mni", en: "Manipuri", native: "ꯃꯤꯇꯩꯂꯣꯟ", dir: "ltr", scheduled: true },
  { tag: "mr", en: "Marathi", native: "मराठी", dir: "ltr", scheduled: true },
  { tag: "ne", en: "Nepali", native: "नेपाली", dir: "ltr", scheduled: true },
  { tag: "or", en: "Odia", native: "ଓଡ଼ିଆ", dir: "ltr", scheduled: true },
  { tag: "pa", en: "Punjabi", native: "ਪੰਜਾਬੀ", dir: "ltr", scheduled: true },
  { tag: "sa", en: "Sanskrit", native: "संस्कृतम्", dir: "ltr", scheduled: true },
  { tag: "sat", en: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ", dir: "ltr", scheduled: true },
  { tag: "sd", en: "Sindhi", native: "سنڌي", dir: "rtl", scheduled: true },
  { tag: "te", en: "Telugu", native: "తెలుగు", dir: "ltr", scheduled: true },
  { tag: "ur", en: "Urdu", native: "اردو", dir: "rtl", scheduled: true },
  { tag: "en", en: "English", native: "English", dir: "ltr", scheduled: false },
] as const;

const BY_TAG: Record<string, CommunityLanguage> = Object.fromEntries(
  COMMUNITY_LANGUAGES.map((l) => [l.tag, l])
);

/** The language for a BCP-47 tag ("ta-IN" → Tamil), or undefined. */
export function communityLanguage(tag: string | null | undefined): CommunityLanguage | undefined {
  if (!tag) return undefined;
  return BY_TAG[tag.toLowerCase().split("-")[0]];
}

/** A `?lang=` value accepted by the hub: a known tag, else undefined so the
    page shows every language rather than an empty filter nobody chose. */
export function hubLanguageFilter(raw: string | null | undefined): CommunityLanguage | undefined {
  return communityLanguage(raw?.trim());
}

/** The languages a registry version declares: v1 carries `languages`; a v0
    manifest has none, so it lists nothing rather than guessing. */
export function bubbleLanguages(version: Pick<BubbleVersion, "manifest">): string[] {
  const m = version.manifest;
  return m.schema === "yazhi.bubble/v1" ? m.languages : [];
}
