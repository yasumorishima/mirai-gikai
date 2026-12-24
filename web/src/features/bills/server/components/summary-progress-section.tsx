import { ListChecks } from "lucide-react";
import {
  FOLD_SUMMARY_CLASS,
  FOLD_SUMMARY_GIST_CLASS,
  FoldMark,
} from "@/components/fold-mark";
import { IconLabel } from "@/components/icon-label";
import { withWesternYear } from "@/features/council-sessions/shared/utils/group-sessions-by-year";
import { Phrased } from "@/lib/phrase/phrased";
import type { SummaryProgress } from "../../shared/utils/summary-progress";

interface SummaryProgressSectionProps {
  progress: SummaryProgress | null;
}

/**
 * 要約の進み具合（トップページ）。要約は新しい定例会から順に毎日足している
 */
export function SummaryProgressSection({
  progress,
}: SummaryProgressSectionProps) {
  if (!progress || progress.total === 0) {
    return null;
  }
  const { total, summarized } = progress;
  const explanation = <Explanation progress={progress} />;

  // 全部そろったら棒は要らないので、ほかの欄と同じように畳む
  if (summarized === total) {
    return (
      <section
        aria-labelledby="summary-progress-heading"
        className="rounded-2xl border border-mirai-panel bg-white"
      >
        <details className="text-sm leading-relaxed text-black">
          <summary className={FOLD_SUMMARY_GIST_CLASS}>
            <h2
              id="summary-progress-heading"
              className="text-lg font-bold leading-[1.48]"
            >
              <IconLabel icon={ListChecks}>議案の要約について</IconLabel>
            </h2>
            <span className="row-span-2">
              <FoldMark />
            </span>
            <span className="text-sm text-mirai-text">
              <Phrased
                text={`${total.toLocaleString("ja-JP")}件の議案すべてに要約があります`}
              />
            </span>
          </summary>
          <div className="px-4 pb-4">{explanation}</div>
        </details>
      </section>
    );
  }

  // 切り捨て（100% を早く見せない）。1 件でもあれば棒が見えるよう最小 1%
  const percent =
    summarized > 0 ? Math.max(1, Math.floor((summarized / total) * 100)) : 0;

  return (
    <section
      aria-labelledby="summary-progress-heading"
      className="flex flex-col gap-3 rounded-2xl border border-mirai-panel bg-white p-5"
    >
      <h2
        id="summary-progress-heading"
        className="text-lg font-bold text-black leading-[1.48]"
      >
        <IconLabel icon={ListChecks}>議案の要約の進み具合</IconLabel>
      </h2>
      <p className="text-base text-black">
        要約がある議案{" "}
        <span className="font-bold">{summarized.toLocaleString("ja-JP")}</span>
        件 ／ 全{total.toLocaleString("ja-JP")}件
      </p>
      <div
        role="progressbar"
        aria-label="要約がある議案の割合"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={summarized}
        aria-valuetext={`${total}件中${summarized}件`}
        className="h-2 w-full overflow-hidden rounded-full bg-mirai-progress-track forced-colors:border"
      >
        <div
          className="h-full rounded-full bg-mirai-progress-fill forced-colors:bg-[CanvasText]"
          style={{ width: `${percent}%` }}
        />
      </div>
      {/* 説明は畳んでおき、知りたい人だけ開く */}
      <details className="text-sm leading-relaxed text-black">
        <summary className={FOLD_SUMMARY_CLASS}>
          <span>要約と件数の説明</span>
          <FoldMark />
        </summary>
        <div className="mt-2">{explanation}</div>
      </details>
    </section>
  );
}

/** 要約の種類と、どの定例会の議案まで要約があるか */
function Explanation({ progress }: { progress: SummaryProgress }) {
  const { total, summarized, completeSinceName, inProgress } = progress;
  return (
    <div className="flex flex-col gap-2">
      <p>
        <Phrased text="要約は、ふつうの説明と、くわしい説明の2つがあります。上の「詳しく」のスイッチで切り替えられます。" />
      </p>
      {progress.oldestSessionName && progress.newestSessionName && (
        <p>
          <Phrased
            text={`数えているのは${withWesternYear(progress.oldestSessionName)}から${withWesternYear(progress.newestSessionName)}までの議案です。`}
          />
        </p>
      )}
      {/* 全部そろったら、見出しの下の一言と同じ話になるので出さない */}
      {summarized < total && (
        <p>
          <Phrased
            text={
              (completeSinceName
                ? `${withWesternYear(completeSinceName)}以降の議案には、すべて要約があります。`
                : "") +
              (inProgress
                ? `いまは${withWesternYear(inProgress.name)}の議案の要約を作っています（${inProgress.total}件中${inProgress.done}件）。それより前の定例会も、新しいものから順に毎日足していきます。`
                : "")
            }
          />
        </p>
      )}
    </div>
  );
}
