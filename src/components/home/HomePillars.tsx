const AVAI = [
  { ta: "ஔவையார்", en: "Avvaiyar", role: "Q&A grounded in verses", tone: "gold" },
  { ta: "தொல்காப்பியர்", en: "Tholkappiyar", role: "Grammar & scenario extraction", tone: "teal" },
  { ta: "கபிலர்", en: "Kapilar", role: "Poem recreation", tone: "rose" },
  { ta: "பரணர்", en: "Paranar", role: "Imagery & visual prompts", tone: "blue" },
  { ta: "நக்கீரர்", en: "Nakkirar", role: "Convener & routing", tone: "violet" },
];

export function HomePillars() {
  return (
    <section className="home-pillars home-sangam" aria-labelledby="pillars-title">
      <div className="home-pillars__inner">
        <div className="home-sangam__grid">
          <div className="home-sangam__copy">
            <p className="home-pillars__eyebrow">திறந்த சங்கம் · Open Sangam</p>
            <h2 id="pillars-title">
              சங்க இலக்கியம்,
              <br />
              <span>திறந்த முறையில்.</span>
            </h2>
            <p className="home-pillars__lead" lang="ta">
              பதினெண் சங்க நூல்கள், 2,552 பாடல்கள் — வரி வரியாகச் சொல் விளக்கத்துடன்,
              3D திணை நிலங்களுடன், நவீன உலாவியில் திறந்த மூலமாக.
            </p>

            <div className="home-sangam__stats" aria-label="Open Sangam figures">
              <div>
                <strong>18</strong>
                <span lang="ta">நூல்கள் · Works</span>
              </div>
              <div>
                <strong>2,552</strong>
                <span lang="ta">பாடல்கள் · Verses</span>
              </div>
              <div>
                <strong>5</strong>
                <span lang="ta">அவை முகவர்கள் · Avai agents</span>
              </div>
            </div>

            <div className="home-pillars__actions">
              <a
                href="https://sangam.yazhi.dev"
                target="_blank"
                rel="noreferrer"
                className="home-pillars__btn home-pillars__btn--primary"
              >
                <span lang="ta">சங்கத்தைத் திற</span> · Explore →
              </a>
              <a
                href="https://github.com/yazhi-lem/open-sangam"
                target="_blank"
                rel="noreferrer"
                className="home-pillars__btn"
              >
                GitHub ↗
              </a>
            </div>
          </div>

          <aside className="home-sangam__avai" aria-label="Sangam Avai">
            <div className="home-sangam__avai-head">
              <span lang="ta">சங்க அவை</span>
              <em>Sangam Avai</em>
            </div>
            <ul className="home-avai-list">
              {AVAI.map((p) => (
                <li key={p.en} className={`home-avai-item home-avai-item--${p.tone}`}>
                  <span className="home-avai-dot" aria-hidden="true" />
                  <div>
                    <strong lang="ta">{p.ta}</strong>
                    <span>
                      {p.en} · {p.role}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="home-sangam__avai-foot" lang="ta">
              ஐந்து முகவர்கள் — ஒரு சங்க உரையாடல்.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
