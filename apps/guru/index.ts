import { SHARED_MODULES, type ModuleDef, type WorkspaceManifest } from "@yazhi/workspace";
import { GURU_META } from "./meta";
import { GuruScreenModule } from "./ui/Module";

/** /guru draws its own shell (rail, page head, language switch); this module
    exists so the same screens can be mounted inside another host's page —
    the /app canvas — without a second rail. */
const APP: ModuleDef = {
  id: "guru.app",
  title: { ta: "குரு", en: "Guru" },
  about: {
    ta: "கேள், குருநூல்கள், பயிற்சி, சொற்கள், அமைப்புகள் — முழு செயலி.",
    en: "Ask, GuruBooks, practice, glossary and settings — the whole app.",
  },
  component: GuruScreenModule,
};

export const GURU: WorkspaceManifest = { ...GURU_META, modules: { ...SHARED_MODULES, "guru.app": APP } };
export { GURU_META };
