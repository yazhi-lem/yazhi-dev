"use client";
/** /bubble — the small Bubble UI, live.

    One page for the whole library: Material 3 roles, the shadcn/ui Bubble
    composition and the Guru shell. The old library page is retired; this is
    what a builder copies from. */
import Link from "next/link";
import { useState } from "react";
import {
  Bubble,
  BubbleContent,
  BubbleReactions,
  Button,
  Card,
  Chip,
  Composer,
  Field,
  IconButton,
  Input,
  Message,
  MessageAvatar,
  MessageContent,
  MessageGroup,
  MessageHeader,
  MessageMeta,
  Meter,
  Notice,
  Option,
  Row,
  SectionHead,
  Segmented,
  SourceCard,
  Stat,
  Switch,
  Thread,
  Tile,
  TypingDots,
} from "@yazhi/bubble/ui";

const SWATCHES = [
  ["primary", "--md-sys-color-primary", "--md-sys-color-on-primary"],
  ["primary container", "--md-sys-color-primary-container", "--md-sys-color-on-primary-container"],
  ["secondary container", "--md-sys-color-secondary-container", "--md-sys-color-on-secondary-container"],
  ["surface container", "--md-sys-color-surface-container", "--md-sys-color-on-surface"],
  ["error container", "--md-sys-color-error-container", "--md-sys-color-on-error-container"],
] as const;

const TYPE = [
  ["Display", "var(--md-sys-typescale-display-medium)"],
  ["Headline", "var(--md-sys-typescale-headline-large)"],
  ["Title", "var(--md-sys-typescale-title-large)"],
  ["Body", "var(--md-sys-typescale-body-large)"],
  ["Label", "var(--md-sys-typescale-label-large)"],
] as const;

export function BubbleGallery() {
  const [q, setQ] = useState("");
  const [seg, setSeg] = useState("all");
  const [on, setOn] = useState(true);
  const [picked, setPicked] = useState<number | null>(1);

  return (
    <div className="bub-root" lang="en">
      <div style={{ maxWidth: "76rem", margin: "0 auto", padding: "clamp(1.5rem, 4vw, 3.5rem) clamp(1rem, 3vw, 2rem) 4rem", display: "grid", gap: "2rem" }}>
        <header style={{ display: "grid", gap: "0.75rem", maxWidth: "52rem" }}>
          <p className="bub-section__kicker">Bubble UI · குமிழ்</p>
          <h1 style={{ margin: 0, fontSize: "clamp(2.25rem, 5vw, var(--md-sys-typescale-display-small))", lineHeight: 1.1, fontWeight: 700 }}>
            One calm surface, built from three good ideas.
          </h1>
          <p className="bub-section__sub">
            Material 3 gives the roles — colour, type, shape, elevation, motion. shadcn/ui gives the conversation —
            <code> Bubble</code>, <code>Message</code>, reactions, groups. Guru gives the room to breathe. Everything else
            is removed.
          </p>
          <div className="bub-pair">
            <Link className="bub-btn bub-btn--go" href="/chat">
              Open Yazhi Chat
            </Link>
            <Link className="bub-btn bub-btn--soft" href="/console">
              Open Console
            </Link>
          </div>
        </header>

        <Card labelledBy="g-foundations">
          <SectionHead id="g-foundations" kicker="Material 3" title="Colour and type are roles, not hexes" sub="Every component reads a role; a theme changes the role, never the component." />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(11rem, 1fr))", gap: "0.75rem" }}>
            {SWATCHES.map(([name, bg, fg]) => (
              <div key={name} style={{ background: `var(${bg})`, color: `var(${fg})`, borderRadius: "var(--md-sys-shape-corner-large)", padding: "1rem", minHeight: "5.5rem", display: "grid", alignContent: "end", fontWeight: 700 }}>
                {name}
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {TYPE.map(([name, size]) => (
              <div key={name} style={{ display: "flex", alignItems: "baseline", gap: "1rem", borderTop: "1px solid var(--bub-edge)", paddingTop: "0.5rem" }}>
                <span style={{ fontSize: size, lineHeight: 1.2, fontWeight: 700, flex: 1, minWidth: 0 }}>{name}</span>
                <code className="bub-foot">{size}</code>
              </div>
            ))}
          </div>
        </Card>

        <Card labelledBy="g-chat">
          <SectionHead id="g-chat" kicker="shadcn/ui · Bubble" title="A conversation, not a wall of cards" sub="Bubbles size to their content. The message carries who and when; the bubble carries the words." />
          <Thread aria-label="Bubble demo">
            <Message align="end">
              <MessageContent>
                <MessageHeader name="You" time="09:41" />
                <Bubble variant="tinted" align="end">
                  <BubbleContent>What did the Cholas call a province?</BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>

            <Message align="start" avatar={<MessageAvatar>கு</MessageAvatar>}>
              <MessageContent>
                <MessageHeader name="Guru" time="09:41">
                  <span className="bub-message__time">From your notes</span>
                </MessageHeader>
                <Bubble variant="ghost" align="start">
                  <BubbleContent>
                    <p>
                      A <strong>mandalam</strong>. Mandalams divided into valanadus, and valanadus into nadus; the village
                      was the basic unit. <span className="bub-citation">p. 18</span>
                    </p>
                    <p lang="ta">சோழப் பேரரசு மண்டலங்களாகப் பிரிக்கப்பட்டிருந்தது.</p>
                  </BubbleContent>
                </Bubble>
                <MessageMeta>
                  <Chip>Teacher approved</Chip>
                  <span>Source · Tamil Nadu History, p. 18</span>
                </MessageMeta>
              </MessageContent>
            </Message>

            <Message align="start" avatar={<MessageAvatar size="sm">கு</MessageAvatar>}>
              <MessageContent>
                <MessageGroup>
                  <Bubble variant="secondary">
                    <BubbleContent>Two more words from that page.</BubbleContent>
                  </Bubble>
                  <Bubble variant="secondary">
                    <BubbleContent>வளநாடு · valanadu — a division of a mandalam.</BubbleContent>
                  </Bubble>
                  <Bubble variant="secondary">
                    <BubbleContent>குடவோலை · kudavolai — the palm-leaf ballot.</BubbleContent>
                    <BubbleReactions side="bottom" align="end">
                      <span>👍 2</span>
                    </BubbleReactions>
                  </Bubble>
                </MessageGroup>
              </MessageContent>
            </Message>

            <Message align="start" avatar={<MessageAvatar size="sm">கு</MessageAvatar>}>
              <MessageContent>
                <MessageMeta>
                  <TypingDots label="Guru is searching the notes" />
                  <span>Searching your notes…</span>
                </MessageMeta>
              </MessageContent>
            </Message>
          </Thread>

          <Composer value={q} onChange={setQ} onSubmit={() => setQ("")} label="Ask a follow-up" action={<Button tone="go" type="submit">Send</Button>} />
          <div className="bub-pair" aria-label="Bubble variants">
            {(["default", "secondary", "muted", "tinted", "outline", "destructive", "ghost"] as const).map((v) => (
              <Bubble key={v} variant={v} align="start">
                <BubbleContent>{v}</BubbleContent>
              </Bubble>
            ))}
          </div>
        </Card>

        <Card labelledBy="g-controls">
          <SectionHead id="g-controls" kicker="Controls" title="One button family, one chip, one switch" />
          <div className="bub-pair">
            <Button tone="go">Go</Button>
            <Button tone="tonal">Tonal</Button>
            <Button tone="soft">Outlined</Button>
            <Button tone="text">Text</Button>
            <Button tone="stop">Stop</Button>
            <IconButton label="Send">→</IconButton>
          </div>
          <div className="bub-pair">
            <Button tone="go" size="sm">Small</Button>
            <Button tone="soft" size="sm" disabled>Disabled</Button>
            <Chip tone="go">Ready</Chip>
            <Chip>Page 18</Chip>
            <Chip tone="stop">Not in these sources</Chip>
          </div>
          <div className="bub-pair" style={{ alignItems: "flex-start", gap: "1.5rem" }}>
            <Segmented label="Filter" value={seg} onChange={setSeg} options={[{ value: "all", label: "All" }, { value: "ta", label: "தமிழ்", lang: "ta" }, { value: "en", label: "English" }]} />
            <Switch checked={on} onChange={setOn} label="Explain wrong answers" onWord="On" offWord="Off" />
            <Stat value="8/9" sub="Right" label="8 of 9 correct" />
          </div>
          <div style={{ display: "grid", gap: "0.75rem", maxWidth: "32rem" }}>
            <Field label="Search a term" htmlFor="g-search">
              <Input id="g-search" type="search" placeholder="மண்டலம்" />
            </Field>
            <div className="bub-options">
              {["A mandalam", "A valanadu", "A nadu"].map((label, i) => (
                <Option key={label} aria-checked={picked === i} onClick={() => setPicked(i)} state={picked === i ? (i === 0 ? "right" : "wrong") : undefined}>
                  <span>{label}</span>
                </Option>
              ))}
            </div>
            <Meter value={0.62} label="Unit progress" />
            <Notice tone="go" title="Teacher approved">
              Answers come only from pages a teacher has checked.
            </Notice>
          </div>
        </Card>

        <Card labelledBy="g-surfaces">
          <SectionHead id="g-surfaces" kicker="Surfaces" title="A card, a row, a tile — one radius" />
          <ul className="bub-list">
            <Row title="Chola administration" meta="Unit 8 · 46 pages" leading={<span className="bub-cover" style={{ background: "var(--md-sys-color-primary-container)", width: 40, height: 50, color: "var(--md-sys-color-on-primary-container)" }}>G4</span>}>
              <Button tone="go" size="sm">Resume</Button>
            </Row>
            <Row title="Fundamental rights" meta="Unit 5 · 38 pages">
              <Chip>New</Chip>
            </Row>
          </ul>
          <div className="bub-grid">
            <Tile>
              <span className="bub-tile__title">Ask</span>
              <span className="bub-tile__meta">From the notebook, with the page.</span>
              <Chip tone="go">Start</Chip>
            </Tile>
            <Tile>
              <span className="bub-tile__title">GuruBooks</span>
              <span className="bub-tile__meta">Every book opens into chapters.</span>
            </Tile>
            <Tile add>
              <span className="bub-tile__title">Add a book</span>
              <span className="bub-tile__meta">Ask a teacher.</span>
            </Tile>
          </div>
          <SourceCard title="Closest page" where="Tamil Nadu History · page 18" quote="The Chola empire was divided into mandalams…" actions={<Button tone="soft" size="sm">Open the page</Button>} />
        </Card>

        <p className="bub-foot">
          The old Bubble library (tinai environments, Hairline figures, Mission Control and the three-layer components) and its
          HTML design system were removed. The one UI now lives in <code>@yazhi/bubble/ui</code>.
        </p>
      </div>
    </div>
  );
}
