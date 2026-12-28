"use client";
/** The live path for a workspace Ask screen (Guru, Nyaya).

    Signed in to Circle → the question goes to yazhi-api through /api/chat as
    that person (src/lib/chat/ask.ts). Signed out → the screen keeps its
    sample answers and says so, with a sign-in button. When the check itself
    fails, the screen still answers from samples, but says it could not
    check and offers Try again, never Sign in. The screen decides
    nothing about credentials: the server forwards the Circle session, and a
    lapsed one comes back as `sign-in`.

    Tamil copy here was signed off by Parthiban (ParthibanS2810) in his
    review of PR 112 on 2026-12-23, except the three lines marked DRAFT below,
    which came after it. Telugu has no named reviewer yet. */
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { CircleDialog } from "@/components/circle/CircleDialog";
import { useCircleSession } from "@/components/circle/CircleProvider";
import { askAgent, type AskOutcome } from "@/lib/chat/ask";
import { askModeFor, type AskMode } from "./ask-mode";
import type { UiLang } from "./types";
import "./app.css";

export type { AskMode } from "./ask-mode";
export { answersFromSamples } from "./ask-mode";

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
  // DRAFT: unavailableTitle, unavailableBody and tryAgain were added after
  // the Tamil sign-off and still need a native-speaker review.
  unavailableTitle: { ta: "இப்போதைக்கு மாதிரிப் பதில்கள்", en: "Sample answers for now", te: "ప్రస్తుతానికి నమూనా సమాధానాలు" },
  unavailableBody: {
    ta: "உங்கள் வட்ட உள்நுழைவைச் சரிபார்க்க முடியவில்லை, அதனால் மாதிரிப் பதில்கள் காட்டப்படுகின்றன.",
    en: "We couldn't check your Circle sign-in, so these are sample answers.",
    te: "మీ Circle సైన్ ఇన్‌ను తనిఖీ చేయలేకపోయాము, కాబట్టి ఇవి నమూనా సమాధానాలు.",
  },
  tryAgain: { ta: "மீண்டும் முயல்க", en: "Try again", te: "మళ్ళీ ప్రయత్నించండి" },
  noAnswer: { ta: "பதில் வரவில்லை", en: "No answer came back", te: "సమాధానం రాలేదు" },
  signInAgain: {
    ta: "உங்கள் அமர்வு முடிந்துவிட்டது. மீண்டும் உள்நுழைந்து கேளுங்கள்.",
    en: "Your session has ended. Sign in again to ask.",
    te: "మీ సెషన్ ముగిసింది. అడగడానికి మళ్ళీ సైన్ ఇన్ చేయండి.",
  },
} satisfies Record<string, Copy>;

/** Which mode the Ask screen is in, the live call, and the sign-in dialog.

    Render `dialog` once in the screen; call `signIn()` from any button. */
export function useLiveAsk(
  agentId: string,
  lang: UiLang,
): {
  mode: AskMode;
  ask: (question: string, onText?: (soFar: string) => void, signal?: AbortSignal) => Promise<AskOutcome>;
  signIn: () => void;
  retry: () => void;
  dialog: ReactNode;
} {
  const { state, reload } = useCircleSession();
  const [open, setOpen] = useState(false);
  const mode = askModeFor(state.status);
  // The screen's language goes with each question, so the answer matches
  // the toggle on screen rather than the site's locale cookie.
  const ask = useCallback(
    async (question: string, onText?: (soFar: string) => void, signal?: AbortSignal) => {
      const outcome = await askAgent({ agentId, question, language: lang, onText, signal });
      // A lapsed session reads as signed-out from here on.
      if (outcome.kind === "sign-in") void reload();
      return outcome;
    },
    [agentId, lang, reload],
  );
  const signIn = useCallback(() => setOpen(true), []);
  const retry = useCallback(() => void reload(), [reload]);
  const dialog = open ? <CircleDialog initialMode="signin" onClose={() => setOpen(false)} /> : null;
  return useMemo(() => ({ mode, ask, signIn, retry, dialog }), [mode, ask, signIn, retry, dialog]);
}

/** One line telling the person which mode they are in — never a sample shown
    as if it were live, never a live answer described as staying on device. */
export function AskModeNote({
  mode,
  lang,
  onSignIn,
  onRetry,
}: {
  mode: AskMode;
  lang: UiLang;
  onSignIn: () => void;
  onRetry?: () => void;
}) {
  if (mode === "checking") return null;
  const live = mode === "live";
  const [title, body] =
    mode === "live"
      ? [LIVE_COPY.liveTitle, LIVE_COPY.liveBody]
      : mode === "unavailable"
        ? [LIVE_COPY.unavailableTitle, LIVE_COPY.unavailableBody]
        : [LIVE_COPY.sampleTitle, LIVE_COPY.sampleBody];
  return (
    <div role="note" className="app-note" data-ask-mode={mode}>
      <strong aria-hidden>{live ? "●" : "i"}</strong>
      <span>
        <b>{pick(title, lang)}.</b> {pick(body, lang)}
      </span>
      {mode === "sample" && (
        <button type="button" className="app-note__action" onClick={onSignIn}>
          {pick(LIVE_COPY.signIn, lang)}
        </button>
      )}
      {mode === "unavailable" && onRetry && (
        <button type="button" className="app-note__action" onClick={onRetry}>
          {pick(LIVE_COPY.tryAgain, lang)}
        </button>
      )}
    </div>
  );
}

/** The sentence a failed live turn shows. */
export function failureText(outcome: Exclude<AskOutcome, { kind: "answer" }>, lang: UiLang): string {
  return outcome.kind === "sign-in" ? pick(LIVE_COPY.signInAgain, lang) : outcome.message;
}
