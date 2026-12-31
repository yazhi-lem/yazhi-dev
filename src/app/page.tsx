import { HomeCanvas } from "@/components/home/HomeCanvas";
import { NewYearBursts } from "@/components/home/NewYearBursts";

/** The home screen is a blank canvas with the Yazhi mark, and nothing
    else, apart from the New Year bursts in early January 2027. About,
    Services and Contact keep their own routes. */
export default function Home() {
  return (
    <>
      <HomeCanvas />
      <NewYearBursts />
    </>
  );
}
