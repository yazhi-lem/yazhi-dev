import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/nav/Navbar";

export const metadata: Metadata = {
  title: "யாழி — Updates | Yazhi",
  description: "Latest Yazhi releases, changelog and community announcements.",
};

export default function UpdatesPage() {
  return (
    <main className="min-h-dvh bg-night px-6 pb-24 pt-32 text-ivory">
      <Navbar />
      <div className="mx-auto max-w-prose">
        <Link href="/" className="text-sm text-ivory-dim hover:text-ivory">
          ← யாழி (Home)
        </Link>
        <h1 className="mt-6 font-serif text-3xl font-semibold">Yazhi Updates</h1>
        <p className="mt-4 text-sm leading-7 text-ivory-dim">
          Latest release: <strong>Yazhi Chat Dialog 1.0</strong> — Windows XP Luna Blue home
          chat window with live GUI / APEX TUI modes, Tamil transcription and on-device TinyASR
          voice input.
        </p>
        <ul className="mt-6 list-disc space-y-2 pl-5 text-sm leading-7 text-ivory-dim">
          <li>Live streaming chat through the Yazhi Harness (Sarvam).</li>
          <li>Automatic Tamil transcription and Tamil-first replies.</li>
          <li>On-device TinyASR live speech-to-text with prefetch and cache.</li>
          <li>Classic Windows XP dialog chrome, menus and resizable window.</li>
        </ul>
      </div>
    </main>
  );
}
