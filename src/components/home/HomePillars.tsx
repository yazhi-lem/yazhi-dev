const AVAI = [
  { ta: "ஔவையார்", role: "பாடல் சான்றுகளுடன் விளக்கம்", tone: "gold", avatar: "avvaiyar.png" },
  { ta: "தொல்காப்பியர்", role: "இலக்கணம் மற்றும் சூழல் அறிதல்", tone: "teal", avatar: "tholkappiyar.png" },
  { ta: "கபிலர்", role: "பாடல் புனைவு", tone: "rose", avatar: "kapilar.png" },
  { ta: "பரணர்", role: "உருவகமும் காட்சி விளக்கமும்", tone: "blue", avatar: "paranar.png" },
  { ta: "நக்கீரர்", role: "அவை தொடர்பு ஒருங்கிணைப்பு", tone: "violet", avatar: "nakkirar.png" },
];

export function HomePillars() {
  return (
    <section className="home-pillars home-sangam" aria-labelledby="pillars-title">
      <div className="home-pillars__inner">
        <div className="home-sangam__grid">
          <div className="home-sangam__copy">
            <p className="home-pillars__eyebrow">திறந்த சங்கம்</p>
            <h2 id="pillars-title">
              சங்க இலக்கியம்,
              <br />
              <span>அவைகுள் நுழை.</span>
            </h2>
            <p className="home-pillars__lead" lang="ta">
              பதினெண் சங்க நூல்கள், 2,552 பாடல்கள் — வரி வரியாகச் சொல் விளக்கத்துடன்,
              3D திணை நிலங்களுடன், நவீன உலாவியில் திறந்த மூலமாக.
            </p>

            <div className="home-sangam__stats" aria-label="திறந்த சங்கம்">
              <div>
                <strong>18</strong>
                <span lang="ta">நூல்கள்</span>
              </div>
              <div>
                <strong>2,552</strong>
                <span lang="ta">பாடல்கள்</span>
              </div>
              <div>
                <strong>5</strong>
                <span lang="ta">அவை முகவர்கள்</span>
              </div>
            </div>

            <div className="home-pillars__actions">
              <a
                href="https://sangam.yazhi.dev"
                target="_blank"
                rel="noreferrer"
                className="home-pillars__btn home-pillars__btn--primary"
              >
                <span lang="ta">அவைகுள் நுழைக</span> <span aria-hidden="true">→</span>
              </a>
              <a
                href="https://github.com/yazhi-lem/open-sangam"
                target="_blank"
                rel="noreferrer"
                className="home-pillars__btn"
                lang="ta"
              >
                கிட்ஹப் ↗
              </a>
            </div>
          </div>

          <aside className="home-sangam__avai" aria-label="சங்க அவை">
            <div className="home-sangam__avai-head">
              <span lang="ta">சங்க அவை</span>
              <em lang="ta">ஐந்து முகவர்கள்</em>
            </div>
            <ul className="home-avai-list">
              {AVAI.map((p) => (
                <li key={p.ta} className={`home-avai-item home-avai-item--${p.tone}`}>
                  <img
                    src={`/brand/avai/avatars/${p.avatar}`}
                    alt=""
                    width={36}
                    height={36}
                    className="home-avai-avatar"
                  />
                  <div>
                    <strong lang="ta">{p.ta}</strong>
                    <span lang="ta">{p.role}</span>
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
