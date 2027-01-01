import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/nav/Navbar";

export const metadata: Metadata = {
  title: "யாழி — Policies | Yazhi",
  description: "Yazhi policies, terms and privacy for the Yazhi chat and language tools.",
};

export default function PoliciesPage() {
  return (
    <main className="min-h-dvh bg-night px-6 pb-24 pt-32 text-ivory">
      <Navbar />
      <div className="mx-auto max-w-prose">
        <Link href="/" className="text-sm text-ivory-dim hover:text-ivory">
          ← யாழி (Home)
        </Link>
        <h1 className="mt-6 font-serif text-3xl font-semibold">Yazhi Policies</h1>
        <p className="mt-4 text-sm leading-7 text-ivory-dim">
          Yazhi is a sovereign Tamil-first AI and language initiative. Chats sent from this
          site are processed by the configured Yazhi Harness / Sarvam endpoint for the purpose
          of answering your message; voice input with TinyASR runs on your device. See the{" "}
          <Link href="/privacy" className="underline hover:text-ivory">privacy note</Link> for details.
        </p>
        <p className="mt-4 text-sm leading-7 text-ivory-dim" lang="ta">
          யாழி — தமிழ் மொழிக்கான இறையாண்மைச் செயற்கை நுண்ணறிவு. உங்கள் உரையாடல்கள்
          பதிலளிப்பதற்காக மட்டுமே செயலாக்கப்படுகின்றன; குரல் உள்ளீடு உங்கள் சாதனத்திலேயே
          இயங்குகிறது.
        </p>
      </div>
    </main>
  );
}
