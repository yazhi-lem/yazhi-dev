import { GuruApp, type GuruParams } from "@yazhi/apps/guru/ui/GuruApp";
import { viewMetadata } from "@/lib/workspace-routes";

export const generateMetadata = viewMetadata("guru");

/** /guru — the Guru app's home. Query strings carry a question or a page:
    `?q=` hands it to Ask, `?book=&chapter=&page=` opens the reader. */
export default async function Page({ searchParams }: { searchParams: Promise<GuruParams> }) {
  const params = await searchParams;
  return <GuruApp view="home" params={params} />;
}
