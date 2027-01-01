import type { BillStatusEnum } from "../types";
import { getBillKind } from "./bill-kind";
import {
  CONSENT_LABEL,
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

/** 結果が決まった議案の、最後の段に出す言葉 */
export const RESULT_LABELS: Partial<Record<BillStatusEnum, string>> = {
  approved: "可決",
  rejected: "否決",
  adopted: "採択",
  partially_adopted: "趣旨採択",
  reported: "了承",
};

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

/** 通らなかった段：委員会だけ／委員会と本会議の採決の両方／なし */
export type SkippedStages = "none" | "committee" | "deliberation";

/** 委員会を通らなかった議案の図の下に出す説明 */
export const NO_COMMITTEE_NOTE =
  "委員会の審査はなく、本会議だけで決めた議案です。";

/**
 * 通らなかった段を見分ける。noCommittee は賛否の記録から分かったこと（decidedWithoutCommittee）で、
 * 議員提出議案はこれで見分ける。記録が無い議案でも、人事の議案（結果は「同意」だけに使う）と、人権擁護委員の
 * 候補者の推薦の諮問は、委員会にかけず本会議だけで決める。市の委員会付託区分表と賛否の一覧が
 * ある会期では、表に 1 件も載らず、委員会の報告も無い（ほかの諮問は総務の委員会などにかかる）。
 */
export function getSkippedStages(
  status: BillStatusEnum,
  resultLabel: string | null | undefined,
  billName: string,
  noCommittee = false
): SkippedStages {
  if (skipsDeliberation(status, resultLabel)) return "deliberation";
  // 結果が決まる前は「本会議だけで決めた」と言えない（賛否の記録が先に入ることがある）
  if (noCommittee && getCurrentStep(status) === 4) return "committee";
  if (resultLabel === CONSENT_LABEL) return "committee";
  if (resultLabel === NO_OBJECTION_LABEL && billName.includes("人権擁護委員")) {
    return "committee";
  }
  return "none";
}

/**
 * その段が済んだか。通らなかった段（getSkippedStages）は済んだことにしない。
 * 審査も採決もせずに終わったものは、上程と最後（結果）の段だけ済みになる。
 */
export function isStepDone(
  stepNumber: number,
  currentStep: number,
  skipped: SkippedStages
): boolean {
  if (skipped === "deliberation") {
    return stepNumber === 1 || stepNumber === currentStep;
  }
  if (skipped === "committee" && stepNumber === 2) return false;
  return stepNumber <= currentStep;
}

/** カードの小さな図の読み上げ文。通らなかった段は読まない */
export function miniProgressLabel(
  labels: readonly string[],
  currentStep: number,
  skipped: SkippedStages
): string {
  if (skipped === "deliberation") {
    return `審議の進み具合：上程のあと、${labels[3]}`;
  }
  if (currentStep === 0) return `審議の進み具合：${labels[0]}の前`;
  const done = labels.filter((_, i) => isStepDone(i + 1, currentStep, skipped));
  // 委員会・本会議の途中は、その段が済んだように聞こえない言い方にする
  if (currentStep === 2 || currentStep === 3) {
    return `審議の進み具合：${done.slice(0, -1).join("、")}が済み、いまは${done.at(-1)}`;
  }
  const note = skipped === "committee" ? "（委員会の審査はなし）" : "";
  return `審議の進み具合：${done.join("、")}まで${note}`;
}

/**
 * ステータスからステップ番号を取得する
 */
export function getCurrentStep(status: BillStatusEnum): number {
  return STATUS_TO_STEP[status] ?? 0;
}

/** まだ結果が決まっていないか（継続審査も含む） */
export function isUndecided(status: BillStatusEnum): boolean {
  return getCurrentStep(status) < 4;
}

/**
 * まだ決まっていない議案に、日付を出してよい会期。議案が出た会期だけにする
 * （結果の反映を待っている議案に、次の会期の日を出すと、その日に決まるように読めるため）。
 * 継続審査の議案は、次の会期でも審査されるので絞らない。
 */
export function plenarySessionsForBill<T extends { slug: string }>(
  sessions: readonly T[],
  status: BillStatusEnum,
  sessionSlug: string | null | undefined
): T[] {
  if (status === "in_committee") return [...sessions];
  return sessions.filter((s) => s.slug === sessionSlug);
}

/**
 * まだ決まっていないときの最後の段の文字。請願は採択か不採択。
 * 決算（認定）・人事（同意）・報告（了承・承認）・諮問（答申）は可決・否決と言わないので「結果」
 */
export function pendingResultLabel(
  billName: string,
  billNumber: string | null | undefined
): string {
  const number = billNumber ?? "";
  const kind = getBillKind({ name: billName, bill_number: number });
  if (kind === "petition") return "採択\n/不採択";
  if (
    kind === "settlement" ||
    kind === "personnel" ||
    /報第|諮問/.test(number)
  ) {
    return "結果";
  }
  return "可決\n/否決";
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
  return RESULT_LABELS[status] ?? base;
}

/**
 * 議案ページの進み具合の札の下に出す備考。札の言葉と同じ意味の原文
 * （「撤回」や、「異議なしと答申」に対する「異議のない旨答申」）は重ねて出さない。
 * 「継続審査」だけでは何のことか分からないので、文にする。
 */
export function progressNote(
  statusNote: string | null | undefined,
  resultLabel: string | null | undefined,
  undecided: boolean
): string | null {
  const parts = (statusNote ?? "").split("／").filter(Boolean);
  const isContinued = (part: string) =>
    part.includes("継続") && !part.startsWith("修正の動議");
  const rest = parts.filter(
    (part) =>
      !isContinued(part) &&
      part !== resultLabel &&
      !(resultLabel === NO_OBJECTION_LABEL && part === NO_OBJECTION_RESULT)
  );
  const continued = undecided
    ? "この回では決めず、続けて話し合うことになりました（継続審査）。"
    : "この回では決めず、続けて話し合うことになり、あとの回で結果が出ました（継続審査）。";
  return (parts.some(isContinued) ? continued : "") + rest.join("／") || null;
}

/**
 * カードの小さな図の、結果の段の文字。1 行で狭いので、長い言葉は短くする
 */
export function miniResultLabel(resultLabel: string): string {
  return resultLabel === NO_OBJECTION_LABEL ? "異議なし" : resultLabel;
}
