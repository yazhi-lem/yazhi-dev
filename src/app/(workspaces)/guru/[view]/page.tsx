import { notFound } from "next/navigation";
import { GuruApp, type GuruParams } from "@yazhi/apps/guru/ui/GuruApp";
import { GURU_VIEWS } from "@yazhi/apps/guru/meta";
import { viewMetadata, viewParams } from "@/lib/workspace-routes";

export const dynamicParams = false;
export const generateStaticParams = viewParams("guru");
export const generateMetadata = viewMetadata("guru");

/** One Guru screen, at its own address. The home view lives at /guru, so it
    is not repeated here. */
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ view: string }>;
  searchParams: Promise<GuruParams>;
}) {
  const { view } = await params;
  if (!GURU_VIEWS.includes(view as (typeof GURU_VIEWS)[number]) || view === "home") notFound();
  const search = await searchParams;
  return <GuruApp view={view} params={search} />;
}
