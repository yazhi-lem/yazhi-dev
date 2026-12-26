import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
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
    title: t("site.services.title"),
    description: t("site.services.description"),
  };
}

const PRODUCTS = [
  { titleKey: "site.services.yazh.title", bodyKey: "site.about.building.yazh" },
  { titleKey: "site.services.adhan.title", bodyKey: "site.about.building.adhan" },
  { titleKey: "site.services.sangam.title", bodyKey: "site.about.building.sangam" },
] as const;

/** The three products, one sovereign foundation. A short public page for
    the Services link in the bar. */
export default async function ServicesPage() {
  const locale = await requestLocale();
  const t = siteCopy(locale);

  return (
    <CircleProvider>
      <Navbar />
      <main
        lang={locale}
        className="mx-auto w-full max-w-[110rem] px-6 pb-16 pt-24 text-ivory sm:px-8 lg:px-12"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-ivory-dim transition-colors hover:text-ivory">
              {t("site.about.backLink")}
            </Link>

            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              {t("site.services.title")}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ivory-dim sm:text-base">{t("site.services.intro")}</p>
          </div>

          <Link
            href="/contact"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-gold px-6 text-sm font-semibold text-night transition-colors hover:bg-ivory"
          >
            {t("site.services.cta")} →
          </Link>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {PRODUCTS.map((product, index) => (
            <section
              key={product.titleKey}
              className="flex flex-col justify-between rounded-3xl border border-ivory/10 bg-ivory/[0.03] p-7 transition-colors hover:border-ivory/20"
            >
              <div>
                <p className="font-mono text-xs text-ivory-dim">0{index + 1}</p>
                <h2 className="mt-3 font-display text-xl font-semibold leading-snug text-ivory sm:text-2xl">
                  {t(product.titleKey)}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-ivory-dim sm:text-base">{t(product.bodyKey)}</p>
              </div>
            </section>
          ))}
        </div>
      </main>
    </CircleProvider>
  );
}
