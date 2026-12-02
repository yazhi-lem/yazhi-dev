/** PARKED — the old Bubble UI.
 *
 *  These are the Bubble components built between Oct and Nov 2026: the
 *  tinai environments, Hairline figures, Mission Control, the app/page
 *  templates and the three-layer component library. They still work and are
 *  still imported by `/app`, the workspaces and the marketing site, but they
 *  are no longer the package's public surface.
 *
 *  Do not add anything here. New UI work belongs in `../ui`. When the last
 *  consumer has moved to `@yazhi/bubble/ui`, delete this barrel and the
 *  directories it points at. See `PARKED.md` at the package root.
 */
export { Bubble } from "../components/Bubble";
export { Pill, RuntimeBadge, DraftTag, type Tone } from "../components/Pill";
export { Panel, EmptyState } from "../components/Panel";
export { CitationMark, SourceCard, type Source } from "../components/Citation";
export { IDontKnow, Disclaimer } from "../components/Guardrails";
export { ConfirmGate, type GateState } from "../components/ConfirmGate";
export { MessageBubble, TypingDots } from "../components/Message";
export { Composer, type ComposerHandle } from "../components/Composer";
export { KuralQuote, Stepper } from "../components/Verse";
export { PageChip, MachineDraft, SampleTag, HandoffCard, UploadCard, Segmented, type UploadItem } from "../components/Workspace";

export { BubbleTray, type TrayItem } from "../modules/BubbleTray";
export { ChatThread, type ThreadTurn } from "../modules/ChatThread";
export { SourcesPanel, CitedAnswer, LegalAnswerCard, type AnswerPart } from "../modules/Answer";
export { HintLadder } from "../modules/HintLadder";
export { TicketCard, RunbookPanel } from "../modules/Support";
export { VerseReader } from "../modules/VerseReader";
export { ProductCard, PaymentIntentCard, type CartLine } from "../modules/Commerce";
export { FivePostureTrace, ConsentGate, type PostureResult } from "../modules/Trust";

export { AppFrame, type AppIdentity } from "../pages/AppFrame";
export { PAGE_TEMPLATES, type PageTemplate, type TemplateSlug } from "../pages/catalog";
export { PAGE_COMPONENTS } from "../pages/AppPages";

export { TinaiScope } from "../tinai/TinaiScope";
export { TinaiAmbient } from "../tinai/TinaiAmbient";
export { MagneticTray, type MagneticItem } from "../tinai/MagneticTray";
export { ENVIRONMENTS, ENV_BY_KEY, envVars, tone, type Environment, type Palette } from "../tinai/environments";
export { TinaiMark } from "../tinai/TinaiMark";
export { HairlineFigure } from "../hairline/HairlineFigure";
export { TINAI_FIGURES, SANGAM_OBJECTS, type SangamObject } from "../hairline/figures";
export type { HairlineFigureDef } from "../hairline/types";

export { MarkBubble } from "../mission/MarkBubble";
export { MissionControl, MissionSection, MissionHeader } from "../mission/MissionControl";
export { ModeSwitch } from "../mission/ModeSwitch";
export { SoundToggle, useYazhSound, voiceStage } from "../sound/SoundToggle";
export { wake as wakeYazh, pluck as pluckYazh, strum as strumYazh, YAZH_SCALE } from "../sound/yazhVoice";

export { Library } from "../docs/Library";
