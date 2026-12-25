/** 指定管理者の一覧（managers.json）だけを作り直す（ふだんは scrape.ts が作り直す） */
import { writeManagers } from "./managers";
import { fetchBytes, sleep, WAIT_MS } from "./scrape";

console.log(
  await writeManagers(async (url) => {
    await sleep(WAIT_MS);
    return fetchBytes(url);
  })
);
