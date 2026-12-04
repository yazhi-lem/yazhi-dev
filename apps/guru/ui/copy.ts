/** Every string the Guru shell itself says, in each language the app
    speaks. Screens keep their own copy beside them; this file is only what
    the shell and the shared controls need. Tamil and English are never set
    side by side — the person picks one in the header. */
import type { Bi } from "@yazhi/workspace/types";

export const SHELL = {
  skip: { ta: "உள்ளடக்கத்துக்குச் செல்", en: "Skip to content" },
  app: { ta: "குரு", en: "Guru" },
  primary: { ta: "முதன்மை", en: "Primary" },
  language: { ta: "மொழி", en: "Language" },
  languageTa: { ta: "தமிழ்", en: "Tamil" },
  languageEn: { ta: "ஆங்கிலம்", en: "English" },
  views: { ta: "பார்வைகள்", en: "Views" },
  theme: { ta: "தோற்றம்", en: "Look" },
  day: { ta: "பகல்", en: "Day" },
  night: { ta: "இரவு", en: "Night" },
  account: { ta: "உங்கள் கணக்கு", en: "Your account" },
  back: { ta: "பின்செல்", en: "Back" },
  close: { ta: "மூடு", en: "Close" },
  loading: { ta: "தேடுகிறது…", en: "Searching…" },
  send: { ta: "அனுப்பு", en: "Send" },
  ask: { ta: "கேள்", en: "Ask" },
  open: { ta: "திற", en: "Open" },
  backTo: (b: Bi) => b,
} satisfies Record<string, Bi | ((b: Bi) => Bi)>;
