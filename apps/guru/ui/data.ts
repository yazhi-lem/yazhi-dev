import { CITES, CHAPTERS, NOTEBOOKS, SOURCES, sourceById, type Chapter, type Cite, type Notebook } from "../samples";

export const notebookOf = (id: string): Notebook => NOTEBOOKS.find((n) => n.id === id) ?? NOTEBOOKS[0];
export const chaptersOf = (notebook: string): Chapter[] => CHAPTERS.filter((c) => c.notebook === notebook);
export const chapterOf = (id: string): Chapter | undefined => CHAPTERS.find((c) => c.id === id);
export const citeOf = (id: string): Cite | undefined => CITES[id];
export const pagesOf = (chapter: Chapter): Cite[] => chapter.pages.map((id) => CITES[id]).filter(Boolean);
export const sourceName = (citeId: string): string => {
  const cite = CITES[citeId];
  return cite ? sourceById(cite.source).name : "";
};
export const readyBooks = (): Notebook[] => NOTEBOOKS.filter((n) => n.state === "ready");

/** The chapter a cited page belongs to, for "open this page" links. */
export function chapterForCite(citeId: string): { chapter: Chapter; page: number } | undefined {
  for (const chapter of CHAPTERS) {
    const page = chapter.pages.indexOf(citeId);
    if (page >= 0) return { chapter, page };
  }
  return undefined;
}

export const sourceCount = (notebook: string) => SOURCES.filter((s) => s.notebooks.includes(notebook) && s.status === "searchable").length;
