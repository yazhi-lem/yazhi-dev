import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "யாழி பற்றி · About Yazhi",
  description: "Yazhi is a sovereign Tamil-first AI and language technology initiative, rooted in Sangam heritage.",
};

export default function AboutPage() {
  return (
    <main className="site-page site-page--about">
      <SiteNav />
      <section className="site-hero">
        <p className="site-eyebrow">யாழி பற்றி · About</p>
        <h1>
          A sovereign intelligence
          <br />
          <span>for the Tamil language.</span>
        </h1>
        <p className="site-lead" lang="ta">
          யாழி (Yazhi) என்பது தமிழ் மொழிக்கான இறையாண்மைச் செயற்கை நுண்ணறிவு மற்றும் மொழித் தொழில்நுட்ப முன்னெடுப்பு.
          சங்க இலக்கியத்தின் பாரம்பரியத்திலிருந்து, நவீன இயந்திரக் கற்றலின் விளிம்பு வரை — தமிழ் முதல் இடத்தில்.
        </p>
      </section>

      <section className="about-quote">
        <blockquote lang="ta">“யாதும் ஊரே யாவரும் கேளிர்”</blockquote>
        <span>— கணியன் பூங்குன்றனார் · புறநானூறு 192</span>
      </section>

      <section className="site-grid site-grid--3">
        <article className="site-card">
          <span className="site-card__num">01</span>
          <h2>Language first</h2>
          <p lang="ta">தமிழின் ஒலி, எழுத்து, இலக்கணம் ஆகியவற்றை அதன் சொந்த வடிவிலேயே கணக்கிடுகிறோம் — akshara, swaram, sandhi.</p>
        </article>
        <article className="site-card">
          <span className="site-card__num">02</span>
          <h2>Sovereign by design</h2>
          <p>Open models, on-device voice, and data that stays where the reader is. Built to be owned by the people who use it.</p>
        </article>
        <article className="site-card">
          <span className="site-card__num">03</span>
          <h2>Culture × technology</h2>
          <p lang="ta">சங்க இலக்கியம், இலக்கணம், கலை — அவை நவீன மென்பொருளில் உயிர்பெறுகின்றன.</p>
        </article>
      </section>

      <section className="site-cta-row">
        <Link href="/products" className="site-btn site-btn--primary">Explore products →</Link>
        <Link href="/community" className="site-btn">Join the community</Link>
      </section>
      <SiteFooter />
    </main>
  );
}
