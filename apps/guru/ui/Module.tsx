"use client";
/** The Guru app as a module, for hosts that already own the page (the /app
    canvas). The rail and the page head belong to the host there, so the app
    renders its screens only. */
import type { ModuleContext } from "@yazhi/workspace";
import { GuruApp } from "./GuruApp";

export function GuruScreenModule({ ctx }: { ctx: ModuleContext }) {
  return <GuruApp view={ctx.view.id} embedded />;
}
