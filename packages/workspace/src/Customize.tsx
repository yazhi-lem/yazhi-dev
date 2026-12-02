"use client";
import { useRef, useState } from "react";
import { Button, Checkbox, Dialog, IconButton, Input, Segmented } from "@yazhi/bubble/ui";
import { useDialogFocus } from "./a11y";
import type { useWorkspacePrefs } from "./prefs";
import type { Bi, ViewMeta, WorkspaceManifest } from "./types";

type Prefs = ReturnType<typeof useWorkspacePrefs>;
type Tab = "layout" | "workflows";

const L = {
  title: { ta: "தனிப்பயனாக்கு", en: "Customize", te: "అనుకూలీకరించు" },
  close: { ta: "மூடு", en: "Close", te: "మూసివేయి" },
  layout: { ta: "அமைப்பு", en: "Layout", te: "లేఅవుట్" },
  workflows: { ta: "பணிவழிகள்", en: "Workflows", te: "వర్క్‌ఫ్లోలు" },
  main: { ta: "முதன்மை", en: "Main", te: "ప్రధాన" },
  aside: { ta: "பக்கம்", en: "Side", te: "పక్క" },
  hidden: { ta: "மறைவு", en: "Hidden", te: "దాచినవి" },
  resetView: { ta: "இந்தப் பார்வையை மீட்டமை", en: "Reset this view", te: "ఈ వీక్షణను రీసెట్ చేయి" },
  resetAll: { ta: "அனைத்தையும் மீட்டமை", en: "Reset everything", te: "అన్నీ రీసెట్ చేయి" },
  newWf: { ta: "புதிய பணிவழி", en: "New workflow", te: "కొత్త వర్క్‌ఫ్లో" },
  wfName: { ta: "பணிவழியின் பெயர்", en: "Workflow name", te: "వర్క్‌ఫ్లో పేరు" },
  pick: { ta: "படிகளைத் தேர்ந்தெடுக்கும் வரிசையில் அவை சேரும்.", en: "Steps join in the order you tick them.", te: "మీరు ఎంచుకున్న క్రమంలో దశలు చేరతాయి." },
  save: { ta: "சேமி", en: "Save", te: "సేవ్" },
  remove: { ta: "நீக்கு", en: "Remove", te: "తొలగించు" },
  stored: {
    ta: "மாற்றங்கள் இந்த உலாவியில் மட்டும் சேமிக்கப்படும்.",
    en: "Changes are kept in this browser only.",
    te: "మార్పులు ఈ బ్రౌజర్‌లో మాత్రమే ఉంటాయి.",
  },
} satisfies Record<string, Bi>;

/** The Customize drawer: which modules a view shows, in which column and
    order; and the workflows — switch steps off, reorder them, or build a
    new workflow from the workspace's step library. */
export function CustomizeDrawer({
  open,
  manifest,
  view,
  prefs,
  t,
  onClose,
}: {
  open: boolean;
  manifest: WorkspaceManifest;
  view: ViewMeta;
  prefs: Prefs;
  t: (b: Bi | string) => string;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("layout");
  const panel = useRef<HTMLDivElement>(null);
  useDialogFocus(panel, onClose);

  return (
    <Dialog
      open={open}
      label={t(L.title)}
      onClose={onClose}
      panelRef={panel}
      head={
        <>
          <div>
            <p className="bub-section__kicker">{manifest.name}</p>
            <h2 className="bub-section__title" style={{ fontSize: "1.25rem" }}>
              {t(L.title)}
            </h2>
          </div>
          <Button size="sm" tone="soft" data-autofocus onClick={onClose}>
            {t(L.close)}
          </Button>
        </>
      }
      foot={
        <>
          <span>{t(L.stored)}</span>
          <Button size="sm" tone="soft" onClick={prefs.resetAll}>
            {t(L.resetAll)}
          </Button>
        </>
      }
    >
      <div className="ws-cz-tabs">
        <Segmented
          label={t(L.title)}
          value={tab}
          onChange={setTab}
          options={[
            { value: "layout", label: t(L.layout) },
            { value: "workflows", label: t(L.workflows) },
          ]}
        />
      </div>
      <div style={{ paddingTop: "1rem" }}>
        {tab === "layout" && <LayoutTab manifest={manifest} view={view} prefs={prefs} t={t} />}
        {tab === "workflows" && <WorkflowsTab manifest={manifest} prefs={prefs} t={t} />}
      </div>
    </Dialog>
  );
}

function LayoutTab({ manifest, view, prefs, t }: { manifest: WorkspaceManifest; view: ViewMeta; prefs: Prefs; t: (b: Bi | string) => string }) {
  const layout = prefs.layoutFor(view.id);
  const a = prefs.layoutActions;
  const hidden = Object.keys(manifest.modules).filter((id) => !layout.main.includes(id) && !layout.aside.includes(id));
  const group = (title: Bi, ids: string[], col?: "main" | "aside") => (
    <section className="ws-cz-section">
      <h3 className="ws-cz-h">{t(title)}</h3>
      {ids.length === 0 ? (
        <p className="bub-foot">—</p>
      ) : (
        <ul className="ws-cz-list">
          {ids.map((id, i) => {
            const m = manifest.modules[id];
            return (
              <li key={id} className="ws-cz-item">
                <input
                  type="checkbox"
                  checked={!!col}
                  onChange={(e) => (e.target.checked ? a.show(view.id, id, "aside") : a.hide(view.id, id))}
                  aria-label={t(m.title)}
                />
                <div className="ws-cz-text">
                  <p className="ws-cz-title">{t(m.title)}</p>
                  <p className="ws-cz-meta">{t(m.about)}</p>
                </div>
                {col && (
                  <span className="ws-cz-moves">
                    <IconButton label={`Move ${t(m.title)} up`} size="sm" tone="soft" disabled={i === 0} onClick={() => a.move(view.id, id, -1)}>
                      ↑
                    </IconButton>
                    <IconButton label={`Move ${t(m.title)} down`} size="sm" tone="soft" disabled={i === ids.length - 1} onClick={() => a.move(view.id, id, 1)}>
                      ↓
                    </IconButton>
                    <IconButton
                      label={`Move ${t(m.title)} to the ${col === "main" ? "side" : "main"} column`}
                      size="sm"
                      tone="soft"
                      onClick={() => a.swapColumn(view.id, id)}
                    >
                      ⇄
                    </IconButton>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
  return (
    <>
      <p className="bub-foot" style={{ marginBottom: "1rem" }}>
        <span style={{ color: "var(--bub-ink)" }}>{t(view.label)}</span> — {t(view.purpose)}
      </p>
      {group(L.main, layout.main, "main")}
      {group(L.aside, layout.aside, "aside")}
      {group(L.hidden, hidden)}
      <Button size="sm" tone="soft" onClick={() => a.resetView(view.id)}>
        {t(L.resetView)}
      </Button>
    </>
  );
}

function WorkflowsTab({ manifest, prefs, t }: { manifest: WorkspaceManifest; prefs: Prefs; t: (b: Bi | string) => string }) {
  const a = prefs.workflowActions;
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const viewName = (id: string) => t(manifest.views.find((v) => v.id === id)?.label ?? id);
  return (
    <>
      {manifest.workflows.map((w) => {
        const s = prefs.prefs.steps?.[w.id];
        const ids = w.steps.map((x) => x.id);
        const order = [...(s?.order?.filter((id) => ids.includes(id)) ?? []), ...ids.filter((id) => !s?.order?.includes(id))];
        return (
          <section key={w.id} className="ws-cz-wf">
            <h3>{t(w.title)}</h3>
            <p>
              {t(w.who)}
              {w.length ? ` · ${w.length}` : ""}
            </p>
            <ul className="ws-cz-list">
              {order.map((id, i) => {
                const step = w.steps.find((x) => x.id === id)!;
                const on = !s?.off.includes(id);
                return (
                  <li key={id} className="ws-cz-item">
                    <input type="checkbox" checked={on} onChange={() => a.toggleStep(w.id, id)} aria-label={t(step.title)} />
                    <div className="ws-cz-text">
                      <p className={on ? "ws-cz-title" : "ws-cz-title ws-step__title--done"}>
                        {t(step.title)} <span className="bub-muted">· {viewName(step.view)}</span>
                      </p>
                    </div>
                    <span className="ws-cz-moves">
                      <IconButton label={`Move ${t(step.title)} up`} size="sm" tone="soft" disabled={i === 0} onClick={() => a.moveStep(w.id, id, -1)}>
                        ↑
                      </IconButton>
                      <IconButton label={`Move ${t(step.title)} down`} size="sm" tone="soft" disabled={i === order.length - 1} onClick={() => a.moveStep(w.id, id, 1)}>
                        ↓
                      </IconButton>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {(prefs.prefs.custom ?? []).map((w) => (
        <section key={w.id} className="ws-cz-wf">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
            <h3>{t(w.title)}</h3>
            <Button size="sm" tone="soft" onClick={() => a.removeCustom(w.id)}>
              {t(L.remove)}
            </Button>
          </div>
          <ol style={{ margin: "0.5rem 0 0", paddingLeft: "1.25rem", fontSize: "0.8125rem", color: "var(--bub-muted)" }}>
            {w.steps.map((s, i) => (
              <li key={`${s.id}-${i}`}>
                {t(s.title)} · {viewName(s.view)}
              </li>
            ))}
          </ol>
        </section>
      ))}
      <section className="ws-cz-new">
        <h3>{t(L.newWf)}</h3>
        <p>{t(L.pick)}</p>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t(L.wfName)} aria-label={t(L.wfName)} style={{ marginBottom: "0.6rem" }} />
        <ul style={{ margin: "0 0 0.75rem", padding: 0, listStyle: "none", maxHeight: "14rem", overflowY: "auto" }} data-lenis-prevent>
          {prefs.stepLibrary.map((s) => {
            const at = picked.indexOf(s.id);
            return (
              <li key={s.id}>
                <Checkbox
                  checked={at >= 0}
                  label={`${at >= 0 ? `${at + 1}. ` : ""}${t(s.title)} · ${viewName(s.view)}`}
                  onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id)))}
                />
              </li>
            );
          })}
        </ul>
        <Button
          tone="go"
          size="sm"
          disabled={!name.trim() || !picked.length}
          onClick={() => {
            a.addCustom(name, picked);
            setName("");
            setPicked([]);
          }}
        >
          {t(L.save)}
        </Button>
      </section>
    </>
  );
}
