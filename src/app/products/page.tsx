import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "தயாரிப்புகள் · Yazhi Products",
  description: "Yazhi Chat, Apex TUI, Adhan, Illakiya, Open Sangam, Mezhi and the sovereign Tamil AI stack.",
};

const PRODUCTS = [
  { name: "Yazhi Chat", ta: "யாழி அரட்டை", tag: "Live", accent: "gold", desc: "Tamil-first conversation in a calm workspace. English or Tanglish prompts are transcribed to Tamil and answered in Tamil.", href: "/chat", action: "Open chat" },
  { name: "Apex TUI", ta: "அபெக்சு டெர்மினல்", tag: "Terminal", accent: "cobalt", desc: "An interactive retro terminal console inside the XP chat dialog — boot sequence, streaming replies and slash commands.", href: "/", action: "Try on home" },
  { name: "Adhan", ta: "அதன்", tag: "Models", accent: "teal", desc: "From-scratch akshara/swaram tokenizer and JAX small language model research for Tamil.", href: "https://github.com/yazhi-lem/adhan", action: "View on GitHub" },
  { name: "Illakiya", ta: "இலக்கியா", tag: "Keyboard", accent: "rose", desc: "Tholkaappiyam-aware Tamil input engine with Rust trie dictionary, Android IME and web editor.", href: "https://github.com/yazhi-lem/illakiya", action: "View on GitHub" },
  { name: "Open Sangam", ta: "திறந்த சங்கம்", tag: "Literature", accent: "gold", desc: "2,552 Sangam verses with line-by-line glossaries, 3D Tiṇai worlds and the Avai multi-agent swarm.", href: "https://github.com/yazhi-lem/open-sangam", action: "View on GitHub" },
  { name: "Mezhi", ta: "மெழி", tag: "Offline", accent: "violet", desc: "Offline, Tamil-first chat on the Aram harness — local model, cited answers or refusal.", href: "https://github.com/valav-lem/mezhi", action: "View on GitHub" },
];

export default function ProductsPage() {
  return (
    <main className="site-page site-page--products">
      <SiteNav />
      <section className="site-hero site-hero--center">
        <p className="site-eyebrow">தயாரிப்புகள் · Products</p>
        <h1>
          One ecosystem,
          <br />
          <span>built for Tamil.</span>
        </h1>
        <p className="site-lead">From the keyboard to the language model — every layer is open, sovereign and designed together.</p>
      </section>
      <section className="product-grid">
        {PRODUCTS.map((p) => (
          <Link key={p.name} href={p.href} className={`product-card product-card--${p.accent}`}>
            <div className="product-card__head">
              <span className="product-card__ta" lang="ta">{p.ta}</span>
              <span className="product-card__tag">{p.tag}</span>
            </div>
            <h2>{p.name}</h2>
            <p>{p.desc}</p>
            <span className="product-card__action">{p.action} →</span>
          </Link>
        ))}
      </section>
      <SiteFooter />
    </main>
  );
}
