import type { Metadata } from "next";
import { cookies } from "next/headers";
import localFont from "next/font/local";
import { Playfair_Display, Nunito, Baloo_Thambi_2, Baloo_Tammudu_2 } from "next/font/google";
import "@/styles/globals.css";
/* The small Bubble UI: M3 tokens and the bub- component styles. Global so the
   guru shell, /app and the /bubble gallery share one token set. */
import "@yazhi/bubble/ui/ui.css";
import { BubbleFx } from "@yazhi/bubble/ui";
import { LangProvider } from "@/lib/i18n";
import { LOCALE_COOKIE, readLocaleFromCookies } from "@/lib/locale-cookie";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { ThinaiTheme } from "@/components/providers/ThinaiTheme";
import { Motion } from "@/components/providers/Motion";
import { MODE_SCRIPT } from "@yazhi/bubble/mode-script";

/* Type system (Yazhi Bubble design system, Nov 2026). Playfair Display
   carries titles and the wordmark, as in the Brand Identity System v1.1.
   Body copy and Tamil text are rounded and readable, to match the bubbles:
   Nunito for Latin, Baloo Thambi 2 (the Tamil member of the Baloo family)
   for Tamil. This replaces v1.1's EB Garamond body. Tamil inside a
   Playfair heading still falls through to Noto Serif Tamil.
   IBM Plex Mono is unaddressed by the brand kit (code/label context, not
   prose) and stays as-is. */
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["700", "900"],
  display: "swap",
});
const nunito = Nunito({
  subsets: ["latin"],
  display: "swap",
});
const balooThambi = Baloo_Thambi_2({
  subsets: ["tamil"],
  display: "swap",
});
// Telugu (Nyaya, then Kural): Baloo Tammudu 2, the Telugu member of the
// same rounded family, so Tamil, Telugu and Latin sit together.
const balooTammudu = Baloo_Tammudu_2({
  subsets: ["telugu"],
  display: "swap",
  preload: false,
});
// Self-hosted (Tamil subset, OFL): the Google-served stylesheet for Noto
// Serif Tamil stopped resolving under Turbopack's next/font/google loader
// in CI, so it loads from public/fonts like IBM Plex Mono.
const notoTamil = localFont({
  src: [
    { path: "../../public/fonts/NotoSerifTamil-Tamil-Regular.woff2", weight: "400" },
    { path: "../../public/fonts/NotoSerifTamil-Tamil-SemiBold.woff2", weight: "600" },
  ],
  display: "swap",
});
const mono = localFont({
  src: [
    { path: "../../public/fonts/IBMPlexMono-Regular.woff2", weight: "400" },
    { path: "../../public/fonts/IBMPlexMono-Medium.woff2", weight: "500" },
  ],
  variable: "--font-mono",
  display: "swap",
});

// Wordmark and display headings share the Playfair register (weight is
// set per-use via font-weight utilities: 900 for the wordmark, 700 for
// section headings) and chain to Noto Serif Tamil. Body copy is Nunito,
// chained to Baloo Thambi 2 for Tamil glyphs and Baloo Tammudu 2 for Telugu.
const displayStack = `${playfair.style.fontFamily}, ${notoTamil.style.fontFamily}, serif`;
const bodyStack = `${nunito.style.fontFamily}, ${balooThambi.style.fontFamily}, ${balooTammudu.style.fontFamily}, system-ui, sans-serif`;

export const metadata: Metadata = {
  title: "யாழி — இறையாண்மைச் செயற்கை நுண்ணறிவும் மொழி முன்னெடுப்பும் • Yazhi — Sovereign AI & Language Initiative",
  description: "Reclaiming the agentic power of Thenmadurai. Sovereign Intelligence.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The locale the reader chose (ta by default, see `@yazhi/i18n`), read on
  // the server from the cookie `LocaleSwitcher` writes, so `<html lang>` is
  // right in the served HTML — not corrected after hydration. A missing or
  // unknown cookie falls back to Tamil; the page can never be blank.
  const cookieValue = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = readLocaleFromCookies(cookieValue);

  return (
    <html
      lang={locale}
      // the Bubble theme script below may set data-mode before hydration
      // (and LocaleSwitcher sets `lang` again if it disagrees)
      suppressHydrationWarning
      className={mono.variable}
      style={
        {
          "--font-display": displayStack,
          "--font-serif": displayStack,
          "--font-body": bodyStack,
        } as React.CSSProperties
      }
    >
      <body>
        {/* a chosen light or dark theme applies before the first paint */}
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
        {/* the same locale `<html lang>` carries, so the client's first
            render matches the server's — see LangProvider */}
        <LangProvider initialLocale={locale}>
          <BubbleFx />
          <ThinaiTheme />
          <Motion>
            <SmoothScroll>{children}</SmoothScroll>
          </Motion>
        </LangProvider>
      </body>
    </html>
  );
}
