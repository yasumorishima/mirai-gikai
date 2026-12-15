import { ExternalLink } from "lucide-react";
import { Phrased } from "@/lib/phrase/phrased";

/** 横浜市会「定例会・委員会の予定」（今の回・次の回の日程。市のサイト） */
const CITY_SCHEDULE_URL =
  "https://www.city.yokohama.lg.jp/shikai/nittei/yotei/nittei.html";

/**
 * 「定例会とは」の短い説明（畳んでおき、知りたい人だけ開く）。
 * 会期ごとに議案の提出日がばらばらな理由と、結果・要約がいつ入るかを書く。
 */
export function AboutCouncilSessions() {
  return (
    <details className="group rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed text-black">
      <summary className="cursor-pointer select-none font-bold text-primary-accent py-1">
        定例会とは
      </summary>
      <div className="mt-2 flex flex-col gap-2">
        <p>
          <Phrased text="横浜市会は、年に4回、定例会を開きます。第1回は1〜3月ごろ（次の年度の予算を決めます）、第2回は5〜6月ごろ、第3回は9〜10月ごろ、第4回は秋から12月です。時期は年によって前後します。急いで決めることがあるときは、臨時会を開きます。" />
        </p>
        <p>
          <Phrased text="議案は、会期の初日だけでなく、途中の本会議でも出されます。そのため、同じ回の議案でも提出日が違います。" />
        </p>
        <p>
          <Phrased text="議案の結果は、本会議で決まります。市のサイトに結果が載ったあと、このサイトにも順に入れています。要約は毎日少しずつ作っています。" />
        </p>
        <p>
          本会議の日付は、
          <a
            href={CITY_SCHEDULE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline"
          >
            横浜市会の「定例会・委員会の予定」のページ（市のサイト）
            <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline" />
          </a>
          で見られます。
        </p>
      </div>
    </details>
  );
}
