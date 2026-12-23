import { buildGameData } from "@/game/build-data";
import Game from "@/game/Game";

export default async function GamePage() {
  return (
    <>
      {/* Without scripts there is no city, so show the list it is made from. */}
      <noscript>
        <style>{`.sh-title,.sh-canvas{display:none!important}.sh-book[hidden]{display:block!important}`}</style>
      </noscript>
      <Game data={await buildGameData()} />
    </>
  );
}
