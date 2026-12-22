import type { BillStatusEnum } from "../../../shared/types";
import {
  getCurrentStep,
  isStepDone,
  miniResultLabel,
  skipsDeliberation,
} from "../../../shared/utils/bill-progress";

// 結果の段は、決まったら結果そのものを出す
const RESULT_LABELS: Partial<Record<BillStatusEnum, string>> = {
  approved: "可決",
  rejected: "否決",
  adopted: "採択",
  partially_adopted: "趣旨採択",
  reported: "了承",
};

/**
 * 議案カード用の、審議の進み具合の小さな図（議案ページの図を簡単にしたもの）
 */
export function BillStatusMini({
  status,
  resultLabel,
}: {
  status: BillStatusEnum;
  /** 結果の言葉を差し替えるとき（撤回・不採択など・getResultLabel） */
  resultLabel?: string | null;
}) {
  const current = getCurrentStep(status);
  const skipped = skipsDeliberation(status, resultLabel);
  const labels = [
    "上程",
    "委員会",
    "本会議",
    resultLabel ?? RESULT_LABELS[status] ?? "結果",
  ];

  return (
    <div
      className="w-full max-w-[340px] px-6 pb-1"
      role="img"
      aria-label={
        skipped
          ? `審議の進み具合：上程のあと、${labels[3]}`
          : `審議の進み具合：${labels.slice(0, Math.max(current, 1)).join("、")}${current === 0 ? "の前" : "まで"}`
      }
    >
      <div className="relative flex justify-between">
        {/* 線（点の中心から中心まで） */}
        <div className="absolute top-[5px] left-0 right-0 h-0.5 bg-gray-300" />
        {current > 1 && !skipped && (
          <div
            className="absolute top-[5px] left-0 h-0.5 bg-primary"
            style={{
              width: `${((current - 1) / 3) * 100}%`,
            }}
          />
        )}
        {labels.map((label, i) => {
          const step = i + 1;
          const done = isStepDone(step, current, skipped);
          const isCurrent = step === current;
          return (
            <div
              key={label}
              className="relative flex w-0 flex-col items-center"
            >
              <span
                className={`block rounded-full ${
                  isCurrent ? "h-3.5 w-3.5 -mt-[1px]" : "h-3 w-3"
                } ${done ? "bg-primary" : "bg-gray-300"}`}
              />
              <span
                className={`mt-1 whitespace-nowrap text-xs ${
                  isCurrent
                    ? "font-bold text-black"
                    : done
                      ? "text-black"
                      : "text-gray-500"
                }`}
              >
                {miniResultLabel(label)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
