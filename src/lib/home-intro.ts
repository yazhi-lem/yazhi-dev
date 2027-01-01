/** Tamil copy for the home intro and talk sections.

    This is the landing experience's voice: the Puranaanooru 192 line,
    the three marks' answers and the composer chrome. It is Tamil-first by
    design (the site's default locale), and every line is a draft until a
    native speaker signs it off. Kept as data so the components hold no
    bare JSX text and the typewriter can split graphemes cleanly. */

export type MarkEmotion = "calm" | "joy" | "curious" | "think" | "warm";

export const HOME_KICKER = "யாழி · அறிமுகம் · தொடக்கம்";
export const HOME_INTRO_LABEL = "Intro";
export const HOME_QUOTE = "யாதும் ஊரே யாவரும் கேளிர்";
export const HOME_QUOTE_ATTRIBUTION = "கணியன் பூங்குன்றனார் · புறநானூறு 192";
export const HOME_SCROLL = "யாழி ஆரம்பம்";
export const HOME_MARK_LABEL = "யாழியின் மூன்று குறிகள்";
export const HOME_TALK_TITLE = "யாழியுடன் பேசுங்கள்";
export const HOME_COMPOSER_LABEL = "தமிழில் எழுதுங்கள்";
export const HOME_COMPOSER_PLACEHOLDER = "தமிழ், தமிங்கிலம், ஆங்கிலம் — எதிலும் வினவுங்கள்…";
export const HOME_SEND = "அனுப்பு";
export const HOME_OPEN_CHAT = "முழு உரையாடல்";

export type TalkLine = {
  speaker: number;
  emotion: MarkEmotion;
  text: string;
};

/** The marks' opening turns, typed one after another when Talk scrolls in. */
export const HOME_TALK_LINES: readonly TalkLine[] = [
  { speaker: 1, emotion: "joy", text: "வணக்கம்! இது யாழி — நம் தாய்மொழிக்கான செயற்கை நுண்ணறிவு." },
  { speaker: 0, emotion: "curious", text: "தமிழ், இலக்கியம், எங்கள் படைப்புகள் — எதைப் பற்றிப் பேசலாம்?" },
  { speaker: 2, emotion: "warm", text: "உங்கள் கேள்வியைத் தமிழில் எழுதுங்கள்..." },
];

/** A small local reply script for the intro composer. It is a welcome
    exchange, not a model answer: deeper questions belong in /chat. */
export function homeReply(input: string): TalkLine {
  const text = input.trim();
  if (/வணக்கம்|hello|hi\b/i.test(text)) {
    return { speaker: 1, emotion: "joy", text: "வணக்கம்! யாழி உங்களை வரவேற்கிறது." };
  }
  if (/யார்|who/i.test(text)) {
    return { speaker: 1, emotion: "curious", text: "நாங்கள் யாழி — தமிழுக்கான இறையாண்மைச் செயற்கை நுண்ணறிவு." };
  }
  if (/பெயர்|name/i.test(text)) {
    return { speaker: 0, emotion: "warm", text: "எங்கள் பெயர் யாழி. உங்கள் பெயர் என்ன?" };
  }
  if (/யாதும்|ஊரே|கேளிர்/.test(text)) {
    return { speaker: 2, emotion: "joy", text: "யாதும் ஊரே; யாவரும் கேளிர் — எல்லா ஊரும் நம் ஊர், எல்லாரும் நம் உறவினர்." };
  }
  if (/[?？]\s*$/.test(text) || /என்ன|எப்படி|ஏன்|எப்போது/.test(text)) {
    return { speaker: 1, emotion: "think", text: "இது அறிமுகத் திரை. ஆழமான உரையாடலுக்கு /chat அறைக்குள் வாருங்கள்." };
  }
  return { speaker: 2, emotion: "warm", text: "உங்கள் சொல் கேட்டதில் மகிழ்ச்சி. மேலும் பேச /chat அறைக்குள் வாருங்கள்." };
}
