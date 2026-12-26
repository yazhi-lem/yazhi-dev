import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { LINKS } from "@/lib/content";
import { MANIFESTO } from "@/lib/manifesto";
import { YAZHI_AGENTS } from "@yazhi/bubble/lib/agents";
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
    title: t("site.about.metadataTitle"),
    description: t("site.about.description"),
  };
}

const linkClass =
  "text-ivory underline decoration-ivory/30 underline-offset-4 hover:decoration-ivory";

const ctaClass =
  "inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition-transform hover:scale-[1.02]";

/** Where each agent lives. The app names come from the agent registry
    (`home`); the routes are the app's canonical entry point. */
const AGENT_APP_ROUTES: Record<string, string> = {
  Avai: "/app",
  Nyaya: "/nyaya",
  "Kural Desk": "/kural",
  Guru: "/guru",
  Kadai: "/kadai",
};

/** The trust page: who we are, the agents we offer and the apps they live
    in, what the countdown means, how to reach us — and the full Yazhi
    Manifesto. Answers the questions a parent (or anyone cautious) asks
    before sharing anything with an unfamiliar site.

    Copy is read from the site catalogue for the request's locale: Tamil,
    English, or the machine-drafted Hindi (marked for native review). The
    manifesto body is the English original, marked `lang="en"`. */
export default async function AboutPage() {
  const locale = await requestLocale();
  const t = siteCopy(locale);

  const joinCtas = (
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
  );

  return (
    <CircleProvider>
      <Navbar />
      <main lang={locale} className="mx-auto w-full max-w-[110rem] px-6 pb-16 pt-24 text-ivory sm:px-8 lg:px-12">
        <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-center">
          <div>
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-ivory-dim transition-colors hover:text-ivory">
              {t("site.about.backLink")}
            </Link>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              {t("site.about.title")}
            </h1>
            <div className="mt-6 max-w-3xl space-y-3 text-sm leading-relaxed text-ivory-dim sm:text-base">
              <h2 className="font-display text-lg font-semibold leading-snug text-ivory sm:text-xl">{t("site.about.what.q")}</h2>
              <p>{t("site.about.what.p1")}</p>
              <p>{t("site.about.what.p2")}</p>
            </div>
          </div>

          <section className="rounded-3xl border border-ivory/12 bg-ivory/[0.03] p-6 shadow-[0_12px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur-sm">
            <h2 className="font-display text-lg font-semibold text-ivory">
              {t("site.about.cta.heading")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ivory-dim">
              {t("site.about.cta.body")}
            </p>
            {joinCtas}
          </section>
        </div>

        <section className="mt-10 space-y-8 leading-relaxed text-ivory-dim">
          <div>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="font-display text-xl font-semibold text-ivory">{t("site.about.agents.q")}</h2>
              <p className="text-xs text-ivory-dim">{t("site.about.agents.note")}</p>
            </div>
            <p className="mt-1.5 max-w-3xl text-sm">{t("site.about.agents.p")}</p>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" lang="en">
              {YAZHI_AGENTS.map((agent) => (
                <li
                  key={agent.id}
                  className="flex flex-col justify-between rounded-2xl border border-ivory/10 bg-ivory/[0.03] p-5 transition-colors hover:border-ivory/20"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-ivory">
                        {agent.name}
                        <span lang="ta" className="ml-2 text-sm font-normal text-ivory-dim">
                          · {agent.taName}
                        </span>
                      </h3>
                      <span className="rounded-full border border-ivory/10 bg-ivory/[0.04] px-2.5 py-0.5 text-[11px] text-ivory-dim">
                        {agent.status}
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-ivory-dim">{agent.description}</p>
                  </div>
                  <p className="mt-4 border-t border-ivory/8 pt-3 text-xs text-ivory-dim">
                    <span className="text-ivory">{t("site.about.agents.app")}:</span>{" "}
                    <a
                      href={AGENT_APP_ROUTES[agent.home ?? ""] ?? "/app"}
                      className="text-ivory underline decoration-ivory/30 underline-offset-4 hover:decoration-ivory"
                    >
                      {agent.home}
                    </a>
                    {" · "}
                    <span className="text-ivory">{t("site.about.agents.rule")}:</span> {agent.rule}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-ivory/10 bg-ivory/[0.02] p-5">
              <h2 className="mb-2 font-display text-base font-semibold text-ivory">{t("site.about.countdown.q")}</h2>
              <p className="text-sm leading-relaxed">
                {t("site.about.countdown.pre")}{" "}
                <strong className="text-ivory">
                  {t("site.about.countdown.bold", { date: t("site.about.countdown.date") })}
                </strong>
                {t("site.about.countdown.post")}
              </p>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-ivory/[0.02] p-5">
              <h2 className="mb-2 font-display text-base font-semibold text-ivory">{t("site.about.landscapes.q")}</h2>
              <p className="text-sm leading-relaxed">{t("site.about.landscapes.p")}</p>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-ivory/[0.02] p-5">
              <h2 className="mb-2 font-display text-base font-semibold text-ivory">{t("site.about.who.q")}</h2>
              <p className="text-sm leading-relaxed">
                {t("site.about.who.p1")}{" "}
                <a href="https://github.com/yazhi-lem" target="_blank" rel="noopener noreferrer" className={linkClass}>
                  github.com/yazhi-lem
                </a>{" "}
                {t("site.about.who.p2")}{" "}
                <Link href="/privacy" className={linkClass}>
                  {t("site.about.who.p3")}
                </Link>
                {t("site.about.who.p4")}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-12 border-t border-ivory/10 pt-10">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <p className={`text-xs uppercase text-[color:var(--accent)] ${locale === "en" ? "font-mono tracking-[0.3em]" : "font-serif"}`}>
                {t("site.about.manifesto.tagline")}
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                {t("site.about.manifesto.title")}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ivory-dim">
                {t("site.about.manifesto.subtitle")}
              </p>
            </div>

            <blockquote className="border-l-2 border-[color:var(--accent)] pl-4">
              <p lang="ta" className="font-display text-lg text-ivory">
                {t("site.about.manifesto.quote", undefined, { language: "ta" })}
              </p>
              <p lang="en" className="mt-1 text-sm text-ivory-dim">
                {t("site.about.manifesto.quoteTranslation", undefined, { language: "en" })}
              </p>
              <p className="mt-2 text-xs text-ivory-dim">
                {t("site.about.manifesto.note")}
              </p>
            </blockquote>
          </div>

          <div lang="en" className="mt-8 space-y-8 leading-relaxed text-ivory-dim">
            {MANIFESTO.sections.map((section) => (
              <div key={section.title}>
                <h3 className="font-display text-lg font-semibold text-ivory">{section.title}</h3>
                {section.paragraphs?.map((paragraph) => (
                  <p key={paragraph} className="mt-2 max-w-4xl text-sm sm:text-base">
                    {paragraph}
                  </p>
                ))}
                {section.pillars && (
                  <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {section.pillars.map((pillar) => (
                      <div key={pillar.title} className="rounded-2xl border border-ivory/10 bg-ivory/[0.02] p-5">
                        <h4 className="font-semibold text-ivory">{pillar.title}</h4>
                        <p className="mt-1.5 text-sm">{pillar.paragraph}</p>
                        <ul className="mt-2.5 list-inside list-disc space-y-1.5 text-sm">
                          {pillar.bullets.map((bullet) => (
                            <li key={bullet.label}>
                              <strong className="text-ivory">{bullet.label}:</strong> {bullet.text}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
                {section.bullets && (
                  <ul className="mt-3 grid gap-3 md:grid-cols-2">
                    {section.bullets.map((bullet) => (
                      <li key={bullet.label} className="rounded-xl border border-ivory/8 bg-ivory/[0.02] p-4 text-sm">
                        <strong className="text-ivory">{bullet.label}:</strong> {bullet.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </CircleProvider>
  );
}
