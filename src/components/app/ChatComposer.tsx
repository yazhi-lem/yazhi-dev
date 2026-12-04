"use client";
/** The `/app` composer on the Bubble UI. Same imperative handle as the old
    one — `/` focuses it, Esc leaves — so the host's keyboard map is intact. */
import { useImperativeHandle, useRef, useState, type FormEvent, type ReactNode, type Ref } from "react";

export interface ComposerHandle {
  focus: () => void;
  blur: () => void;
}

export function ChatComposer({
  ref,
  onSend,
  onStop,
  streaming = false,
  placeholder,
  leading,
  disabled = false,
  sendLabel = "Send",
  stopLabel = "Stop",
  inputLabel,
}: {
  ref?: Ref<ComposerHandle>;
  onSend: (text: string) => void;
  onStop?: () => void;
  streaming?: boolean;
  placeholder?: string;
  leading?: ReactNode;
  disabled?: boolean;
  sendLabel?: string;
  stopLabel?: string;
  inputLabel?: string;
}) {
  const [text, setText] = useState("");
  const field = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => field.current?.focus(), blur: () => field.current?.blur() }), []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || streaming || disabled) return;
    setText("");
    onSend(value);
  };
  return (
    <form onSubmit={submit} className="bub-composer">
      {leading}
      <input
        ref={field}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={inputLabel ?? placeholder ?? sendLabel}
        disabled={disabled}
      />
      {streaming ? (
        <button type="button" onClick={onStop} aria-label={stopLabel} title={stopLabel} className="bub-btn bub-btn--soft bub-btn--icon bub-btn--sm" style={{ width: "2.5rem" }}>
          <span aria-hidden style={{ display: "block", width: "0.6rem", height: "0.6rem", borderRadius: "2px", background: "currentColor" }} />
        </button>
      ) : (
        <button type="submit" disabled={!text.trim() || disabled} aria-label={sendLabel} title={sendLabel} className="bub-btn bub-btn--go bub-btn--icon bub-btn--sm" style={{ width: "2.5rem" }}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
            <path d="M6 4l14 8-14 8z" />
          </svg>
        </button>
      )}
    </form>
  );
}
