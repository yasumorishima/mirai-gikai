import { describe, expect, test } from "vitest";
import {
  calculateProgressWidth,
  getCurrentStep,
  getOrderedSteps,
  getSkippedStages,
  getStatusMessage,
  getStepState,
  isStepDone,
  isUndecided,
  isWithdrawnResult,
  lastStepLabel,
  miniProgressLabel,
  miniResultLabel,
  plenarySessionsForBill,
  progressNote,
  skipsDeliberation,
} from "./bill-progress";

const BASE_STEPS = [
  { label: "議案\n上程" },
  { label: "委員会\n審査" },
  { label: "本会議\n採決" },
  { label: "可決\n/否決" },
] as const;

describe("getStatusMessage", () => {
  test("preparing の場合は '議案上程前' を返す", () => {
    expect(getStatusMessage("preparing", null)).toBe("議案上程前");
  });

  test("preparing の場合は statusNote があっても '議案上程前' を返す", () => {
    expect(getStatusMessage("preparing", "審議中メモ")).toBe("議案上程前");
  });

  test("preparing 以外で statusNote がある場合はそれを返す", () => {
    expect(getStatusMessage("submitted", "上程されました")).toBe(
      "上程されました"
    );
  });

  test("preparing 以外で statusNote が null の場合は空文字を返す", () => {
    expect(getStatusMessage("approved", null)).toBe("");
  });

  test("preparing 以外で statusNote が undefined の場合は空文字を返す", () => {
    expect(getStatusMessage("rejected", undefined)).toBe("");
  });
});

describe("getStepState", () => {
  test("isPreparing が true の場合は常に inactive", () => {
    expect(getStepState(1, 0, true)).toBe("inactive");
    expect(getStepState(2, 2, true)).toBe("inactive");
    expect(getStepState(4, 4, true)).toBe("inactive");
  });

  test("stepNumber が currentStep 以下の場合は active", () => {
    expect(getStepState(1, 2, false)).toBe("active");
    expect(getStepState(2, 2, false)).toBe("active");
    expect(getStepState(1, 4, false)).toBe("active");
  });

  test("stepNumber が currentStep より大きい場合は inactive", () => {
    expect(getStepState(3, 2, false)).toBe("inactive");
    expect(getStepState(4, 1, false)).toBe("inactive");
  });
});

describe("getOrderedSteps", () => {
  test("ステップ順序がそのまま返る", () => {
    const result = getOrderedSteps(BASE_STEPS);
    expect(result[0].label).toBe("議案\n上程");
    expect(result[1].label).toBe("委員会\n審査");
    expect(result[2].label).toBe("本会議\n採決");
    expect(result[3].label).toBe("可決\n/否決");
  });

  test("元の配列を変更しない", () => {
    const original = [...BASE_STEPS.map((s) => ({ ...s }))];
    getOrderedSteps(BASE_STEPS);
    expect(BASE_STEPS[0].label).toBe(original[0].label);
    expect(BASE_STEPS[1].label).toBe(original[1].label);
  });
});

describe("calculateProgressWidth", () => {
  test("ステップ0は0%", () => {
    expect(calculateProgressWidth(0)).toBe(0);
  });

  test("ステップ1は12.5%", () => {
    expect(calculateProgressWidth(1)).toBe(12.5);
  });

  test("ステップ2は37.5%", () => {
    expect(calculateProgressWidth(2)).toBe(37.5);
  });

  test("ステップ3は62.5%", () => {
    expect(calculateProgressWidth(3)).toBe(62.5);
  });

  test("ステップ4は100%", () => {
    expect(calculateProgressWidth(4)).toBe(100);
  });

  test("範囲外のステップは0%", () => {
    expect(calculateProgressWidth(5)).toBe(0);
    expect(calculateProgressWidth(-1)).toBe(0);
  });
});

describe("getCurrentStep", () => {
  test("preparing は 0", () => {
    expect(getCurrentStep("preparing")).toBe(0);
  });

  test("submitted は 1", () => {
    expect(getCurrentStep("submitted")).toBe(1);
  });

  test("in_committee は 2", () => {
    expect(getCurrentStep("in_committee")).toBe(2);
  });

  test("plenary_session は 3", () => {
    expect(getCurrentStep("plenary_session")).toBe(3);
  });

  test("approved は 4", () => {
    expect(getCurrentStep("approved")).toBe(4);
  });

  test("rejected は 4", () => {
    expect(getCurrentStep("rejected")).toBe(4);
  });
});

describe("isWithdrawnResult", () => {
  test("撤回・取り下げだけ true", () => {
    expect(isWithdrawnResult("撤回")).toBe(true);
    expect(isWithdrawnResult("取り下げ")).toBe(true);
    expect(isWithdrawnResult("不採択")).toBe(false);
    expect(isWithdrawnResult(null)).toBe(false);
    expect(isWithdrawnResult(undefined)).toBe(false);
  });
});

describe("skipsDeliberation", () => {
  test("報告の了承と撤回・取り下げは、審査も採決もしていない", () => {
    expect(skipsDeliberation("reported", null)).toBe(true);
    expect(skipsDeliberation("rejected", "撤回")).toBe(true);
    expect(skipsDeliberation("rejected", "取り下げ")).toBe(true);
  });

  test("可決・否決・不採択・179 条の報告の承認（approved）は、審査と採決をしている", () => {
    expect(skipsDeliberation("approved", null)).toBe(false);
    expect(skipsDeliberation("rejected", null)).toBe(false);
    expect(skipsDeliberation("rejected", "不採択")).toBe(false);
  });
});

describe("isStepDone", () => {
  test("ふつうは今の段までが済み", () => {
    expect([1, 2, 3, 4].map((s) => isStepDone(s, 3, "none"))).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });

  test("撤回・取り下げ・報告の了承は上程と結果の段だけ済み（委員会・本会議は通っていない）", () => {
    expect([1, 2, 3, 4].map((s) => isStepDone(s, 4, "deliberation"))).toEqual([
      true,
      false,
      false,
      true,
    ]);
  });

  test("委員会を通らない議案は、委員会の段だけ済みにしない", () => {
    expect([1, 2, 3, 4].map((s) => isStepDone(s, 4, "committee"))).toEqual([
      true,
      false,
      true,
      true,
    ]);
  });
});

describe("getSkippedStages", () => {
  test("人事の「同意」は委員会を通らない", () => {
    expect(getSkippedStages("approved", "同意", "横浜市副市長の選任")).toBe(
      "committee"
    );
  });

  test("題名に「同意」が付くだけの可決の議案は、委員会を通る", () => {
    expect(
      getSkippedStages("approved", null, "架空の事業の変更についての同意")
    ).toBe("none");
  });

  test("賛否の記録に委員会の報告が無ければ、委員会を通らない", () => {
    const name = "架空の支援を求める意見書の提出";
    expect(getSkippedStages("approved", null, name, true)).toBe("committee");
    expect(getSkippedStages("rejected", null, name, true)).toBe("committee");
    expect(getSkippedStages("approved", null, name, false)).toBe("none");
    expect(getSkippedStages("rejected", "撤回", name, true)).toBe(
      "deliberation"
    );
  });

  test("結果が決まる前は、委員会の報告が無くても全部の段のまま", () => {
    expect(getSkippedStages("submitted", null, "架空の意見書", true)).toBe(
      "none"
    );
    expect(getSkippedStages("reported", null, "架空の報告", true)).toBe(
      "deliberation"
    );
  });

  test("諮問は、人権擁護委員の推薦だけ委員会を通らない", () => {
    expect(
      getSkippedStages("approved", "異議なしと答申", "人権擁護委員候補者の推薦")
    ).toBe("committee");
    expect(
      getSkippedStages(
        "approved",
        "異議なしと答申",
        "退職手当支給制限処分に係る審査請求に関する諮問"
      )
    ).toBe("none");
  });

  test("了承・撤回は審査も採決もなし、ほかは全部の段を通る", () => {
    expect(getSkippedStages("reported", null, "予算繰越計算書")).toBe(
      "deliberation"
    );
    expect(getSkippedStages("rejected", "撤回", "架空の条例")).toBe(
      "deliberation"
    );
    expect(getSkippedStages("approved", "認定", "一般会計決算")).toBe("none");
    expect(getSkippedStages("submitted", null, "横浜市副市長の選任")).toBe(
      "none"
    );
  });
});

describe("miniProgressLabel", () => {
  const labels = ["上程", "委員会", "本会議", "同意"];

  test("通った段だけを読む", () => {
    expect(miniProgressLabel(labels, 4, "committee")).toBe(
      "審議の進み具合：上程、本会議、同意まで（委員会の審査はなし）"
    );
    expect(miniProgressLabel(labels, 2, "none")).toBe(
      "審議の進み具合：上程が済み、いまは委員会"
    );
    expect(miniProgressLabel(labels, 3, "none")).toBe(
      "審議の進み具合：上程、委員会が済み、いまは本会議"
    );
    expect(miniProgressLabel(labels, 1, "none")).toBe(
      "審議の進み具合：上程まで"
    );
    expect(miniProgressLabel(labels, 4, "deliberation")).toBe(
      "審議の進み具合：上程のあと、同意"
    );
    expect(miniProgressLabel(labels, 0, "none")).toBe(
      "審議の進み具合：上程の前"
    );
  });
});

describe("isUndecided", () => {
  test("結果が出る前（継続審査も含む）だけ true", () => {
    expect(isUndecided("submitted")).toBe(true);
    expect(isUndecided("in_committee")).toBe(true);
    expect(isUndecided("preparing")).toBe(true);
    expect(isUndecided("plenary_session")).toBe(true);
    expect(isUndecided("approved")).toBe(false);
    expect(isUndecided("reported")).toBe(false);
  });
});

describe("plenarySessionsForBill", () => {
  const sessions = [{ slug: "r09-1" }, { slug: "r09-2" }];

  test("結果待ちの議案は、出された会期の日だけ", () => {
    expect(plenarySessionsForBill(sessions, "submitted", "r09-1")).toEqual([
      { slug: "r09-1" },
    ]);
    expect(plenarySessionsForBill(sessions, "submitted", "r08-4")).toEqual([]);
    expect(plenarySessionsForBill(sessions, "submitted", null)).toEqual([]);
  });

  test("継続審査の議案は、次の会期の日も出す", () => {
    expect(plenarySessionsForBill(sessions, "in_committee", "r08-4")).toEqual(
      sessions
    );
  });
});

describe("lastStepLabel", () => {
  test("決まる前は段の文字のまま、決まったら結果だけ", () => {
    expect(lastStepLabel("in_committee", null, "可決\n/否決")).toBe(
      "可決\n/否決"
    );
    expect(lastStepLabel("approved", null, "可決\n/否決")).toBe("可決");
    expect(lastStepLabel("rejected", null, "可決\n/否決")).toBe("否決");
    expect(lastStepLabel("adopted", null, "可決\n/否決")).toBe("採択");
  });

  test("結果の言葉を差し替えたときはその言葉", () => {
    expect(lastStepLabel("rejected", "撤回", "可決\n/否決")).toBe("撤回");
  });

  test("諮問への答申は 2 行にする", () => {
    expect(lastStepLabel("approved", "異議なしと答申", "可決\n/否決")).toBe(
      "異議なし\nと答申"
    );
  });

  test("報告の了承は「了承」（可決・否決のどちらでもない）", () => {
    expect(lastStepLabel("reported", null, "可決\n/否決")).toBe("了承");
  });
});

describe("progressNote", () => {
  test("札の言葉と同じ意味の原文は出さない", () => {
    expect(progressNote("撤回", "撤回", false)).toBeNull();
    expect(
      progressNote("異議のない旨答申", "異議なしと答申", false)
    ).toBeNull();
    expect(progressNote(null, null, false)).toBeNull();
  });

  test("ほかの備考はそのまま出す", () => {
    expect(progressNote("附帯意見を付し可決", null, false)).toBe(
      "附帯意見を付し可決"
    );
  });

  test("継続審査は、決まる前と後で文を分け、ほかの備考は残す", () => {
    expect(progressNote("継続審査", null, true)).toBe(
      "この回では決めず、続けて話し合うことになりました（継続審査）。"
    );
    const after =
      "この回では決めず、続けて話し合うことになり、あとの回で結果が出ました（継続審査）。";
    expect(progressNote("継続審査", "不採択", false)).toBe(after);
    expect(progressNote("継続審査／附帯意見を付し可決", null, false)).toBe(
      `${after}附帯意見を付し可決`
    );
    // 札の言葉と同じものは、継続のあとでも重ねて出さない
    expect(progressNote("継続審査／撤回", "撤回", false)).toBe(after);
    expect(
      progressNote("継続審査／異議のない旨答申", "異議なしと答申", false)
    ).toBe(after);
    expect(progressNote("閉会中継続審査", null, true)).toContain(
      "続けて話し合う"
    );
  });
});

describe("miniResultLabel", () => {
  test("長い答申の言葉だけ短くする", () => {
    expect(miniResultLabel("異議なしと答申")).toBe("異議なし");
    expect(miniResultLabel("不採択")).toBe("不採択");
  });
});
