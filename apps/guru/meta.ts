import type { WorkspaceMeta } from "@yazhi/workspace/types";

/** The screens /guru serves. Home is the base route; every other view is
    its own route under /guru. */
export type GuruView = "home" | "ask" | "books" | "practice" | "glossary" | "settings";

/** Guru · குரு — the institute's own notebook. One notebook of approved
    sources, cited answers that open the page they came from, practice from
    the same pages, and a device-only record of what the aspirant has read
    and answered. Plain data: safe for server components and routes. */
export const GURU_META: WorkspaceMeta = {
  id: "guru",
  name: "Guru",
  taName: "குரு",
  tagline: {
    ta: "நிறுவனத்தின் சொந்தக் குறிப்பேடு — ஒவ்வொரு பதிலும் அதன் பக்கத்துடன்",
    en: "The institute's own notebook — every answer points to its page",
  },
  tinai: "mullai",
  runtime: "device",
  languages: ["ta", "en"],
  base: "/guru",
  owner: "Jai Prakash",
  status: {
    ta: "பயிற்சித் தொகுதி 1 · குரூப் IV வரலாறு, அரசியல்",
    en: "Pilot batch 1 · Group IV history and polity",
  },
  pilot: { ta: "உள்ளூர் தொகுதி · 8 வாரப் பயிற்சி", en: "Local batch · 8-week pilot" },
  agents: ["Note agent", "Vaathi"],
  views: [
    {
      id: "home",
      icon: "ask",
      label: { ta: "முகப்பு", en: "Home" },
      purpose: {
        ta: "இன்று என்ன படிக்க வேண்டும், எங்கே நிறுத்தினீர்கள் — ஒரு கேள்வியில் தொடங்குங்கள்.",
        en: "What to study today, and where you stopped — start with one question.",
      },
      layout: { main: ["guru.app"], aside: [] },
    },
    {
      id: "ask",
      icon: "ask",
      label: { ta: "கேள்", en: "Ask" },
      purpose: {
        ta: "பதில் இந்தக் குறிப்பேட்டின் பக்கங்களிலிருந்து மட்டும்; ஒவ்வொரு வாக்கியமும் அதன் பக்கத்தைச் சுட்டும்.",
        en: "Answers come only from this notebook's pages, and every sentence points to the one it came from.",
      },
      layout: { main: ["guru.app"], aside: [] },
    },
    {
      id: "books",
      icon: "book",
      label: { ta: "குருநூல்கள்", en: "GuruBooks" },
      purpose: {
        ta: "உங்கள் புத்தகங்கள், அத்தியாயங்கள், பக்கங்கள் — படித்த இடத்திலிருந்து தொடருங்கள்.",
        en: "Your books, chapters and pages — pick up where you stopped reading.",
      },
      layout: { main: ["guru.app"], aside: [] },
    },
    {
      id: "practice",
      icon: "practice",
      label: { ta: "பயிற்சி", en: "Practice" },
      purpose: {
        ta: "விரைவுத் தேர்வு, பழைய வினாத்தாள், ஒரே பாடம் மூன்று ஆழங்களில் — தவறுக்கு விளக்கத்துடன்.",
        en: "A quick quiz, a past paper and one lesson at three depths — with an explanation for every mistake.",
      },
      layout: { main: ["guru.app"], aside: [] },
    },
    {
      id: "glossary",
      icon: "list",
      label: { ta: "சொற்கள்", en: "Glossary" },
      purpose: {
        ta: "உங்கள் நூல்களில் வரும் சொற்கள், அவற்றின் பொருளும் பக்கமும்.",
        en: "The terms in your books, with what they mean and the page they are on.",
      },
      layout: { main: ["guru.app"], aside: [] },
    },
    {
      id: "settings",
      icon: "sliders",
      label: { ta: "அமைப்புகள்", en: "Settings" },
      purpose: {
        ta: "தேர்வு நிலை, புத்தகங்கள், மொழி, தோற்றம் — உங்கள் கைகளில்.",
        en: "Exam tier, books, language and look — all yours to set.",
      },
      layout: { main: ["guru.app"], aside: [] },
    },
  ],
  workflows: [
    {
      id: "daily",
      title: { ta: "தினசரிப் பயிற்சி", en: "Daily practice" },
      who: { ta: "தேர்வர்", en: "Aspirant" },
      summary: { ta: "ஒரு கேள்வி, ஒரு திருத்தம், ஒரு தேர்வு, அடுத்த பாடம்.", en: "One question, one correction, one quiz, the next lesson." },
      length: "20 min",
      steps: [
        { id: "ask", view: "home", title: { ta: "ஒரு கேள்வி கேளுங்கள்", en: "Ask one question" }, hint: { ta: "சந்தேகத்தை எழுதுங்கள்; பக்கத்துடன் பதில் வரும்.", en: "Type what is unclear; the answer arrives with its page." } },
        { id: "cite", view: "ask", title: { ta: "மூலப் பக்கத்தைத் திறவுங்கள்", en: "Open the cited page" }, hint: { ta: "பதிலின் கீழ் உள்ள பக்கக் குறியை அழுத்துங்கள்.", en: "Press the page chip under the answer." } },
        { id: "quiz", view: "practice", title: { ta: "விரைவுத் தேர்வு எழுதுங்கள்", en: "Take the quick quiz" }, hint: { ta: "தவறுக்கான விளக்கத்தைப் படியுங்கள்.", en: "Read why the wrong one was wrong." } },
        { id: "revisit", view: "books", title: { ta: "பலவீனமான பக்கத்துக்குத் திரும்புங்கள்", en: "Return to the weak page" }, hint: { ta: "முடிவுப் பக்கத்திலிருந்து நேரடியாக.", en: "Straight from the result screen." } },
      ],
    },
    {
      id: "revise",
      title: { ta: "அலகு திருத்தம்", en: "Revise a unit" },
      who: { ta: "தேர்வர்", en: "Aspirant" },
      summary: { ta: "படி, சுருக்கு, வினா — ஒரே பாடம் மூன்று ஆழங்களில்.", en: "Read, summarise, answer — one lesson at three depths." },
      length: "30 min",
      steps: [
        { id: "read", view: "books", title: { ta: "பக்கத்தைப் படியுங்கள்", en: "Read the page" }, hint: { ta: "இரவுத் தோற்றத்தில் நீண்ட வாசிப்புக்கு வசதி.", en: "The night look is easier for long reading." } },
        { id: "summary", view: "practice", title: { ta: "சுருக்கத்தைப் பாருங்கள்", en: "Open the summary" }, hint: { ta: "குரூப் IV, II/IIA, I — மூன்று ஆழங்கள்.", en: "Group IV, II/IIA and I — three depths." } },
        { id: "paper", view: "practice", title: { ta: "பழைய வினாவுக்கு விடை எழுதுங்கள்", en: "Answer a past question" }, hint: { ta: "எழுதிய பின் குறிப்புகளின் வரைவுடன் ஒப்பிடுங்கள்.", en: "Then compare with the outline from your notes." } },
      ],
    },
  ],
};

export const GURU_VIEWS = GURU_META.views.map((v) => v.id) as GuruView[];
