import { Route } from "lucide-react";
import { IconLabel } from "@/components/icon-label";
import Link from "@/components/link";
import type { NextPlenary } from "@/features/council-sessions/shared/utils/council-schedule";
import { routes } from "@/lib/routes";
import type { BillStatusEnum } from "../../../shared/types";
import {
  calculateProgressWidth,
  getCurrentStep,
  getOrderedSteps,
  getSkippedStages,
  isStepDone,
  isUndecided,
  lastStepLabel,
  miniProgressLabel,
  NO_COMMITTEE_NOTE,
  progressNote,
} from "../../../shared/utils/bill-progress";

interface BillStatusProgressProps {
  status: BillStatusEnum;
  statusNote?: string | null;
  /** 結果の言葉を差し替えるとき（撤回・不採択など・getResultLabel） */
  resultLabel?: string | null;
  /** 議案の正式な名前（委員会にかけない議案を見分けるのに使う） */
  billName: string;
  /** 賛否の記録に委員会の報告が無い（decidedWithoutCommittee） */
  noCommittee?: boolean;
  /** まだ決まっていない議案で出す、次の本会議の日（分からなければ null） */
  nextPlenary?: NextPlenary | null;
  /** 呼び方（請願なら「請願」） */
  noun?: string;
  /** 審査を任された委員会の名前 */
  committee?: string | null;
}

interface ProgressStepProps {
  label: string;
  stepNumber: number;
  currentStep: number;
  isActive: boolean;
  isPreparing: boolean;
}

// 基本ステップ定義（地方議会: 一院制）
const BASE_STEPS = [
  { label: "議案\n上程" },
  { label: "委員会\n審査" },
  { label: "本会議\n採決" },
  { label: "可決\n/否決" },
] as const;

// ステータスラベル
const STATUS_LABELS: Record<BillStatusEnum, string> = {
  preparing: "議案上程前",
  submitted: "結果待ち",
  in_committee: "委員会審査中",
  plenary_session: "本会議採決中",
  approved: "可決",
  rejected: "否決",
  adopted: "採択",
  partially_adopted: "趣旨採択",
  reported: "了承",
};

// プログレスステップコンポーネント
function ProgressStep({
  label,
  stepNumber,
  currentStep,
  isActive,
  isPreparing,
}: ProgressStepProps) {
  const isCurrentStep = isActive && stepNumber === currentStep;

  return (
    <div className="flex flex-col items-center">
      {/* ドット */}
      <div
        className={`w-3 h-3 rounded-full border transition-all duration-300 ${
          isActive
            ? "bg-mirai-mark border-mirai-mark forced-colors:bg-[CanvasText]"
            : "bg-gray-300 border-gray-300"
        }`}
      >
        {/* 現在のステップを強調 */}
        {isCurrentStep && (
          <div className="w-5 h-5 bg-mirai-main forced-colors:bg-[CanvasText] rounded-full -mt-[5px] -ml-[5px]" />
        )}
      </div>

      {/* ラベル */}
      <div className="mt-2">
        <span
          className={`flex flex-col text-sm leading-6 big-text:text-xs whitespace-pre-line text-center ${
            isActive && !isPreparing ? "text-black" : "text-gray-500"
          } ${isCurrentStep ? "font-bold" : "font-normal"}`}
        >
          <span>{label}</span>
        </span>
      </div>
    </div>
  );
}

export function BillStatusProgress({
  status,
  statusNote,
  resultLabel,
  billName,
  noCommittee,
  nextPlenary,
  noun = "議案",
  committee,
}: BillStatusProgressProps) {
  const isPreparing = status === "preparing";
  const currentStep = getCurrentStep(status);
  const skipped = getSkippedStages(status, resultLabel, billName, noCommittee);
  const statusMessage = resultLabel ?? STATUS_LABELS[status] ?? "";
  const note = progressNote(statusNote, resultLabel);

  const getStepState = (stepNumber: number): "active" | "inactive" => {
    if (isPreparing) return "inactive";
    return isStepDone(stepNumber, currentStep, skipped) ? "active" : "inactive";
  };

  const orderedSteps = getOrderedSteps(
    BASE_STEPS.map(({ label }) => ({ label: label.replace("議案", noun) }))
  );
  // 撤回・取り下げ・報告の了承は、線を上程の段までにする（審査・採決を通っていない）
  const progressWidth = calculateProgressWidth(
    skipped === "deliberation" ? 1 : currentStep
  );

  return (
    <>
      <h2 className="text-[1.375rem] font-bold mb-4">
        <IconLabel icon={Route}>審議の進み具合</IconLabel>
      </h2>
      <div className="bg-white rounded-lg border px-2 py-4 [print-color-adjust:exact] md:p-6">
        <div className="flex flex-col items-center gap-3">
          {/* プログレスライン */}
          {/* 段の名前が並んでいるだけでは、読み上げでどこまで進んだか分からないので、文にして渡す */}
          <div
            className="relative w-full max-w-md"
            role="img"
            aria-label={miniProgressLabel(
              ["上程", "委員会", "本会議", statusMessage],
              currentStep,
              skipped
            )}
          >
            {/* 背景ライン */}
            <div className="absolute top-[5.5px] left-0 w-full h-[1px] bg-gray-300" />

            {/* アクティブライン */}
            {!isPreparing && currentStep > 0 && (
              <div
                className="absolute top-[5px] left-0 h-0.5 bg-mirai-mark forced-colors:bg-[CanvasText] transition-all duration-300"
                style={{ width: `${Math.min(progressWidth, 100)}%` }}
              />
            )}

            {/* ステップドット */}
            <div className="relative flex justify-around">
              {orderedSteps.map((step, index) => {
                const stepNumber = index + 1;
                const isActive = getStepState(stepNumber) === "active";

                return (
                  <ProgressStep
                    key={stepNumber}
                    label={
                      stepNumber === orderedSteps.length
                        ? lastStepLabel(status, resultLabel, step.label)
                        : step.label
                    }
                    stepNumber={stepNumber}
                    currentStep={currentStep}
                    isActive={isActive}
                    isPreparing={isPreparing}
                  />
                );
              })}
            </div>
          </div>

          {/* ステータス備考 */}
          {committee && (
            <p className="w-full text-center text-sm text-mirai-text">
              <span className="inline-block">審査を任された委員会：</span>
              <span className="inline-block max-w-full [overflow-wrap:anywhere]">
                {committee}
              </span>
            </p>
          )}
          {note && <p className="text-sm text-gray-600 text-center">{note}</p>}
          {skipped === "committee" && (
            <p className="text-sm text-gray-600 text-center">
              {NO_COMMITTEE_NOTE}
            </p>
          )}

          {isUndecided(status) && (
            <div className="flex flex-col items-center gap-1 text-center text-sm text-mirai-text">
              <p>結果は、市が公表したあとに載せます。</p>
              {nextPlenary && (
                // 中の Link が働くように p にしない（ふりがなが p の中身を書き換える）
                <div className="flex flex-wrap items-center justify-center gap-x-2">
                  <span>
                    {nextPlenary.daysLeft === 0
                      ? "今日は本会議の日です。"
                      : `次の本会議は${nextPlenary.dateLabel}です。`}
                  </span>
                  <Link
                    href={routes.schedule()}
                    className="inline-flex min-h-11 items-center font-medium underline underline-offset-2"
                  >
                    日程を見る
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
