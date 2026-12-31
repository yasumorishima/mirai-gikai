import "server-only";
import { unstable_cache } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import { getAllCouncilSessions } from "@/features/council-sessions/server/loaders/get-all-council-sessions";
import { CACHE_TAGS, DATA_CACHE_SECONDS } from "@/lib/cache-tags";
import {
  type BillYears,
  billYearsOf,
  countWardsByYear,
  type WardYear,
} from "../../shared/utils/ward-years";
import { findPublishedBillCandidatesByIds } from "../repositories/bill-repository";
import { getAllBillWards, getWards } from "./get-bill-wards";

/** 区のある公開議案の、定例会が始まった年（議案の id ごと） */
export const getWardBillYears = cache(
  // id の並びもキャッシュの鍵に入れる（区の JSON を merge したら、古い結果を使わない）
  (): Promise<BillYears> => _getCachedYears(Object.keys(getAllBillWards()))
);

const _getCachedYears = unstable_cache(
  async (ids: string[]): Promise<BillYears> => {
    const [bills, sessions] = await Promise.all([
      findPublishedBillCandidatesByIds(ids, "normal"),
      getAllCouncilSessions(),
    ]);
    return billYearsOf(bills, sessions);
  },
  ["ward-bill-years"],
  {
    revalidate: DATA_CACHE_SECONDS,
    tags: [CACHE_TAGS.BILLS, CACHE_TAGS.COUNCIL_SESSIONS],
  }
);

/**
 * 年ごとの、区ごとの議案の数（新しい年が先）。立体地図と区の一覧の年ごとの棒用。
 * 添えるだけの物なので、読めなくてもページは出す（年のボタンと棒が出ないだけ）
 */
export const getWardYears = cache(async (): Promise<WardYear[]> => {
  try {
    return countWardsByYear(
      getAllBillWards(),
      await getWardBillYears(),
      getWards()
    );
  } catch (e) {
    unstable_rethrow(e);
    console.error("Failed to load ward years:", e);
    return [];
  }
});
