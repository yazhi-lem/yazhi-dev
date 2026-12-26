import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { LINKS } from "@/lib/content";
import { LOCALE_COOKIE, readLocaleFromCookies } from "@/lib/locale-cookie";
import { siteCopy } from "@/lib/site-copy";
import { hubBubbles } from "@/lib/community/hub";
import { bubbleLanguages, COMMUNITY_LANGUAGES, communityLanguage, hubLanguageFilter } from "@/lib/community/languages";
import type { BubbleVersion } from "@/lib/api/types";

/** /hub — the builder hub: published bubbles from the community registry,
    browsable by any of India's 22 scheduled languages.

    Thin route: the registry read is `hubBubbles()` (src/lib/community/hub.ts),
    the language list is `COMMUNITY_LANGUAGES`. Request-time because the
    filter lives in the query string and the registry changes on publish.
    Works without JavaScript: the filter is links, the search is a GET form.

    Three states, all explicit: results, an empty registry (with the path to
    publish the first bubble), and an unreachable registry (said plainly). */

export const dynamic = "force-dynamic";

async function requestLocale() {
  const jar = await cookies();
  return readLocaleFromCookies(jar.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  const t = siteCopy(await requestLocale());
  return { title: t("site.hub.metadataTitle"), description: t("site.hub.intro") };
}

type HubSearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const MAX_Q = 200;

function hubHref(lang?: string, q?: string): string {
  const params = new URLSearchParams();
  if (lang) params.set("lang", lang);
  if (q) params.set("q", q);
  const s = params.toString();
  return s ? `/hub?${s}` : "/hub";
}

const API_GUIDE = `${LINKS.github}/yazhi-dev/blob/main/docs/API.md`;
const chip =
  "inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]";

export default async function HubPage({ searchParams }: { searchParams: HubSearchParams }) {
  const locale = await requestLocale();
  const t = siteCopy(locale);
  const params = await searchParams;
  const language = hubLanguageFilter(first(params.lang));
  const q = first(params.q)?.trim().slice(0, MAX_Q) || undefined;

  const result = await hubBubbles({ lang: language?.tag, q });

  return (
    <main lang={locale} className="mx-auto max-w-5xl px-6 pb-24 pt-24 text-ivory">
      <Link href="/" className="text-sm text-ivory-dim transition-colors hover:text-ivory">
        {t("site.about.backLink")}
      </Link>

      <h1 className="mt-8 font-display text-3xl font-semibold">{t("site.hub.title")}</h1>
      <p className="mt-4 max-w-prose leading-relaxed text-ivory-dim">{t("site.hub.intro")}</p>

      {/* ── language filter ─────────────────────────────────────────── */}
      <section aria-labelledby="hub-languages" className="mt-10">
        <h2 id="hub-languages" className="font-display text-lg font-semibold">
          {t("site.hub.languages")}
        </h2>
        <p className="mt-1 max-w-prose text-sm text-ivory-dim">{t("site.hub.languagesNote")}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          <li>
            <Link
              href={hubHref(undefined, q)}
              aria-current={!language ? "page" : undefined}
              className={`${chip} ${!language ? "border-[color:var(--accent)] text-ivory" : "border-white/15 text-ivory-dim hover:text-ivory"}`}
            >
              {t("site.hub.allLanguages")}
            </Link>
          </li>
          {COMMUNITY_LANGUAGES.map((l) => {
            const active = language?.tag === l.tag;
            return (
              <li key={l.tag}>
                <Link
                  href={hubHref(l.tag, q)}
                  aria-current={active ? "page" : undefined}
                  aria-label={l.native === l.en ? l.en : `${l.native} — ${l.en}`}
                  className={`${chip} ${active ? "border-[color:var(--accent)] text-ivory" : "border-white/15 text-ivory-dim hover:text-ivory"}`}
                >
                  <span lang={l.tag} dir={l.dir}>{l.native}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── search ──────────────────────────────────────────────────── */}
      <form action="/hub" method="get" role="search" className="mt-8 flex max-w-xl gap-2">
        {language && <input type="hidden" name="lang" value={language.tag} />}
        <label htmlFor="hub-q" className="sr-only">{t("site.hub.search")}</label>
        <input
          id="hub-q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={MAX_Q}
          placeholder={t("site.hub.search")}
          className="min-h-11 flex-1 rounded-full border border-white/15 bg-white/[0.03] px-4 text-ivory placeholder:text-ivory-dim/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--accent)]"
        />
        <button
          type="submit"
          className="min-h-11 rounded-full border border-[color:var(--accent)] px-5 text-sm text-ivory transition-colors hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]"
        >
          {t("site.hub.searchButton")}
        </button>
      </form>

      {/* ── results ─────────────────────────────────────────────────── */}
      <section aria-labelledby="hub-results" className="mt-10" aria-live="polite">
        {result.state === "error" ? (
          <div role="alert" className="rounded-2xl border border-white/15 bg-white/[0.03] p-6">
            <h2 id="hub-results" className="font-display text-lg font-semibold">{t("site.hub.errorTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ivory-dim">{t("site.hub.errorBody")}</p>
            <Link href={hubHref(language?.tag, q)} className="mt-4 inline-block text-sm text-[color:var(--accent)] hover:underline">
              {t("site.hub.retry")}
            </Link>
          </div>
        ) : result.bubbles.length === 0 ? (
          <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-6">
            <h2 id="hub-results" className="font-display text-lg font-semibold">{t("site.hub.emptyTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ivory-dim">{t("site.hub.emptyBody")}</p>
          </div>
        ) : (
          <>
            <h2 id="hub-results" className="font-display text-lg font-semibold">
              {language
                ? t("site.hub.resultsIn", { count: String(result.bubbles.length), language: language.native })
                : t("site.hub.results", { count: String(result.bubbles.length) })}
            </h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {result.bubbles.map((b) => (
                <BubbleCard key={b.id} version={b} t={t} />
              ))}
            </ul>
            {result.more && <p className="mt-4 text-sm text-ivory-dim">{t("site.hub.more")}</p>}
          </>
        )}
      </section>

      {/* ── build one ───────────────────────────────────────────────── */}
      <section aria-labelledby="hub-build" className="mt-16 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 id="hub-build" className="font-display text-xl font-semibold">{t("site.hub.buildTitle")}</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ivory-dim">
          {[0, 1, 2, 3].map((i) => (
            <li key={i}>{t(`site.hub.build.${i}`)}</li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <a href={API_GUIDE} target="_blank" rel="noopener noreferrer" className="text-[color:var(--accent)] hover:underline">
            {t("site.hub.guide")}
          </a>
          <Link href="/bubble" className="text-[color:var(--accent)] hover:underline">
            {t("site.hub.ui")}
          </Link>
          <a href={LINKS.discord} target="_blank" rel="noopener noreferrer" className="text-[color:var(--accent)] hover:underline">
            {t("site.hub.discord")}
          </a>
        </div>
      </section>
    </main>
  );
}

function BubbleCard({ version, t }: { version: BubbleVersion; t: ReturnType<typeof siteCopy> }) {
  const m = version.manifest;
  const langs = bubbleLanguages(version);
  const forkedFrom = m.schema === "yazhi.bubble/v1" ? m.forkedFrom : undefined;
  const runtime = m.runtime.prefer;

  return (
    <li className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h3 className="font-display text-lg font-semibold">
        {m.taName ? (
          <>
            <span lang="ta">{m.taName}</span>
            <span className="text-ivory-dim"> · </span>
            {m.name}
          </>
        ) : (
          m.name
        )}
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-ivory-dim">{m.description}</p>

      {langs.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t("site.hub.languages")}>
          {langs.map((tag) => {
            const l = communityLanguage(tag);
            return (
              <li key={tag} className="rounded-full border border-white/10 px-2.5 py-0.5 text-xs text-ivory-dim">
                {l ? <span lang={l.tag} dir={l.dir}>{l.native}</span> : tag}
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-3 text-xs text-ivory-dim/80">
        {t("site.hub.version", { version: version.version })}
        {" · "}
        {t("site.hub.runsOn", { runtime: t(`site.hub.runtime.${runtime}`) })}
        {" · "}
        {version.signature ? t("site.hub.verified") : t("site.hub.unsigned")}
        {m.author?.name ? ` · ${m.author.name}` : ""}
      </p>
      {forkedFrom && (
        <p className="mt-1 text-xs text-ivory-dim/80">{t("site.hub.forkedFrom", { name: forkedFrom.id })}</p>
      )}

      <Link
        href={`/app?b=${encodeURIComponent(m.id)}`}
        className="mt-auto pt-4 text-sm text-[color:var(--accent)] hover:underline"
      >
        {t("site.hub.open")}
      </Link>
    </li>
  );
}
