import type { SessionResult } from "../types/session-result";
import type { FactionSides } from "./faction-sides";

/** 上の図の行を押したときの絞り込み（住所の result か faction に入る） */
export type SessionPick = {
  param: "result" | "faction";
  value: string;
  /** 絞り込み中のボタンに出す文 */
  label: string;
  /** 出す議案の id */
  bills: string[];
  /** 議案の id → カードの賛否の一行。ふつうの一行では会派の名前が「ほか◯」に隠れる議案だけ */
  notes?: Record<string, string>;
};

/** その回の図にある行を全部、絞り込みの形にする */
export function buildSessionPicks(
  results: SessionResult["results"],
  factions: readonly FactionSides[],
  /** その会派を先頭に出した、カードの賛否の一行（隠れないなら null） */
  hiddenNoteOf: (billId: string, faction: string) => string | null
): SessionPick[] {
  return [
    ...results.map(({ label, bills }) => ({
      param: "result" as const,
      value: label,
      label: `結果：${label}`,
      bills,
    })),
    ...factions
      .filter((f) => f.otherSide.length > 0)
      .map((f) => ({
        param: "faction" as const,
        value: f.name,
        label: `結果と違う側：${f.name}`,
        bills: f.otherSide,
        notes: Object.fromEntries(
          f.otherSide.flatMap((id) => {
            const note = hiddenNoteOf(id, f.name);
            return note ? [[id, note]] : [];
          })
        ),
      })),
  ];
}

/** 住所に合う絞り込み。この回に無い言葉・会派なら null（全部を出す） */
export function findSessionPick(
  picks: readonly SessionPick[],
  params: { get(name: string): string | null }
): SessionPick | null {
  return picks.find((p) => params.get(p.param) === p.value) ?? null;
}
