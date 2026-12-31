import { LogoMark } from "@/components/ui/LogoMark";

/** The home screen: a blank ink canvas with the Yazhi mark, its three
    bubbles, floating in the middle. Nothing else. The heading is the mark
    itself, so screen readers hear "Yazhi". Styles live in globals.css
    ("the home canvas"). */
export function HomeCanvas() {
  return (
    <main className="home-canvas">
      <h1 className="m-0">
        <LogoMark size={144} className="home-mark" />
      </h1>
    </main>
  );
}
