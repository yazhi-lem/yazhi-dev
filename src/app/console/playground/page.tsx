import { Suspense } from "react";
import { PlaygroundPage } from "@/components/console/pages/PlaygroundPage";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PlaygroundPage />
    </Suspense>
  );
}
