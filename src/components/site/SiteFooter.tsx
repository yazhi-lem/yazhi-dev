import Link from "next/link";
import { YazhiMark } from "@/components/ui/YazhiMark";
import { FluidWordmark } from "@/components/site/FluidWordmark";

function IndiaFlag() {
  return (
    <svg className="site-footer__flag" viewBox="0 0 27 18" role="img" aria-label="India">
      <rect width="27" height="6" fill="#FF9933" />
      <rect y="6" width="27" height="6" fill="#FFFFFF" />
      <rect y="12" width="27" height="6" fill="#138808" />
      <circle cx="13.5" cy="9" r="2.1" fill="none" stroke="#000080" strokeWidth="0.55" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return (
          <line
            key={i}
            x1={13.5}
            y1={9}
            x2={13.5 + Math.cos(a) * 1.85}
            y2={9 + Math.sin(a) * 1.85}
            stroke="#000080"
            strokeWidth="0.22"
          />
        );
      })}
    </svg>
  );
}

const COLUMNS: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "About", href: "/about" },
      { label: "Products", href: "/products" },
      { label: "Community", href: "/community" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Build",
    links: [
      { label: "Yazhi Chat", href: "/chat" },
      { label: "Apex TUI", href: "/" },
      { label: "Policies", href: "/policies" },
      { label: "Updates", href: "/updates" },
    ],
  },
  {
    title: "Open",
    links: [
      { label: "GitHub", href: "https://github.com/yazhi-lem", external: true },
      { label: "Avai", href: "/community" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <div className="site-footer__brandline">
              <YazhiMark size={34} />
              <span lang="ta">யாழி</span>
              <em>Yazhi</em>
            </div>
            <p>
              தமிழ் மொழிக்கான இறையாண்மைச் செயற்கை நுண்ணறிவு. Sovereign AI &amp; language
              technology, rooted in Tamil.
            </p>
          </div>

          <nav className="site-footer__cols" aria-label="Footer">
            {COLUMNS.map((col) => (
              <div key={col.title} className="site-footer__col">
                <h3>{col.title}</h3>
                {col.links.map((link) =>
                  link.external ? (
                    <a key={link.label} href={link.href} target="_blank" rel="noreferrer">
                      {link.label}
                    </a>
                  ) : (
                    <Link key={link.label} href={link.href}>
                      {link.label}
                    </Link>
                  ),
                )}
              </div>
            ))}
          </nav>
        </div>
      </div>

      <FluidWordmark />

      <div className="site-footer__bottom-wrap">
        <div className="site-footer__bottom">
          <span>© 2027 Yazhi · யாழி · Made with care for Tamil</span>
          <span className="site-footer__flag-wrap"><IndiaFlag /></span>
        </div>
      </div>
    </footer>
  );
}
