import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { readAllPages } from "@/lib/supabase/read-all-pages";
import type { BillStatusEnum, MiraiStance } from "../../shared/types";
import { isRowNotFound } from "../../shared/utils/is-row-not-found";
import { orderSameDayBills } from "../../shared/utils/order-same-day-bills";

// ============================================================
// Bills
// ============================================================

/**
 * RSS に載せる議案（公開中で、出された日のあるもの。出された日の新しい順に limit 件。やさしい要約の題と要旨だけ）。
 * 出された日の無い議案（古い請願など）は並びの先頭に来てしまうので入れない。
 */
export async function findLatestPublishedBillsForFeed(limit: number) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select("id, name, published_at, bill_contents!inner (title, summary)")
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", "normal")
    .not("published_at", "is", null)
    .order("published_at", { ascending: false })
    .order("id", { ascending: true })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch feed bills: ${error.message}`);
  }

  return data;
}

/**
 * 公開中の議案すべての id と更新日（サイトマップ用）。
 * 一覧用の読み方（id を並べてテーマなどを足す）は、議案が 200 件を超えると
 * アドレスが長すぎて断られる（414）ので、要る列だけを分けて読む
 */
export async function findPublishedBillsForSitemap() {
  const supabase = createAdminClient();
  return readAllPages((from, to, count) =>
    supabase
      .from("bills")
      .select("id, updated_at, council_session_id", { count })
      .eq("publish_status", "published")
      .order("id", { ascending: true })
      .range(from, to)
  );
}

/**
 * 公開済み議案を1件取得
 */
export async function findPublishedBillById(id: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select("*")
    .eq("id", id)
    .eq("publish_status", "published")
    .single();

  if (error) {
    // 「無い」ときだけ null。一時的な失敗まで「無い」にすると、
    // 呼び出し側のキャッシュに残り、しばらく開けなくなる
    if (isRowNotFound(error)) {
      return null;
    }
    throw new Error(`Failed to fetch bill ${id}: ${error.message}`);
  }

  return data;
}

/**
 * 管理者用: ステータス問わず議案を1件取得
 */
export async function findBillById(id: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    return null;
  }

  return data;
}

/**
 * 議案のmirai_stanceを取得
 * 現在のDBにはmirai_stancesテーブルが存在しないため常にnullを返す
 */
export async function findMiraiStanceByBillId(
  _billId: string
): Promise<MiraiStance | null> {
  return null;
}

/**
 * 議案に紐づく会派見解を取得
 */
export async function findFactionStancesByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("faction_stances")
    .select(
      `
      id,
      type,
      comment,
      factions (
        id,
        name,
        display_name,
        sort_order
      )
    `
    )
    .eq("bill_id", billId)
    .order("created_at", { ascending: true });

  if (error) {
    // 空として返すと、議案ページのキャッシュに「見解なし」が残る
    throw new Error(`Failed to fetch faction stances: ${error.message}`);
  }

  return data ?? [];
}

/**
 * 議案のタグを取得
 */
export async function findTagsByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills_tags")
    .select("tags(id, label, featured_priority)")
    .eq("bill_id", billId);

  if (error) {
    // 空として返すと、議案ページのキャッシュに「タグなし」が残る
    throw new Error(`Failed to fetch tags: ${error.message}`);
  }

  return data;
}

// ============================================================
// Bill Contents
// ============================================================

/**
 * 指定された難易度の議案コンテンツを取得
 */
export async function findBillContentByDifficulty(
  billId: string,
  difficultyLevel: DifficultyLevelEnum
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_contents")
    .select("*")
    .eq("bill_id", billId)
    .eq("difficulty_level", difficultyLevel)
    .single();

  if (error) {
    // 要約が無いときだけ null。一時的な失敗で「要約なし」をキャッシュに残さない
    if (isRowNotFound(error)) {
      return null;
    }
    throw new Error(`Failed to fetch bill content: ${error.message}`);
  }

  return data;
}

// ============================================================
// Tags (bulk)
// ============================================================

import { groupTagsByBillId } from "../../shared/utils/group-tags";

/**
 * 複数のbill_idに紐づくタグを一括取得し、bill_idごとにグループ化して返す
 */
export async function findTagsByBillIds(
  billIds: string[]
): Promise<Map<string, Array<{ id: string; label: string }>>> {
  if (billIds.length === 0) {
    return new Map();
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills_tags")
    .select("bill_id, tags(id, label, featured_priority)")
    .in("bill_id", billIds);

  if (error) {
    throw new Error(`Failed to fetch tags: ${error.message}`);
  }

  return groupTagsByBillId(data ?? []);
}

// ============================================================
// Council Session Bills
// ============================================================

/**
 * 定例会IDに紐づく公開済み議案を取得
 */
export async function findPublishedBillsByDietSession(
  councilSessionId: string,
  difficultyLevel: DifficultyLevelEnum
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select(
      `
      *,
      bill_contents!inner (
        id,
        bill_id,
        title,
        summary,
        content,
        difficulty_level,
        created_at,
        updated_at
      )
    `
    )
    .eq("council_session_id", councilSessionId)
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel)
    .order("status_order", { ascending: true })
    .order("published_at", { ascending: false })
    .order("id", { ascending: true });

  if (error) {
    throw new Error(
      `Failed to fetch bills by council session: ${error.message}`
    );
  }

  return orderSameDayBills(data);
}

/**
 * 前回の定例会の公開済み議案を取得（件数制限あり）
 */
export async function findPreviousSessionBills(
  councilSessionId: string,
  difficultyLevel: DifficultyLevelEnum,
  limit: number
) {
  const supabase = createAdminClient();
  // 定例会の一覧と同じ並びの先頭を選ぶ。本文まで全件読むと重いので、先に並びに要る列だけ読む
  const { data: keys, error: keysError } = await supabase
    .from("bills")
    .select(
      "id, status_order, published_at, bill_number, bill_contents!inner ()"
    )
    .eq("council_session_id", councilSessionId)
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel)
    .order("status_order", { ascending: true })
    .order("published_at", { ascending: false })
    .order("id", { ascending: true });
  if (keysError) {
    throw new Error(
      `Failed to fetch previous session bill order: ${keysError.message}`
    );
  }
  const ids = orderSameDayBills(keys ?? [])
    .slice(0, limit)
    .map((bill) => bill.id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("bills")
    .select(
      `
      *,
      bill_contents!inner (
        id,
        bill_id,
        title,
        summary,
        content,
        difficulty_level,
        created_at,
        updated_at
      )
    `
    )
    .in("id", ids)
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel);

  if (error) {
    throw new Error(`Failed to fetch previous session bills: ${error.message}`);
  }

  return (data ?? []).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

/**
 * 前回の定例会の公開済み議案数を取得
 */
export async function countPublishedBillsByDietSession(
  councilSessionId: string,
  difficultyLevel: DifficultyLevelEnum
): Promise<number> {
  const supabase = createAdminClient();
  const { count, error } = await supabase
    .from("bills")
    .select("*, bill_contents!inner(difficulty_level)", {
      count: "exact",
      head: true,
    })
    .eq("council_session_id", councilSessionId)
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel);

  if (error) {
    throw new Error(`Failed to count previous session bills: ${error.message}`);
  }

  return count ?? 0;
}

/**
 * 定例会の議案の数（要約前で公開していない議案も数える）
 */
export async function countAllBillsByCouncilSession(
  councilSessionId: string
): Promise<number> {
  const supabase = createAdminClient();
  const { count, error } = await supabase
    .from("bills")
    .select("id", { count: "exact", head: true })
    .eq("council_session_id", councilSessionId);

  if (error) {
    throw new Error(
      `Failed to count bills of council session: ${error.message}`
    );
  }

  return count ?? 0;
}

// ============================================================
// Featured
// ============================================================

/**
 * featured_priorityが設定されているタグを取得（並び順＝テーマのボタンの順）
 */
export async function findFeaturedTags() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("tags")
    .select("id, label, description, featured_priority")
    .not("featured_priority", "is", null)
    .order("featured_priority", { ascending: true });

  if (error) {
    // 空として返すと、テーマのボタンが消えたままキャッシュに残る
    throw new Error(`Failed to fetch featured tags: ${error.message}`);
  }

  return data ?? [];
}

/**
 * 注目の議案を取得（is_featured = true・公開済みだけ）
 *
 * 要約がそろっていない議案（draft・coming_soon）は、注目に指定されていても出さない。
 */
export async function findFeaturedBillsWithContents(
  difficultyLevel: DifficultyLevelEnum,
  councilSessionId: string | null
) {
  const supabase = createAdminClient();
  let query = supabase
    .from("bills")
    .select(
      `
      *,
      bill_contents!inner (
        id,
        bill_id,
        title,
        summary,
        content,
        difficulty_level,
        created_at,
        updated_at
      ),
      tags:bills_tags(
        tag:tags(
          id,
          label
        )
      )
    `
    )
    .eq("is_featured", true)
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel)
    .order("published_at", { ascending: false })
    .order("id", { ascending: true });

  if (councilSessionId) {
    query = query.eq("council_session_id", councilSessionId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch featured bills: ${error.message}`);
  }

  return data ?? [];
}

// ============================================================
// Coming Soon
// ============================================================

/**
 * Coming Soon議案を取得
 */
export async function findComingSoonBills(councilSessionId: string | null) {
  const supabase = createAdminClient();
  let query = supabase
    .from("bills")
    .select(
      `
      id,
      name,
      status,
      bill_contents (
        title,
        difficulty_level
      ),
      council_sessions (
        council_url
      )
    `
    )
    .eq("publish_status", "coming_soon")
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });

  if (councilSessionId) {
    query = query.eq("council_session_id", councilSessionId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch coming soon bills: ${error.message}`);
  }

  return data ?? [];
}

// ============================================================
// Preview Tokens
// ============================================================

/**
 * プレビュートークンを検証
 */
export async function findPreviewToken(billId: string, token: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("preview_tokens")
    .select("expires_at")
    .eq("bill_id", billId)
    .eq("token", token)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

// ============================================================
// Interview Status
// ============================================================

/**
 * 複数のbill_idに対して、公開中のインタビュー設定があるかを一括判定
 */
export async function findBillIdsWithPublicInterview(
  billIds: string[]
): Promise<Set<string>> {
  if (billIds.length === 0) {
    return new Set();
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("interview_configs")
    .select("bill_id")
    .in("bill_id", billIds)
    .eq("status", "public");

  if (error) {
    console.error("Failed to fetch interview configs:", error);
    return new Set();
  }

  return new Set(data.map((row) => row.bill_id));
}

// ============================================================
// Summary progress
// ============================================================

/**
 * 全議案の会期と公開状態（要約の進み具合を数えるため）。
 * 読めなかったときは null（途中までの数で表示しない）
 */
export async function findAllBillPublishStatuses(): Promise<
  { council_session_id: string | null; publish_status: string }[] | null
> {
  const supabase = createAdminClient();
  try {
    return await readAllPages((from, to, count) =>
      supabase
        .from("bills")
        .select("council_session_id, publish_status", { count })
        .order("id", { ascending: true })
        .range(from, to)
    );
  } catch (e) {
    console.error("Failed to fetch bill publish statuses:", e);
    return null;
  }
}

// ============================================================
// 言葉で探す
// ============================================================

type CandidateRow = {
  id: string;
  name: string;
  council_session_id: string | null;
};

/**
 * 1 語に当たる公開議案の候補（議案名・題・要約のどれかに含む）。
 *
 * 題と要約は、いま選ばれている説明（やさしい／詳しい）のものを見る。
 * 画面に出ている文で当たるようにするため。名前で当たった議案も、その説明が
 * 無ければ一覧に出せないので数えない。
 *
 * 見るのは NFKC でそろえた写しの列（name_search・title_search・summary_search）。
 * 議案名や要約には全角の英数字・括弧（「（第１号）」「ＴＩＣＡＤ９」）が入っているので、
 * 同じく NFKC でそろえた検索語（normalizeSearchQuery）と形を合わせるため。
 *
 * @param pattern NFKC でそろえた語から作った ILIKE の形
 */
export async function findPublishedBillCandidatesByTerm(
  pattern: string,
  difficultyLevel: DifficultyLevelEnum
): Promise<CandidateRow[]> {
  const supabase = createAdminClient();
  const byContent = (column: "title_search" | "summary_search") =>
    readAllPages((from, to, count) =>
      supabase
        .from("bill_contents")
        .select("id, bills!inner(id, name, council_session_id)", {
          count,
        })
        .eq("difficulty_level", difficultyLevel)
        .eq("bills.publish_status", "published")
        .ilike(column, pattern)
        .order("id", { ascending: true })
        .range(from, to)
    );

  const [byName, byTitle, bySummary] = await Promise.all([
    readAllPages((from, to, count) =>
      supabase
        .from("bills")
        .select("id, name, council_session_id, bill_contents!inner(id)", {
          count,
        })
        .eq("publish_status", "published")
        .eq("bill_contents.difficulty_level", difficultyLevel)
        .ilike("name_search", pattern)
        .order("id", { ascending: true })
        .range(from, to)
    ),
    byContent("title_search"),
    byContent("summary_search"),
  ]);

  const found = new Map<string, CandidateRow>();
  for (const row of byName) {
    found.set(row.id, {
      id: row.id,
      name: row.name,
      council_session_id: row.council_session_id,
    });
  }
  for (const rows of [byTitle, bySummary]) {
    for (const row of rows) {
      const bill = Array.isArray(row.bills) ? row.bills[0] : row.bills;
      if (bill) found.set(bill.id, bill);
    }
  }
  return [...found.values()];
}

/**
 * 説明の本文に語が入っている公開議案の候補。
 *
 * 本文には、その議案の中心ではない言葉も多く出てくるので、
 * 題と短い説明で少ししか見つからなかったときだけ使う（findSearchCandidates）。
 * 本文には NFKC でそろえた写しの列が無いので、書かれた文字のまま比べる。
 */
export async function findPublishedBillCandidatesByBody(
  pattern: string,
  difficultyLevel: DifficultyLevelEnum
): Promise<CandidateRow[]> {
  const supabase = createAdminClient();
  const rows = await readAllPages((from, to, count) =>
    supabase
      .from("bill_contents")
      .select("id, bills!inner(id, name, council_session_id)", { count })
      .eq("difficulty_level", difficultyLevel)
      .eq("bills.publish_status", "published")
      .ilike("content", pattern)
      .order("id", { ascending: true })
      .range(from, to)
  );
  return rows.flatMap((row) =>
    Array.isArray(row.bills) ? row.bills.slice(0, 1) : row.bills
  );
}

/**
 * 公開議案を ID で取得（説明つき）。並びは呼び出し側で決める。
 * 結果のカードは題と状態だけを出すので、本文（content）は取らない。
 */
export async function findPublishedBillsByIds(
  ids: string[],
  difficultyLevel: DifficultyLevelEnum
) {
  if (ids.length === 0) return [];
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select(
      `
      *,
      bill_contents!inner (
        id,
        bill_id,
        title,
        summary,
        difficulty_level,
        created_at,
        updated_at
      )
    `
    )
    .in("id", ids)
    .eq("publish_status", "published")
    .eq("bill_contents.difficulty_level", difficultyLevel);

  if (error) {
    throw new Error(`Failed to fetch bills by ids: ${error.message}`);
  }

  return data;
}

/** 一覧の行に出す、議案の要約の題名と結果 */
export type BillHeadline = {
  id: string;
  title: string;
  /** 要約の一言（まだ無ければ空） */
  summary: string;
  status: BillStatusEnum;
  status_note: string | null;
  bill_number: string | null;
  council_session_id: string | null;
};

/**
 * id で選んだ公開議案の、一覧の行に出す分だけ。
 * id が多くても URL が長くなりすぎないよう、100 件ずつ読む。
 */
export async function findPublishedBillHeadlines(
  ids: readonly string[],
  difficultyLevel: DifficultyLevelEnum
): Promise<BillHeadline[]> {
  const supabase = createAdminClient();
  const chunks = Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) =>
    ids.slice(i * 100, (i + 1) * 100)
  );
  const pages = await Promise.all(
    chunks.map(async (chunk) => {
      const { data, error } = await supabase
        .from("bills")
        .select(
          "id, name, status, status_note, bill_number, council_session_id, bill_contents!inner(title, summary)"
        )
        .in("id", chunk)
        .eq("publish_status", "published")
        .eq("bill_contents.difficulty_level", difficultyLevel);
      if (error) {
        throw new Error(`Failed to fetch bill headlines: ${error.message}`);
      }
      return data;
    })
  );
  return pages.flat().map((row) => ({
    id: row.id,
    title: row.bill_contents[0]?.title || row.name,
    summary: row.bill_contents[0]?.summary ?? "",
    status: row.status,
    status_note: row.status_note,
    bill_number: row.bill_number,
    council_session_id: row.council_session_id,
  }));
}

/**
 * 公開議案とテーマの組をすべて取得（テーマごとの件数を数えるため）
 */
export async function findPublishedBillTagLinks(): Promise<
  { tag_id: string }[]
> {
  const supabase = createAdminClient();
  const rows = await readAllPages((from, to, count) =>
    supabase
      .from("bills_tags")
      .select("bill_id, tag_id, bills!inner(id)", { count })
      .eq("bills.publish_status", "published")
      .order("bill_id", { ascending: true })
      .order("tag_id", { ascending: true })
      .range(from, to)
  );
  return rows.map((row) => ({ tag_id: row.tag_id }));
}

/** 数えるのに使う、議案ごとの事実だけ */
export type BillFacts = {
  id: string;
  name: string;
  bill_number: string | null;
  status: BillStatusEnum;
  status_note: string | null;
  council_session_id: string | null;
  tags: { id: string }[];
};

/**
 * 公開議案の、名前・番号・結果・出された定例会・テーマ（回・年・種類ごとの数を数えるため）
 */
export async function findPublishedBillFacts(): Promise<BillFacts[]> {
  const supabase = createAdminClient();
  const rows = await readAllPages((from, to, count) =>
    supabase
      .from("bills")
      .select(
        "id, name, bill_number, status, status_note, council_session_id, bills_tags(tag_id)",
        {
          count,
        }
      )
      .eq("publish_status", "published")
      .order("id", { ascending: true })
      .range(from, to)
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    bill_number: row.bill_number,
    status: row.status,
    status_note: row.status_note,
    council_session_id: row.council_session_id,
    tags: row.bills_tags.map(({ tag_id }) => ({ id: tag_id })),
  }));
}

/**
 * 名前にその文字が入る議案（公開していないものも）。同じ条例のほかの議案を探すのに使う。
 * 見るのは NFKC でそろえた写しの列（name_search）なので、pattern も NFKC でそろえた語から作る。
 */
export async function findBillsByNamePattern(pattern: string) {
  const supabase = createAdminClient();
  return readAllPages((from, to, count) =>
    supabase
      .from("bills")
      .select(
        "id, name, bill_number, status, status_note, council_session_id, publish_status",
        { count }
      )
      .ilike("name_search", pattern)
      .order("id", { ascending: true })
      .range(from, to)
  );
}

/** id で選んだ議案の、名前と結果。URL が長くなりすぎないよう、100 件ずつ読む */
export async function findBillNamesByIds(ids: readonly string[]) {
  const supabase = createAdminClient();
  const chunks = Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) =>
    ids.slice(i * 100, (i + 1) * 100)
  );
  const pages = await Promise.all(
    chunks.map(async (chunk) => {
      const { data, error } = await supabase
        .from("bills")
        .select(
          "id, name, bill_number, status, status_note, council_session_id, publish_status"
        )
        .in("id", chunk);
      if (error) {
        throw new Error(`Failed to fetch bills by ids: ${error.message}`);
      }
      return data;
    })
  );
  return pages.flat();
}

/**
 * id で選んだ議案のうち、公開している（その難易度の要約がある）もの。区で探すときに使う。
 * id が多くても URL が長くなりすぎないよう、100 件ずつ読む。
 */
export async function findPublishedBillCandidatesByIds(
  ids: readonly string[],
  difficultyLevel: DifficultyLevelEnum
): Promise<CandidateRow[]> {
  const supabase = createAdminClient();
  const found: CandidateRow[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase
      .from("bills")
      .select("id, name, council_session_id, bill_contents!inner(id)")
      .in("id", ids.slice(i, i + 100))
      .eq("publish_status", "published")
      .eq("bill_contents.difficulty_level", difficultyLevel);
    if (error) {
      throw new Error(`Failed to fetch bills by ids: ${error.message}`);
    }
    for (const row of data) {
      found.push({
        id: row.id,
        name: row.name,
        council_session_id: row.council_session_id,
      });
    }
  }
  return found;
}
