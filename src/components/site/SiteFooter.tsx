import Link from "next/link";
import { YazhiMark } from "@/components/ui/YazhiMark";
import { FluidWordmark } from "@/components/site/FluidWordmark";
import { FooterFluid } from "@/components/site/FooterFluid";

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

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <FooterFluid />
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <div className="site-footer__brandline">
              <YazhiMark size={32} />
              <span lang="ta">யாழி</span>
              <em>Yazhi</em>
            </div>
            <p>
              தமிழ் மொழிக்கான இறையாண்மைச் செயற்கை நுண்ணறிவு.
              Sovereign AI &amp; language technology, rooted in Tamil.
            </p>
          </div>
          <div className="site-footer__cols">
            <div>
              <h3>Explore</h3>
              <Link href="/about">About</Link>
              <Link href="/products">Products</Link>
              <Link href="/community">Community</Link>
              <Link href="/contact">Contact</Link>
            </div>
            <div>
              <h3>Build</h3>
              <Link href="/chat">Yazhi Chat</Link>
              <Link href="/chat">Apex TUI</Link>
              <Link href="/policies">Policies</Link>
              <Link href="/updates">Updates</Link>
            </div>
            <div>
              <h3>Open</h3>
              <a href="https://github.com/yazhi-lem" target="_blank" rel="noreferrer">GitHub</a>
              <Link href="/community">Avai</Link>
              <Link href="/contact">Contact</Link>
            </div>
          </div>
        </div>
        <FluidWordmark />
        <div className="site-footer__bottom">
          <span>© {new Date().getFullYear()} Yazhi · யாழி</span>
          <span className="site-footer__dot" aria-hidden="true">·</span>
          <span>Made with care for Tamil</span>
          <span className="site-footer__flag-wrap"><IndiaFlag /></span>
        </div>
      </div>
    </footer>
  );
}
