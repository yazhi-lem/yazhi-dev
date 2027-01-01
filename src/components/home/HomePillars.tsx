import Link from "next/link";

const PILLARS = [
  {
    href: "/about",
    ta: "தமிழ் முதல்",
    en: "Tamil first",
    body: "வினாக்கள் எந்த மொழியிலும் வரலாம் — யாழி அவற்றைத் தமிழாக்கி, செம்மையான தமிழிலேயே பதிலளிக்கும்.",
  },
  {
    href: "/products",
    ta: "இறையாண்மை",
    en: "Sovereign by design",
    body: "உங்கள் சொற்கள் உங்களுக்கே. இயக்கத்தில் உள்ள குரல் அங்கீகாரம் மற்றும் இறையாண்மை மாதிரிகள்.",
  },
  {
    href: "/community",
    ta: "பண்பாடு × தொழில்நுட்பம்",
    en: "Culture × technology",
    body: "சங்க இலக்கியம், இலக்கணம், பாரம்பரியக் கலை — நவீன மென்பொருளில் உயிர்பெறும் தமிழ்.",
  },
];

export function HomePillars() {
  return (
    <section className="home-pillars" aria-labelledby="pillars-title">
      <div className="home-pillars__inner">
        <p className="home-pillars__eyebrow">யாழி · எவ்வாறு இயங்குகிறது</p>
        <h2 id="pillars-title" lang="ta">
          தமிழுக்காக, தமிழிலேயே, <span>இறையாண்மையுடன்.</span>
        </h2>
        <p className="home-pillars__lead" lang="ta">
          ஒரு மொழி வெறும் உள்ளடக்கம் அல்ல — அது ஒரு நாகரிகம். யாழி தமிழைத் தொழில்நுட்பத்தின் முதல் வழியாக நிலைநிறுத்துகிறது.
        </p>
        <div className="home-pillars__grid">
          {PILLARS.map((p, i) => (
            <Link key={p.href} href={p.href} className="home-pillar">
              <span className="home-pillar__num">0{i + 1}</span>
              <h3 lang="ta">{p.ta}</h3>
              <span className="home-pillar__en">{p.en}</span>
              <p lang="ta">{p.body}</p>
              <span className="home-pillar__arrow" aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
        <div className="home-pillars__actions">
          <Link href="/products" className="home-pillars__btn home-pillars__btn--primary">
            தயாரிப்புகளைக் காண்க
          </Link>
          <Link href="/community" className="home-pillars__btn">
            சமூகத்தில் இணைக
          </Link>
        </div>
      </div>
    </section>
  );
}
