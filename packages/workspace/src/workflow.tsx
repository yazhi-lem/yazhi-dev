"use client";
import { Button, Card, Chip, SectionHead, Select } from "@yazhi/bubble/ui";
import { appendAudit } from "./pettagam";
import { useStored } from "./store";
import type { ModuleContext, WorkflowDef } from "./types";

interface Progress {
  active?: string;
  done: Record<string, string[]>;
}
const KEY = (ws: string) => `yazhi-ws:${ws}:workflow`;

export function useWorkflowProgress(ws: string, workflows: WorkflowDef[]) {
  const [p, setP] = useStored<Progress>(KEY(ws), { done: {} });
  const active = workflows.find((w) => w.id === p.active) ?? workflows[0];
  const done = (active && p.done?.[active.id]) ?? [];
  return {
    active,
    done,
    choose: (id: string) => setP((x) => ({ ...x, active: id })),
    mark: (wf: string, step: string, on: boolean) =>
      setP((x) => {
        const cur = x.done?.[wf] ?? [];
        const next = on ? (cur.includes(step) ? cur : [...cur, step]) : cur.filter((s) => s !== step);
        return { ...x, done: { ...x.done, [wf]: next } };
      }),
    restart: (wf: string) => setP((x) => ({ ...x, done: { ...x.done, [wf]: [] } })),
  };
}

/** The guided path through a workspace: pick a workflow, see every step,
    open the view it happens in, mark it done. Gated steps say so; the
    runner only records that they were walked. Completions go to Pettagam. */
export function WorkflowPanel({ ctx }: { ctx: ModuleContext }) {
  const { t, meta, workflows, Link, href, view } = ctx;
  const { active, done, choose, mark, restart } = useWorkflowProgress(meta.id, workflows);
  if (!active) return null;
  const next = active.steps.find((s) => !done.includes(s.id));
  const count = active.steps.filter((s) => done.includes(s.id)).length;

  return (
    <Card>
      <SectionHead
        kicker={t({ ta: "பணிவழி", en: "Workflow", te: "వర్క్‌ఫ్లో" })}
        title={t(active.title)}
        action={<Chip tone={count === active.steps.length ? "go" : undefined}>{count}/{active.steps.length}</Chip>}
      />
      {workflows.length > 1 && (
        <label className="bub-field">
          <span className="bub-label">{t({ ta: "பணிவழியைத் தேர்ந்து", en: "Choose a workflow", te: "వర్క్‌ఫ్లో ఎంచుకోండి" })}</span>
          <Select value={active.id} onChange={(e) => choose(e.target.value)}>
            {workflows.map((w) => (
              <option key={w.id} value={w.id}>
                {t(w.title)} · {t(w.who)}
                {w.length ? ` · ${w.length}` : ""}
              </option>
            ))}
          </Select>
        </label>
      )}
      <p className="bub-foot">{t(active.summary)}</p>
      <ol className="ws-steps">
        {active.steps.map((s, i) => {
          const isDone = done.includes(s.id);
          const isNext = next?.id === s.id;
          const here = s.view === view.id;
          return (
            <li key={`${s.id}-${i}`} aria-current={isNext ? "step" : undefined} className={`ws-step ${isNext ? "ws-step--next" : ""}`.trim()}>
              <button
                type="button"
                onClick={() => {
                  mark(active.id, s.id, !isDone);
                  if (!isDone) appendAudit(meta.id, `Workflow step done: ${pick(s.title)} (${pick(active.title)})`);
                }}
                aria-pressed={isDone}
                aria-label={isDone ? `Mark "${t(s.title)}" not done` : `Mark "${t(s.title)}" done`}
                className="ws-step__mark"
              >
                {isDone ? "✓" : i + 1}
              </button>
              <div className="ws-step__body">
                <p className={isDone ? "ws-step__title ws-step__title--done" : "ws-step__title"}>{t(s.title)}</p>
                {isNext && <p className="ws-step__hint">{t(s.hint)}</p>}
                <div className="ws-step__links">
                  {s.gate && <Chip tone="stop">needs a person</Chip>}
                  {!here && (
                    <Link href={href(s.view)} className="ws-step__link">
                      {t({ ta: "இங்கே செல்", en: "Go there", te: "అక్కడికి వెళ్ళు" })} → {t(meta.views.find((v) => v.id === s.view)?.label ?? s.view)}
                    </Link>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {count > 0 && (
        <Button size="sm" tone="soft" onClick={() => restart(active.id)}>
          {t({ ta: "மீண்டும் தொடங்கு", en: "Start again", te: "మళ్ళీ మొదలు" })}
        </Button>
      )}
    </Card>
  );
}

/* audit entries are written in English so every reviewer can read them */
const pick = (b: { en: string }) => b.en;
