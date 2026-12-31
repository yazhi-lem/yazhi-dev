import { YazhiCanvas } from "@/components/home/YazhiCanvas";
import { NewYearBursts } from "@/components/home/NewYearBursts";

/** The home screen is the Yazhi intro and talk stages, with the New Year
    bursts over them in early January 2027. About, Services and Contact
    keep their own routes. */
export default function Home() {
  return (
    <>
      <YazhiCanvas />
      <NewYearBursts />
    </>
  );
}
