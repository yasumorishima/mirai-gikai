/** 議案で変わる条例（ordinance-changes.json）だけを作り直す（ふだんは scrape.ts が作り直す） */
import { writeOrdinanceChanges } from "./ordinance-changes";
import { fetchBytes, sleep, WAIT_MS } from "./scrape";

console.log(
  await writeOrdinanceChanges(async (url) => {
    await sleep(WAIT_MS);
    return fetchBytes(url);
  })
);
