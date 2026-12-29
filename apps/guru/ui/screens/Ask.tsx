"use client";
/** Ask: one notebook, one question at a time. A grounded question comes back
    as sentences with numbered page chips and the pages beside them; an
    ungrounded one says so, offers the closest page, and can go to a teacher. */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { CITES, SUGGESTIONS, findAnswer, findNear, sourceById, type BankAnswer, type Cite } from "../../samples";
import { chapterForCite, notebookOf, sourceCount } from "../data";
import { useGuru } from "../GuruApp";
import {
  Btn,
  Bubble,
  BubbleContent,
  Card,
  Chip,
  Citation,
  Composer,
  Field,
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  MessageMeta,
  Notice,
  Sec,
  SourceCard,
  Textarea,
  Thread,
  TypingDots,
} from "../kit";
import { Icon } from "@yazhi/workspace";
import { answersFromSamples, AskModeNote, failureText, useLiveAsk } from "../../../shared/live-ask";

const LIVE_FAILED = { ta: "பதில் வரவில்லை", en: "No answer came back", te: "సమాధానం రాలేదు" };

interface Turn {
  id: string;
  q: string;
  pending: boolean;
  answer?: BankAnswer;
  near?: Cite;
  /** A live answer from yazhi-api's Guru (signed in), streamed as it arrives. */
  live?: { text: string; failed?: string; signIn?: boolean };
}

const P = {
  searching: { ta: "குறிப்புகளில் தேடுகிறது…", en: "Searching your notes…" },
  grounded: { ta: "உங்கள் குறிப்புகளிலிருந்து", en: "From your notes" },
  notIn: { ta: "இந்நூல்களில் இல்லை", en: "Not in these sources" },
  notInBody: {
    ta: "இதை இந்தக் குறிப்பேடு விளக்கவில்லை, அதனால் ஊகிக்கவில்லை. அருகிலுள்ள பக்கம் கீழே உள்ளது; ஆசிரியரிடம் கேட்கலாம்.",
    en: "This notebook does not cover it, so I won't guess. The closest page is below, and you can ask a teacher.",
  },
  closest: { ta: "அருகிலுள்ள பக்கம்", en: "Closest page" },
  askTeacher: { ta: "ஆசிரியரிடம் கேள்", en: "Ask a teacher" },
  teacherTitle: { ta: "கேள்வியை ஆசிரியருக்கு அனுப்பு", en: "Send the question to a teacher" },
  teacherHelp: {
    ta: "ஆசிரியர் வகுப்பில் அல்லது இங்கே பதில் சொல்வார்கள். உங்கள் பெயர் மற்ற தேர்வர்களுக்குத் தெரியாது.",
    en: "A teacher replies in class or here. Your name is not shown to other aspirants.",
  },
  sent: { ta: "அனுப்பப்பட்டது", en: "Sent" },
  sentBody: { ta: "ஆசிரியர் ஒரு நாளுக்குள் பதில் சொல்வார்கள்.", en: "A teacher usually replies within a day." },
  sources: { ta: "மூலங்கள்", en: "Sources" },
  sourceOne: { ta: "மூலம்", en: "Source" },
  page: { ta: "பக்கம்", en: "Page" },
  openPage: { ta: "பக்கத்தைத் திற", en: "Open the page" },
  practise: { ta: "இதைப் பயிற்சி செய்", en: "Practise this" },
  noSources: { ta: "மூலங்கள் இன்னும் இல்லை", en: "No sources yet" },
  verified: { ta: "ஆசிரியர் ஒப்புதல்", en: "Teacher approved" },
  deviceNote: { ta: "உங்கள் கேள்விகள் இந்தச் சாதனத்தில் மட்டும்.", en: "Your questions stay on this device." },
  followUp: { ta: "அடுத்த கேள்வி", en: "Ask a follow-up" },
  start: { ta: "கேள்வியை எழுதுங்கள்", en: "Type a question" },
  tryOne: { ta: "இவற்றில் ஒன்றை முயற்சிக்கவும்", en: "Try one of these" },
  empty: {
    ta: "இந்தக் குறிப்பேட்டில் உள்ளவற்றிலிருந்து மட்டுமே பதில் சொல்வேன் — பக்கத்துடன்.",
    en: "I answer only from this notebook, and always with the page.",
  },
};

export function Ask({ initial }: { initial?: string }) {
  const { t, lang, go, notebook, record } = useGuru();
  const live = useLiveAsk("guru", lang);
  const inflight = useRef<AbortController | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [q, setQ] = useState("");
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [teacherFor, setTeacherFor] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const asked = useRef<string | null>(null);
  // A question typed while the Circle check is still running waits for it,
  // so a sample answer never appears before the screen says it is a sample.
  const held = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textId = useId();
  const nb = notebookOf(notebook);
  const sources = sourceCount(notebook);

  const ask = useCallback(
    (text: string) => {
      const question = text.trim();
      if (!question) return;
      if (live.mode === "checking") {
        held.current = question;
        return;
      }
      const id = `${Date.now()}`;
      setTurns((list) => [...list, { id, q: question, pending: true }]);
      setQ("");
      const patch = (next: Partial<Turn>) =>
        setTurns((list) => list.map((turn) => (turn.id === id ? { ...turn, ...next } : turn)));

      if (live.mode === "live") {
        // Signed in: yazhi-api's Guru answers from verified pages, as this person.
        inflight.current?.abort();
        const controller = new AbortController();
        inflight.current = controller;
        live
          .ask(question, (soFar) => patch({ pending: false, live: { text: soFar } }), controller.signal)
          .then((outcome) => {
            if (outcome.kind === "answer") {
              patch({ pending: false, live: { text: outcome.text } });
              record({ kind: "answered", notebook, q: question });
            } else {
              patch({
                pending: false,
                live: { text: "", failed: failureText(outcome, lang), signIn: outcome.kind === "sign-in" },
              });
            }
          })
          .catch(() => {
            // aborted: a newer question or leaving the screen; drop this turn
            setTurns((list) => list.filter((turn) => turn.id !== id));
          });
        return;
      }

      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const hit = findAnswer(question, notebook);
        const near = hit ? undefined : findNear(question)?.cite;
        setTurns((list) => list.map((turn) => (turn.id === id ? { ...turn, pending: false, answer: hit, near: near ? CITES[near] : undefined } : turn)));
        if (hit) setOpen(hit.cites[0]);
        record({ kind: hit ? "answered" : "not-in-notes", notebook, q: question, topic: hit?.topic });
      }, 550);
    },
    [notebook, record, live, lang],
  );

  useEffect(() => {
    if (live.mode === "checking" || !held.current) return;
    const question = held.current;
    held.current = null;
    ask(question);
  }, [ask, live.mode]);

  useEffect(() => {
    // Wait for the Circle check, so a ?q= question goes live when it can.
    if (live.mode === "checking") return;
    if (initial && asked.current !== initial) {
      asked.current = initial;
      ask(initial);
    }
  }, [initial, ask, live.mode]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      inflight.current?.abort();
    },
    [],
  );

  const sourceIds = Array.from(new Set(turns.flatMap((turn) => turn.answer?.cites ?? [])));
  const openCite = open && CITES[open] ? CITES[open] : null;
  const openChapter = open ? chapterForCite(open) : undefined;

  return (
    <div className="g-split">
      <div className="g-thread">
        <Card tone="tint" labelledBy="ask-notebook">
          <Sec
            id="ask-notebook"
            icon="book"
            kicker={t({ ta: "குறிப்பேடு", en: "Notebook" })}
            title={t(nb.title)}
            sub={`${sources} ${t(P.sources)} · ${nb.faculty}`}
            action={
              <Btn size="sm" onClick={() => go("books", { book: notebook })}>
                {t({ ta: "புத்தகங்கள்", en: "GuruBooks" })}
              </Btn>
            }
          />
        </Card>

        <AskModeNote mode={live.mode} lang={lang} onSignIn={live.signIn} onRetry={live.retry} />

        {turns.length === 0 ? (
          <Card labelledBy="ask-empty">
            <Sec id="ask-empty" title={t(P.start)} sub={t(P.empty)} />
            <div>
              <p className="bub-foot" style={{ marginBottom: "0.5rem" }}>
                {t(P.tryOne)}
              </p>
              <div className="bub-pair">
                {SUGGESTIONS.map((s) => (
                  <Btn key={s.en} size="sm" onClick={() => ask(t(s))}>
                    {t(s)}
                  </Btn>
                ))}
              </div>
            </div>
          </Card>
        ) : (
          <Thread aria-label={t({ ta: "உரையாடல்", en: "Conversation" })}>
            {turns.map((turn) => (
              <div key={turn.id} className="g-turn" aria-label={turn.q}>
                <Message align="end">
                  <MessageContent>
                    <Bubble variant="tinted" align="end">
                      <BubbleContent>{turn.q}</BubbleContent>
                    </Bubble>
                  </MessageContent>
                </Message>

                {turn.pending ? (
                  <Message align="start" avatar={<MessageAvatar>கு</MessageAvatar>}>
                    <MessageContent>
                      <MessageHeader name={t({ ta: "குரு", en: "Guru" })} />
                      <MessageMeta>
                        <TypingDots label={t(P.searching)} />
                        <span>{t(P.searching)}</span>
                      </MessageMeta>
                    </MessageContent>
                  </Message>
                ) : turn.live ? (
                  <Message align="start" avatar={<MessageAvatar>கு</MessageAvatar>}>
                    <MessageContent>
                      <MessageHeader name={t({ ta: "குரு", en: "Guru" })} />
                      {turn.live.failed ? (
                        <Card flat className="g-answer-card">
                          <Notice tone="stop" icon="flag" title={t(LIVE_FAILED)}>
                            {turn.live.failed}
                          </Notice>
                          {turn.live.signIn && (
                            <div className="bub-pair">
                              <Btn size="sm" tone="go" onClick={live.signIn}>
                                {t({ ta: "உள்நுழைக", en: "Sign in" })}
                              </Btn>
                            </div>
                          )}
                        </Card>
                      ) : (
                        <Bubble variant="ghost" align="start">
                          <BubbleContent>
                            <p style={{ whiteSpace: "pre-wrap" }}>{turn.live.text}</p>
                          </BubbleContent>
                        </Bubble>
                      )}
                    </MessageContent>
                  </Message>
                ) : turn.answer ? (
                  (() => {
                    const answer = turn.answer;
                    return (
                      <Message align="start" avatar={<MessageAvatar>கு</MessageAvatar>}>
                        <MessageContent>
                          <MessageHeader name={t({ ta: "குரு", en: "Guru" })}>
                            <span className="bub-message__time">{t(P.grounded)}</span>
                          </MessageHeader>
                          <Bubble variant="ghost" align="start">
                            <BubbleContent>
                              <p>
                                {answer.parts.map((part) => (
                                  <span key={part.cite + part.text.en}>
                                    {t(part.text)}{" "}
                                    <Citation
                                      aria-label={`${t(P.sourceOne)} ${part.cite}`}
                                      active={open === answer.cites[part.cite - 1]}
                                      onClick={() => setOpen(answer.cites[part.cite - 1])}
                                    >
                                      <Icon name="doc" size={14} />
                                      {t({ ta: "ப.", en: "p." })} {CITES[answer.cites[part.cite - 1]]?.page}
                                    </Citation>{" "}
                                  </span>
                                ))}
                              </p>
                              <div className="bub-pair" style={{ marginTop: "0.75rem" }}>
                                <Btn size="sm" onClick={() => go("practice", { topic: answer.topic })}>
                                  {t(P.practise)}
                                </Btn>
                              </div>
                            </BubbleContent>
                          </Bubble>
                        </MessageContent>
                      </Message>
                    );
                  })()
                ) : (
                  <Message align="start" avatar={<MessageAvatar>கு</MessageAvatar>}>
                    <MessageContent>
                      <MessageHeader name={t({ ta: "குரு", en: "Guru" })} />
                      <Card flat className="g-answer-card">
                        <Notice tone="stop" icon="flag" title={t(P.notIn)}>
                          {t(P.notInBody)}
                        </Notice>
                        {turn.near && (
                          <SourceCard
                            title={
                              <>
                                {t(P.closest)}
                                <Chip>{t(turn.near.heading)}</Chip>
                              </>
                            }
                            where={`${sourceById(turn.near.source).name} · ${t(P.page)} ${turn.near.page}`}
                            quote={t(turn.near.span)}
                            actions={
                              <div className="bub-pair">
                                <Btn size="sm" onClick={() => setOpen(turn.near!.id)}>
                                  {t(P.openPage)}
                                </Btn>
                                <Btn size="sm" tone="go" onClick={() => go("practice", { topic: "chola" })}>
                                  {t(P.practise)}
                                </Btn>
                              </div>
                            }
                          />
                        )}
                        {sent && teacherFor === turn.id ? (
                          <Notice tone="go" icon="practice" title={t(P.sent)}>
                            {t(P.sentBody)}
                          </Notice>
                        ) : teacherFor === turn.id ? (
                          <div className="g-stack" style={{ gap: "0.75rem" }}>
                            <div>
                              <p className="bub-row__title">{t(P.teacherTitle)}</p>
                              <p className="bub-row__meta">{t(P.teacherHelp)}</p>
                            </div>
                            <Field label={t({ ta: "உங்கள் கேள்வி", en: "Your question" })} htmlFor={`${textId}-${turn.id}`}>
                              <Textarea id={`${textId}-${turn.id}`} defaultValue={turn.q} onChange={(e) => setTyped(e.target.value)} />
                            </Field>
                            <div className="bub-pair">
                              <Btn size="sm" onClick={() => setTeacherFor(null)}>
                                {t({ ta: "வேண்டாம்", en: "Cancel" })}
                              </Btn>
                              <Btn
                                size="sm"
                                tone="go"
                                className="bub-pair__go"
                                onClick={() => {
                                  setSent(true);
                                  record({ kind: "not-in-notes", notebook, q: typed || turn.q });
                                }}
                              >
                                {t({ ta: "அனுப்பு", en: "Send" })}
                              </Btn>
                            </div>
                          </div>
                        ) : (
                          <div className="bub-pair">
                            <Btn size="sm" onClick={() => setTeacherFor(turn.id)}>
                              {t(P.askTeacher)}
                            </Btn>
                            <Btn size="sm" onClick={() => go("books", { book: notebook })}>
                              {t({ ta: "பக்கங்களைப் பாருங்கள்", en: "Look through the book" })}
                            </Btn>
                          </div>
                        )}
                      </Card>
                    </MessageContent>
                  </Message>
                )}
              </div>
            ))}
          </Thread>
        )}

        <Composer
          value={q}
          onChange={setQ}
          onSubmit={() => ask(q)}
          label={t(P.followUp)}
          action={
            <Btn tone="go" type="submit" disabled={!q.trim()} className="bub-pair__go">
              {t({ ta: "அனுப்பு", en: "Send" })}
            </Btn>
          }
        />
        {answersFromSamples(live.mode) && <p className="bub-foot">{t(P.deviceNote)}</p>}
        {live.dialog}
      </div>

      <aside className="g-aside" aria-label={t(P.sources)}>
        <Card labelledBy="ask-sources">
          <Sec id="ask-sources" icon="doc" kicker={t(P.sources)} title={`${sourceIds.length} ${t(P.sources)}`} />
          {sourceIds.length === 0 ? (
            <p className="bub-foot">{t(P.noSources)}</p>
          ) : (
            <div className="g-stack" style={{ gap: "0.75rem" }}>
              {sourceIds.map((id, index) => {
                const cite = CITES[id];
                return (
                  <SourceCard
                    key={id}
                    current={open === id}
                    title={`${index + 1} · ${t(cite.heading)}`}
                    where={`${sourceById(cite.source).name} · ${t(P.page)} ${cite.page}`}
                    quote={t(cite.span)}
                    actions={
                      <p className="bub-foot" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                        <Icon name="practice" size={14} />
                        {t(P.verified)}
                      </p>
                    }
                  />
                );
              })}
              {openCite && openChapter && (
                <Btn size="sm" onClick={() => go("books", { book: openChapter.chapter.notebook, chapter: openChapter.chapter.id, page: String(openChapter.page) })}>
                  {t(P.openPage)}
                </Btn>
              )}
            </div>
          )}
        </Card>
        <p className="bub-foot">
          {t({
            ta: "பதில்கள் ஆசிரியர் ஒப்பிட்ட பக்கங்களிலிருந்து மட்டும்; ஒவ்வொரு வாக்கியமும் அதன் பக்கத்தைச் சுட்டும்.",
            en: "Answers come only from teacher-approved pages, and every sentence points to its page.",
          })}
        </p>
        <p className="bub-foot">{lang === "ta" ? "தமிழ் மற்றும் ஆங்கிலம் — ஒரு நேரத்தில் ஒன்று." : "Tamil and English — one at a time."}</p>
      </aside>
    </div>
  );
}
