import Link from "next/link";
import { YazhiMark } from "@/components/ui/YazhiMark";

const LINKS = [
  { href: "/about", label: "About", ta: "எங்களைப் பற்றி" },
  { href: "/products", label: "Products", ta: "தயாரிப்புகள்" },
  { href: "/community", label: "Community", ta: "சமூகம்" },
  { href: "/contact", label: "Contact", ta: "தொடர்பு" },
];

export function SiteNav() {
  return (
    <header className="site-nav">
      <Link href="/" className="site-nav__brand" aria-label="யாழி — Home">
        <YazhiMark size={26} />
        <span lang="ta">யாழி</span>
      </Link>
      <nav aria-label="Primary" className="site-nav__links">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="site-nav__link">
            {l.label}
          </Link>
        ))}
      </nav>
      <Link href="/chat" className="site-nav__cta">
        Chat <span aria-hidden="true">→</span>
      </Link>
    </header>
  );
}
