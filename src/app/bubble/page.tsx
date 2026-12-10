import type { Metadata } from "next";
import { BubbleGallery } from "@/components/bubble/BubbleGallery";

export const metadata: Metadata = {
  title: "Bubble UI — the small, calm library",
  description:
    "Yazhi's Bubble UI: Material 3 roles, the shadcn/ui Bubble composition and the Guru shell, on one page. The old library was removed.",
};

/** /bubble — the live library. One page, the whole set: foundations,
    conversation, controls and surfaces. The builder docs that used to live
    here were retired with the components they described. */
export default function BubblePage() {
  return <BubbleGallery />;
}
