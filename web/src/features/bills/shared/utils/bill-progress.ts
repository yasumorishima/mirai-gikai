import type { BillStatusEnum } from "../types";
import {
  DROPPED_LABEL,
  NO_OBJECTION_LABEL,
  NO_OBJECTION_RESULT,
  WITHDRAWN_LABEL,
} from "./bill-result-label";

// ステップ番号マッピング（地方議会: 一院制）
const STATUS_TO_STEP: Record<BillStatusEnum, number> = {
  preparing: 0,
  submitted: 1,
  in_committee: 2,
  plenary_session: 3,
  approved: 4,
  rejected: 4,
  adopted: 4,
  partially_adopted: 4,
  reported: 4,
} as const;

// プログレス比率
const PROGRESS_RATIOS = [0, 1 / 8, 3 / 8, 5 / 8, 1] as const;

/**
 * ステータスとステータスノートからメッセージを生成する
 */
export function getStatusMessage(
  status: BillStatusEnum,
  statusNote: string | null | undefined
): string {
  if (status === "preparing") return "議案上程前";
  return statusNote || "";
}

/**
 * ステップ番号と現在のステップからステップの状態を判定する
 */
export function getStepState(
  stepNumber: number,
  currentStep: number,
  isPreparing: boolean
): "active" | "inactive" {
  if (isPreparing) return "inactive";
  return stepNumber <= currentStep ? "active" : "inactive";
}

/**
 * ステップ一覧をそのまま返す（地方議会は一院制のため順序変更なし）
 */
export function getOrderedSteps(
  baseSteps: readonly { readonly label: string }[]
): { label: string }[] {
  return baseSteps.map((s) => ({ label: s.label }));
}

/**
 * 現在のステップからプログレスバーの幅(%)を計算する
 */
export function calculateProgressWidth(currentStep: number): number {
  const ratio = PROGRESS_RATIOS[currentStep] ?? 0;
  return ratio * 100;
}

/**
 * 撤回・取り下げ（委員会の審査や本会議の採決をせずに終わった）か。
 * 結果の言葉（getResultLabel）で見分ける。
 */
export function isWithdrawnResult(
  resultLabel: string | null | undefined
): boolean {
  return resultLabel === WITHDRAWN_LABEL || resultLabel === DROPPED_LABEL;
}

/**
 * 委員会の審査も本会議の採決もせずに終わったか。撤回・取り下げと、報告の「了承」
 * （横浜市会では、179 条の専決処分の報告は委員会にかけて「承認」を採決するが、
 * 180 条の専決処分・繰越計算書・予算執行実績の報告は本会議に出すだけで、委員会にもかけず採決もしない）
 */
export function skipsDeliberation(
  status: BillStatusEnum,
  resultLabel: string | null | undefined
): boolean {
  return status === "reported" || isWithdrawnResult(resultLabel);
}

/**
 * その段が済んだか。審査も採決もせずに終わったもの（skipsDeliberation）は、
 * 上程と最後（結果）の段だけ済んだことにする（委員会・本会議の段を通ったように見せない）。
 */
export function isStepDone(
  stepNumber: number,
  currentStep: number,
  skipped: boolean
): boolean {
  if (skipped) return stepNumber === 1 || stepNumber === currentStep;
  return stepNumber <= currentStep;
}

/**
 * ステータスからステップ番号を取得する
 */
export function getCurrentStep(status: BillStatusEnum): number {
  return STATUS_TO_STEP[status] ?? 0;
}

/**
 * 議案ページの進み具合の、最後の段の文字。結果の言葉を差し替えたとき（撤回・不採択など）は
 * その言葉。報告の「了承」は可決・否決のどちらでもないので「了承」と出す
 */
export function lastStepLabel(
  status: BillStatusEnum,
  resultLabel: string | null | undefined,
  base: string
): string {
  // 長いので、ほかの段と同じ 2 行にする
  if (resultLabel === NO_OBJECTION_LABEL) return "異議なし\nと答申";
  if (resultLabel) return resultLabel;
  if (status === "reported") return "了承";
  return base;
}

/**
 * 議案ページの進み具合の札の下に出す備考。札の言葉と同じ意味の原文
 * （「撤回」や、「異議なしと答申」に対する「異議のない旨答申」）は重ねて出さない。
 */
export function progressNote(
  statusNote: string | null | undefined,
  resultLabel: string | null | undefined
): string | null {
  if (!statusNote || statusNote === resultLabel) return null;
  if (
    resultLabel === NO_OBJECTION_LABEL &&
    statusNote === NO_OBJECTION_RESULT
  ) {
    return null;
  }
  return statusNote;
}

/**
 * カードの小さな図の、結果の段の文字。1 行で狭いので、長い言葉は短くする
 */
export function miniResultLabel(resultLabel: string): string {
  return resultLabel === NO_OBJECTION_LABEL ? "異議なし" : resultLabel;
}
