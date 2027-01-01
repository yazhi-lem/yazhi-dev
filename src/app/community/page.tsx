import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "சமூகம் · Yazhi Community",
  description: "Join the Yazhi community — builders, Tamil scholars, designers and the Sangam Avai agent swarm.",
};

const POETS = [
  { ta: "ஔவையார்", en: "Avvaiyar", role: "Q&A grounded in verses" },
  { ta: "தொல்காப்பியர்", en: "Tholkappiyar", role: "Grammar & scenario extraction" },
  { ta: "கபிலர்", en: "Kapilar", role: "Poem recreation" },
  { ta: "பரணர்", en: "Paranar", role: "Imagery & visual prompts" },
  { ta: "நக்கீரர்", en: "Nakkirar", role: "Convener & routing" },
];

export default function CommunityPage() {
  return (
    <main className="site-page site-page--community">
      <SiteNav />
      <section className="site-hero">
        <p className="site-eyebrow">சமூகம் · Community</p>
        <h1>
          Built in the open,
          <br />
          <span>with the Tamil community.</span>
        </h1>
        <p className="site-lead" lang="ta">
          மொழி ஆய்வாளர்கள், மென்பொருள் பொறியாளர்கள், வடிவமைப்பாளர்கள், ஆசிரியர்கள் — அனைவரும் இணைந்து கட்டும் திறந்த தமிழ் தொழில்நுட்பச் சூழல்.
        </p>
      </section>

      <section className="community-avai">
        <div className="community-avai__head">
          <p className="site-eyebrow">சங்க அவை · Sangam Avai</p>
          <h2>Five agents, one classical conversation.</h2>
        </div>
        <div className="poet-strip">
          {POETS.map((p) => (
            <div key={p.en} className="poet-card">
              <span className="poet-card__orb" aria-hidden="true" />
              <strong lang="ta">{p.ta}</strong>
              <span>{p.en}</span>
              <p>{p.role}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="site-grid site-grid--3">
        <article className="site-card">
          <span className="site-card__num">01</span>
          <h2>Contribute</h2>
          <p>Open repositories across models, keyboards, literature and web. Issue-first contributions welcome.</p>
          <a className="site-card__link" href="https://github.com/yazhi-lem" target="_blank" rel="noreferrer">GitHub · yazhi-lem →</a>
        </article>
        <article className="site-card">
          <span className="site-card__num">02</span>
          <h2>Learn &amp; review</h2>
          <p lang="ta">தமிழ் உரைகள், இலக்கணக் கருத்துகள் மற்றும் மொழிபெயர்ப்புகள் — சமூக மதிப்பாய்வு மூலம் செம்மைப்படுத்தப்படுகின்றன.</p>
        </article>
        <article className="site-card">
          <span className="site-card__num">03</span>
          <h2>Build with us</h2>
          <p>Designers, linguists, students and engineers — bring a task, a verse or a vision.</p>
          <Link className="site-card__link" href="/contact">Get in touch →</Link>
        </article>
      </section>
      <SiteFooter />
    </main>
  );
}
