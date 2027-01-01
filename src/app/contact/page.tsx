import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "தொடர்பு · Contact Yazhi",
  description: "Talk to the Yazhi team — open source, partnerships, research and community.",
};

export default function ContactPage() {
  return (
    <main className="site-page site-page--contact">
      <SiteNav />
      <section className="site-hero site-hero--center">
        <p className="site-eyebrow">தொடர்பு · Contact</p>
        <h1>
          Let&apos;s build
          <br />
          <span>in Tamil.</span>
        </h1>
        <p className="site-lead" lang="ta">
          ஆராய்ச்சி, கூட்டாண்மை, திறந்த மூல பங்களிப்பு அல்லது ஒரு எளிய உரையாடல் — எதற்கும் எங்களை அணுகுங்கள்.
        </p>
      </section>

      <section className="contact-grid">
        <a className="contact-card" href="https://github.com/yazhi-lem" target="_blank" rel="noreferrer">
          <span className="contact-card__icon" aria-hidden="true">⌘</span>
          <h2>Open source</h2>
          <p>Issues, pull requests and discussions across all Yazhi repositories.</p>
          <span className="contact-card__link">github.com/yazhi-lem →</span>
        </a>
        <Link className="contact-card" href="/chat">
          <span className="contact-card__icon" aria-hidden="true">✦</span>
          <h2>Talk to Yazhi</h2>
          <p lang="ta">உங்கள் கேள்வியைத் தமிழில் கேளுங்கள் — நேரடி உரையாடல் தொடங்குங்கள்.</p>
          <span className="contact-card__link">Open /chat →</span>
        </Link>
        <Link className="contact-card" href="/community">
          <span className="contact-card__icon" aria-hidden="true">◈</span>
          <h2>Community</h2>
          <p>Join builders, scholars and designers shaping Tamil language technology.</p>
          <span className="contact-card__link">Visit community →</span>
        </Link>
      </section>
      <SiteFooter />
    </main>
  );
}
