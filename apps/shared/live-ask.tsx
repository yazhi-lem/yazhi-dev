"use client";
/** The live path for a workspace Ask screen (Guru, Nyaya).

    Signed in to Circle → the question goes to yazhi-api through /api/chat as
    that person (src/lib/chat/ask.ts). Signed out → the screen keeps its
    sample answers and says so, with a sign-in button. The screen decides
    nothing about credentials: the server forwards the Circle session, and a
    lapsed one comes back as `sign-in`.

    Tamil and Telugu copy here is a DRAFT pending native-speaker review. */
import { useState, type ReactNode } from "react";
import { CircleDialog } from "@/components/circle/CircleDialog";
import { useCircleSession } from "@/components/circle/CircleProvider";
import { askAgent, type AskOutcome } from "@/lib/chat/ask";
import type { UiLang } from "./types";
import "./app.css";

export type AskMode = "checking" | "live" | "sample";

type Copy = { ta: string; en: string; te: string };

const pick = (copy: Copy, lang: UiLang) => copy[lang];

export const LIVE_COPY = {
  sampleTitle: { ta: "மாதிரிப் பதில்கள்", en: "Sample answers", te: "నమూనా సమాధానాలు" },
  sampleBody: {
    ta: "நேரடியாகக் கேட்க வட்டத்தில் உள்நுழையுங்கள். அப்போது உங்கள் கேள்வி உங்கள் கணக்கின் வழியாக யாழிக்குச் செல்லும்.",
    en: "Sign in to Circle to ask live. Your question then goes to Yazhi under your own account.",
    te: "నేరుగా అడగడానికి Circleలో సైన్ ఇన్ చేయండి. అప్పుడు మీ ప్రశ్న మీ ఖాతా ద్వారా Yazhiకి వెళ్తుంది.",
  },
  liveTitle: { ta: "நேரடிப் பதில்கள்", en: "Live answers", te: "ప్రత్యక్ష సమాధానాలు" },
  liveBody: {
    ta: "உங்கள் கேள்வி உங்கள் வட்டக் கணக்கின் வழியாக யாழிக்குச் செல்கிறது.",
    en: "Your question goes to Yazhi under your Circle account.",
    te: "మీ ప్రశ్న మీ Circle ఖాతా ద్వారా Yazhiకి వెళ్తుంది.",
  },
  signIn: { ta: "உள்நுழைக", en: "Sign in", te: "సైన్ ఇన్" },
  noAnswer: { ta: "பதில் வரவில்லை", en: "No answer came back", te: "సమాధానం రాలేదు" },
  signInAgain: {
    ta: "உங்கள் அமர்வு முடிந்துவிட்டது. மீண்டும் உள்நுழைந்து கேளுங்கள்.",
    en: "Your session has ended. Sign in again to ask.",
    te: "మీ సెషన్ ముగిసింది. అడగడానికి మళ్ళీ సైన్ ఇన్ చేయండి.",
  },
} satisfies Record<string, Copy>;

/** Which mode the Ask screen is in, the live call, and the sign-in dialog.

    Render `dialog` once in the screen; call `signIn()` from any button. */
export function useLiveAsk(agentId: string): {
  mode: AskMode;
  ask: (question: string, onText?: (soFar: string) => void, signal?: AbortSignal) => Promise<AskOutcome>;
  signIn: () => void;
  dialog: ReactNode;
} {
  const { state, reload } = useCircleSession();
  const [open, setOpen] = useState(false);
  const mode: AskMode =
    state.status === "loading" ? "checking" : state.status === "signed-in" ? "live" : "sample";
  return {
    mode,
    ask: async (question, onText, signal) => {
      const outcome = await askAgent({ agentId, question, onText, signal });
      // A lapsed session reads as signed-out from here on.
      if (outcome.kind === "sign-in") void reload();
      return outcome;
    },
    signIn: () => setOpen(true),
    dialog: open ? <CircleDialog initialMode="signin" onClose={() => setOpen(false)} /> : null,
  };
}

/** One line telling the person which mode they are in — never a sample shown
    as if it were live, never a live answer described as staying on device. */
export function AskModeNote({ mode, lang, onSignIn }: { mode: AskMode; lang: UiLang; onSignIn: () => void }) {
  if (mode === "checking") return null;
  const live = mode === "live";
  return (
    <div role="note" className="app-note" data-ask-mode={mode}>
      <strong aria-hidden>{live ? "●" : "i"}</strong>
      <span>
        <b>{pick(live ? LIVE_COPY.liveTitle : LIVE_COPY.sampleTitle, lang)}.</b>{" "}
        {pick(live ? LIVE_COPY.liveBody : LIVE_COPY.sampleBody, lang)}
      </span>
      {!live && (
        <button type="button" className="app-note__action" onClick={onSignIn}>
          {pick(LIVE_COPY.signIn, lang)}
        </button>
      )}
    </div>
  );
}

/** The sentence a failed live turn shows. */
export function failureText(outcome: Exclude<AskOutcome, { kind: "answer" }>, lang: UiLang): string {
  return outcome.kind === "sign-in" ? pick(LIVE_COPY.signInAgain, lang) : outcome.message;
}
