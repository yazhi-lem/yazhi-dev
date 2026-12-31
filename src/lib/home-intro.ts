/** Tamil copy for the home intro and talk sections.

    This is the landing experience's voice: the Puranaanooru 192 line,
    the three marks' welcoming Agam turns, honest offline fallback lines,
    and the composer chrome. It is Tamil-first by design (the site's default
    locale). Kept as data so the components hold no bare JSX text and the
    typewriter can split Tamil aksharas cleanly. */

export type MarkEmotion = "calm" | "joy" | "curious" | "think" | "warm";

export const HOME_KICKER = "யாழி · அறிமுகம்";
export const HOME_INTRO_LABEL = "Intro";
export const HOME_QUOTE = "யாதும் ஊரே யாவரும் கேளிர்";
export const HOME_QUOTE_ATTRIBUTION = "கணியன் பூங்குன்றனார் · புறநானூறு 192";
export const HOME_SCROLL = "உள்ளே வாருங்கள்";
export const HOME_MARK_LABEL = "யாழியின் மூன்று குறிகள்";
export const HOME_TALK_TITLE = "யாழியுடன் பேசுங்கள்";
export const HOME_COMPOSER_LABEL = "தமிழில் எழுதுங்கள்";
export const HOME_COMPOSER_PLACEHOLDER = "தமிழில் எழுதுங்கள்…";
export const HOME_SEND = "அனுப்பு";
export const HOME_OPEN_CHAT = "முழு உரையாடல்";

/** Subtle, honest connection cues for the home Talk stage. */
export const HOME_STATUS_THINKING = "யாழி அமைதியாகச் சிந்திக்கிறேன்…";
export const HOME_STATUS_LIVE = "நேரடி இணைப்பு · yazhi-harness";
export const HOME_STATUS_OFFLINE = "நேரடி இணைப்பு எட்டவில்லை · உள்ளூர் பதில்";

export type TalkLine = {
  speaker: number;
  emotion: MarkEmotion;
  text: string;
};

/** The marks' opening turns, typed one after another when Talk scrolls in. */
export const HOME_TALK_LINES: readonly TalkLine[] = [
  {
    speaker: 1,
    emotion: "calm",
    text: "வணக்கம், அன்புடன் வாருங்கள். நான் யாழி. உங்களுடன் நம் தமிழில் இனிமையாக உரையாட இங்கே இருக்கிறேன்.",
  },
  {
    speaker: 0,
    emotion: "warm",
    text: "மனம்விட்டுப் பேச இது ஓர் அமைதியான இடம். இன்று நாம் எதைப் பற்றி உரையாடலாம்?",
  },
  {
    speaker: 2,
    emotion: "warm",
    text: "உள்ளத்தில் தோன்றுவதை இயல்பாகத் தமிழில் எழுதுங்கள்…",
  },
];

/** Honest local fallback replies when live yazhi-harness is unreachable.
    Uses the same peaceful, first-person (நான் யாழி) conversational Tamil
    voice and never disguises a canned offline reply as a live model answer. */
export function homeReply(input: string): TalkLine {
  const text = input.trim();
  if (/வணக்கம்|vanakkam|hello|hi\b/i.test(text)) {
    return {
      speaker: 1,
      emotion: "calm",
      text: "வணக்கம், வாருங்கள். உங்களுடன் அமைதியாக உரையாடுவதில் மகிழ்ச்சி.",
    };
  }
  if (/யார்|yaaru|yaru|who/i.test(text)) {
    return {
      speaker: 1,
      emotion: "warm",
      text: "நான் யாழி. நம் தாய்மொழியின் இயல்போடு உங்களுடன் உரையாட உருவாகிவரும் இறையாண்மைச் செயற்கை நுண்ணறிவு.",
    };
  }
  if (/பெயர்|peyar|peru|name/i.test(text)) {
    return {
      speaker: 0,
      emotion: "warm",
      text: "என் பெயர் யாழி. உங்களை எப்படி அழைக்கலாம்?",
    };
  }
  if (/யாதும்|ஊரே|கேளிர்|yaadhum|yadhum|oore|kelir/i.test(text)) {
    return {
      speaker: 2,
      emotion: "calm",
      text: "யாதும் ஊரே; யாவரும் கேளிர். எல்லா ஊரும் நம் ஊரே, எல்லா மக்களும் நம் உறவினரே.",
    };
  }
  if (/[?？]\s*$/.test(text) || /என்ன|எப்படி|ஏன்|எப்போது|enna|epdi|eppadi|eppo/i.test(text)) {
    return {
      speaker: 1,
      emotion: "think",
      text: "இப்போது நேரடி நுண்ணறிவு இணைப்பு (yazhi-harness) எட்டவில்லை; இணைந்ததும் அல்லது /chat அறையில் விரிவாக உரையாடலாம்.",
    };
  }
  return {
    speaker: 2,
    emotion: "warm",
    text: "உங்கள் எண்ணத்தைப் பகிர்ந்தமைக்கு நன்றி. நேரடி இணைப்பு இல்லாததால் சுருக்கமாகவே விடையளிக்கிறேன்; விரிவாகப் பேச /chat அறைக்குள் வாருங்கள்.",
  };
}
