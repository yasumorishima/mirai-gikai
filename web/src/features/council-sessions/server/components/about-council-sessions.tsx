import { FOLD_SUMMARY_CLASS, FoldMark } from "@/components/fold-mark";
import Link from "@/components/link";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";

/**
 * 「定例会とは」の短い説明（畳んでおき、知りたい人だけ開く）。
 * 会期ごとに議案の提出日がばらばらな理由と、結果・要約がいつ入るかを書く。
 */
export function AboutCouncilSessions() {
  return (
    <details className="rounded-2xl border border-mirai-panel bg-white px-4 py-1 text-sm leading-relaxed text-black">
      <summary className={FOLD_SUMMARY_CLASS}>
        <span>定例会とは</span>
        <FoldMark />
      </summary>
      <div className="mt-2 mb-3 flex flex-col gap-2">
        <p>
          <Phrased text="横浜市会は、年に4回、定例会を開きます。第1回は1〜3月ごろ（次の年度の予算を決めます）、第2回は5〜6月ごろ、第3回は9〜10月ごろ、第4回は秋から12月です。時期は年によって前後します。急いで決めることがあるときは、臨時会を開きます。" />
        </p>
        <p>
          <Phrased text="議案は、会期の初日だけでなく、途中の本会議でも出されます。そのため、同じ回の議案でも提出日が違います。" />
        </p>
        <p>
          <Phrased text="議案の結果は、本会議で決まります。市のサイトに結果が載ったあと、このサイトにも順に入れています。要約は毎日少しずつ作っています。" />
        </p>
        {/* <p> だと、ふりがなが中身を書き換えて Link が効かなくなる */}
        <div role="paragraph">
          <Phrased text="今の回と次の回の本会議の日付は、" />
          <Link href={routes.schedule()} className="font-medium underline">
            定例会の日程
          </Link>
          <Phrased text="のページにまとめています。" />
        </div>
      </div>
    </details>
  );
}
