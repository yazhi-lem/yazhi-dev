import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { LINKS } from "@/lib/content";
import { CircleProvider } from "@/components/circle/CircleProvider";
import { Navbar } from "@/components/nav/Navbar";
import { LOCALE_COOKIE, readLocaleFromCookies } from "@/lib/locale-cookie";
import { siteCopy } from "@/lib/site-copy";

async function requestLocale() {
  const jar = await cookies();
  return readLocaleFromCookies(jar.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  const t = siteCopy(locale);
  return {
    title: t("site.contact.title"),
    description: t("site.contact.description"),
  };
}

const ctaClass =
  "inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition-transform hover:scale-[1.02]";

/** Contact: the two chat channels first, because they are where the
    community actually is, then the open work on GitHub. */
export default async function ContactPage() {
  const locale = await requestLocale();
  const t = siteCopy(locale);

  return (
    <CircleProvider>
      <Navbar />
      <main lang={locale} className="mx-auto w-full max-w-[110rem] px-6 pb-16 pt-24 text-ivory sm:px-8 lg:px-12">
        <div className="max-w-3xl">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-ivory-dim transition-colors hover:text-ivory">
            {t("site.about.backLink")}
          </Link>

          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {t("site.contact.title")}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ivory-dim sm:text-base">{t("site.contact.intro")}</p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-[1.4fr_1fr]">
          <section className="rounded-3xl border border-ivory/10 bg-ivory/[0.03] p-7">
            <h2 className="font-display text-xl font-semibold leading-snug text-ivory">
              {t("site.about.cta.heading")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ivory-dim">
              {t("site.about.cta.body")}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={LINKS.discord}
                target="_blank"
                rel="noopener noreferrer"
                className={`${ctaClass} bg-[#5865F2] text-white`}
              >
                {t("site.about.cta.discord")}
              </a>
              <a
                href={LINKS.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={`${ctaClass} bg-[#25D366] text-night`}
              >
                {t("site.about.cta.whatsapp")}
              </a>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-ivory-dim">{t("site.contact.note")}</p>
          </section>

          <section className="flex flex-col justify-between rounded-3xl border border-ivory/10 bg-ivory/[0.03] p-7">
            <div>
              <h2 className="font-display text-xl font-semibold leading-snug text-ivory">GitHub</h2>
              <p className="mt-2 text-sm leading-relaxed text-ivory-dim">
                <a
                  href={LINKS.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ivory underline decoration-ivory/30 underline-offset-4 hover:decoration-ivory"
                >
                  github.com/yazhi-lem
                </a>
              </p>
            </div>
          </section>
        </div>
      </main>
    </CircleProvider>
  );
}
