import {
  adminClient,
  cleanupTestBill,
  cleanupTestDietSession,
  cleanupTestTag,
  createTestBill,
  createTestBillContent,
  createTestBillTag,
  createTestDietSession,
  createTestPreviewToken,
  createTestTag,
} from "@test-utils/utils";
import { afterEach, describe, expect, it } from "vitest";
import {
  normalizeSearchQuery,
  toIlikePattern,
} from "../../shared/utils/search-query";
import {
  countPublishedBillsByDietSession,
  findBillById,
  findBillContentByDifficulty,
  findBillsByNamePattern,
  findComingSoonBills,
  findFeaturedBillsWithContents,
  findFeaturedTags,
  findMiraiStanceByBillId,
  findPreviewToken,
  findPreviousSessionBills,
  findPublishedBillById,
  findPublishedBillCandidatesByBody,
  findPublishedBillCandidatesByTag,
  findPublishedBillCandidatesByTerm,
  findPublishedBillsByDietSession,
  findPublishedBillsForSitemap,
  findPublishedBillTagLinks,
  findTagsByBillId,
  findTagsByBillIds,
} from "./bill-repository";

describe("bill-repository 統合テスト", () => {
  const billIds: string[] = [];
  const tagIds: string[] = [];
  const councilSessionIds: string[] = [];

  afterEach(async () => {
    for (const billId of billIds) {
      await cleanupTestBill(billId);
    }
    billIds.length = 0;
    for (const tagId of tagIds) {
      await cleanupTestTag(tagId);
    }
    tagIds.length = 0;
    for (const sessionId of councilSessionIds) {
      await cleanupTestDietSession(sessionId);
    }
    councilSessionIds.length = 0;
  });

  // ============================================================
  // findPublishedBillsForSitemap
  // ============================================================

  describe("findPublishedBillsForSitemap", () => {
    it("公開済み議案の id・更新日・会期だけを返し、下書きは含めない", async () => {
      const published = await createTestBill({ publish_status: "published" });
      const draft = await createTestBill({ publish_status: "draft" });
      billIds.push(published.id, draft.id);

      const result = await findPublishedBillsForSitemap();

      const found = result.find((b) => b.id === published.id);
      expect(Object.keys(found ?? {}).sort()).toEqual([
        "council_session_id",
        "id",
        "updated_at",
      ]);
      expect(result.some((b) => b.id === draft.id)).toBe(false);
    });

    it("1 回に読める行数より多くても、全部を 1 度ずつ返す", async () => {
      const COUNT = 1001;
      const { data: bills, error } = await adminClient
        .from("bills")
        .insert(
          Array.from({ length: COUNT }, (_, i) => ({
            name: `サイトマップのテスト議案${i}`,
            status: "submitted" as const,
            publish_status: "published" as const,
          }))
        )
        .select("id");
      expect(error).toBeNull();
      expect(bills?.length).toBeGreaterThan(0);
      try {
        const result = await findPublishedBillsForSitemap();
        const ids = new Set(result.map((b) => b.id));
        expect(result.length).toBeGreaterThanOrEqual(COUNT);
        expect(ids.size).toBe(result.length);
      } finally {
        const { error: cleanupError } = await adminClient
          .from("bills")
          .delete()
          .like("name", "サイトマップのテスト議案%");
        expect(cleanupError).toBeNull();
      }
    });
  });

  // ============================================================
  // findPublishedBillById
  // ============================================================

  describe("findPublishedBillById", () => {
    it("公開済み議案を取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        name: "公開テスト議案",
      });
      billIds.push(bill.id);

      const result = await findPublishedBillById(bill.id);

      expect(result).not.toBeNull();
      expect(result?.name).toBe("公開テスト議案");
    });

    it("下書き議案は取得できない", async () => {
      const bill = await createTestBill({ publish_status: "draft" });
      billIds.push(bill.id);

      const result = await findPublishedBillById(bill.id);

      expect(result).toBeNull();
    });

    it("存在しないIDではnullを返す", async () => {
      const result = await findPublishedBillById(
        "00000000-0000-0000-0000-000000000000"
      );

      expect(result).toBeNull();
    });
  });

  // ============================================================
  // findBillById
  // ============================================================

  describe("findBillById", () => {
    it("ステータス問わず議案を取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "draft",
        name: "管理者用テスト議案",
      });
      billIds.push(bill.id);

      const result = await findBillById(bill.id);

      expect(result).not.toBeNull();
      expect(result?.name).toBe("管理者用テスト議案");
    });

    it("存在しないIDではnullを返す", async () => {
      const result = await findBillById("00000000-0000-0000-0000-000000000000");

      expect(result).toBeNull();
    });
  });

  // ============================================================
  // findMiraiStanceByBillId
  // ============================================================

  describe("findMiraiStanceByBillId", () => {
    it("現在のDBにはmirai_stancesテーブルが存在しないため常にnullを返す", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);

      const result = await findMiraiStanceByBillId(bill.id);

      expect(result).toBeNull();
    });
  });

  // ============================================================
  // findTagsByBillId
  // ============================================================

  describe("findTagsByBillId", () => {
    it("議案のタグを取得できる", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);
      const tag = await createTestTag({ label: "テストタグ用ラベル" });
      tagIds.push(tag.id);
      await createTestBillTag(bill.id, tag.id);

      const result = await findTagsByBillId(bill.id);

      expect(result).not.toBeNull();
      expect(result).toHaveLength(1);
      expect(result?.[0].tags).toEqual(
        expect.objectContaining({
          id: tag.id,
          label: "テストタグ用ラベル",
        })
      );
    });

    it("タグが存在しない場合は空配列を返す", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);

      const result = await findTagsByBillId(bill.id);

      expect(result).toEqual([]);
    });
  });

  // ============================================================
  // findBillContentByDifficulty
  // ============================================================

  describe("findBillContentByDifficulty", () => {
    it("指定した難易度の議案コンテンツを取得できる", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);
      await createTestBillContent(bill.id, {
        difficulty_level: "normal",
        title: "ふつうタイトル",
      });
      await createTestBillContent(bill.id, {
        difficulty_level: "hard",
        title: "むずかしいタイトル",
      });

      const result = await findBillContentByDifficulty(bill.id, "normal");

      expect(result).not.toBeNull();
      expect(result?.title).toBe("ふつうタイトル");
      expect(result?.difficulty_level).toBe("normal");
    });

    it("該当する難易度がない場合はnullを返す", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findBillContentByDifficulty(bill.id, "hard");

      expect(result).toBeNull();
    });
  });

  // ============================================================
  // findTagsByBillIds
  // ============================================================

  describe("findTagsByBillIds", () => {
    it("複数の議案のタグを一括取得してグループ化できる", async () => {
      const bill1 = await createTestBill();
      const bill2 = await createTestBill();
      billIds.push(bill1.id, bill2.id);

      const tag1 = await createTestTag({ label: "タグA-一括取得テスト" });
      const tag2 = await createTestTag({ label: "タグB-一括取得テスト" });
      tagIds.push(tag1.id, tag2.id);

      await createTestBillTag(bill1.id, tag1.id);
      await createTestBillTag(bill1.id, tag2.id);
      await createTestBillTag(bill2.id, tag1.id);

      const result = await findTagsByBillIds([bill1.id, bill2.id]);

      expect(result.get(bill1.id)).toHaveLength(2);
      expect(result.get(bill2.id)).toHaveLength(1);
    });

    it("空配列を渡した場合は空のMapを返す", async () => {
      const result = await findTagsByBillIds([]);

      expect(result.size).toBe(0);
    });
  });

  // ============================================================
  // findPublishedBillsByDietSession
  // ============================================================

  describe("findPublishedBillsByDietSession", () => {
    it("定例会IDに紐づく公開済み議案を取得できる", async () => {
      const session = await createTestDietSession();
      councilSessionIds.push(session.id);

      const bill = await createTestBill({
        publish_status: "published",
        council_session_id: session.id,
        published_at: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findPublishedBillsByDietSession(
        session.id,
        "normal"
      );

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(bill.id);
      expect(result[0].bill_contents).toHaveLength(1);
    });

    it("別の会期の議案は含まれない", async () => {
      const session1 = await createTestDietSession({
        slug: `session1-${Date.now()}`,
      });
      const session2 = await createTestDietSession({
        slug: `session2-${Date.now()}`,
      });
      councilSessionIds.push(session1.id, session2.id);

      const bill = await createTestBill({
        publish_status: "published",
        council_session_id: session1.id,
        published_at: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findPublishedBillsByDietSession(
        session2.id,
        "normal"
      );

      expect(result).toHaveLength(0);
    });
  });

  // ============================================================
  // findPreviousSessionBills
  // ============================================================

  describe("findPreviousSessionBills", () => {
    it("前回の定例会の公開済み議案を件数制限ありで取得できる", async () => {
      const session = await createTestDietSession();
      councilSessionIds.push(session.id);

      const bill1 = await createTestBill({
        publish_status: "published",
        council_session_id: session.id,
        published_at: new Date(Date.now() - 1000).toISOString(),
      });
      const bill2 = await createTestBill({
        publish_status: "published",
        council_session_id: session.id,
        published_at: new Date().toISOString(),
      });
      billIds.push(bill1.id, bill2.id);
      await createTestBillContent(bill1.id, { difficulty_level: "normal" });
      await createTestBillContent(bill2.id, { difficulty_level: "normal" });

      const result = await findPreviousSessionBills(session.id, "normal", 1);

      expect(result).toHaveLength(1);
    });

    it("公開済み議案がない場合は空配列を返す", async () => {
      const session = await createTestDietSession();
      councilSessionIds.push(session.id);

      const result = await findPreviousSessionBills(session.id, "normal", 10);

      expect(result).toEqual([]);
    });
  });

  // ============================================================
  // countPublishedBillsByDietSession
  // ============================================================

  describe("countPublishedBillsByDietSession", () => {
    it("公開済み議案数を正しくカウントできる", async () => {
      const session = await createTestDietSession();
      councilSessionIds.push(session.id);

      const bill1 = await createTestBill({
        publish_status: "published",
        council_session_id: session.id,
        published_at: new Date().toISOString(),
      });
      const bill2 = await createTestBill({
        publish_status: "published",
        council_session_id: session.id,
        published_at: new Date().toISOString(),
      });
      const draftBill = await createTestBill({
        publish_status: "draft",
        council_session_id: session.id,
      });
      billIds.push(bill1.id, bill2.id, draftBill.id);
      await createTestBillContent(bill1.id, { difficulty_level: "normal" });
      await createTestBillContent(bill2.id, { difficulty_level: "normal" });
      await createTestBillContent(draftBill.id, { difficulty_level: "normal" });

      const count = await countPublishedBillsByDietSession(
        session.id,
        "normal"
      );

      expect(count).toBe(2);
    });

    it("該当する議案がない場合は0を返す", async () => {
      const session = await createTestDietSession();
      councilSessionIds.push(session.id);

      const count = await countPublishedBillsByDietSession(
        session.id,
        "normal"
      );

      expect(count).toBe(0);
    });
  });

  // ============================================================
  // findFeaturedTags
  // ============================================================

  describe("findFeaturedTags", () => {
    it("featured_priorityが設定されているタグを取得できる", async () => {
      const tag = await createTestTag({
        label: `featured-tag-${Date.now()}`,
        featured_priority: 1,
      });
      tagIds.push(tag.id);

      const result = await findFeaturedTags();

      const found = result.find((t) => t.id === tag.id);
      expect(found).toBeDefined();
      expect(found?.featured_priority).toBe(1);
    });

    it("featured_priorityがnullのタグは含まれない", async () => {
      const tag = await createTestTag({
        label: `non-featured-tag-${Date.now()}`,
      });
      tagIds.push(tag.id);

      const result = await findFeaturedTags();

      const found = result.find((t) => t.id === tag.id);
      expect(found).toBeUndefined();
    });
  });

  // ============================================================
  // findPublishedBillTagLinks
  // ============================================================

  describe("findPublishedBillTagLinks", () => {
    it("公開議案のテーマだけを数える（下書きの議案は入らない）", async () => {
      const published = await createTestBill({
        publish_status: "published",
        published_at: new Date().toISOString(),
      });
      billIds.push(published.id);
      const draft = await createTestBill({ publish_status: "draft" });
      billIds.push(draft.id);
      const tag = await createTestTag({ label: `tag-links-${Date.now()}` });
      tagIds.push(tag.id);
      await createTestBillTag(published.id, tag.id);
      await createTestBillTag(draft.id, tag.id);

      const result = await findPublishedBillTagLinks();

      expect(result.filter((r) => r.tag_id === tag.id)).toHaveLength(1);
    });
  });

  // ============================================================
  // findPublishedBillCandidatesByTag
  // ============================================================

  describe("findPublishedBillCandidatesByTag", () => {
    it("テーマが付いた公開議案を、選んだ説明があるものだけ返す", async () => {
      const session = await createTestDietSession();
      councilSessionIds.push(session.id);
      const tag = await createTestTag({ label: `tag-cand-${Date.now()}` });
      tagIds.push(tag.id);

      const withNormal = await createTestBill({
        publish_status: "published",
        council_session_id: session.id,
        published_at: new Date().toISOString(),
      });
      billIds.push(withNormal.id);
      await createTestBillContent(withNormal.id, {
        difficulty_level: "normal",
      });
      await createTestBillTag(withNormal.id, tag.id);

      const hardOnly = await createTestBill({
        publish_status: "published",
        published_at: new Date().toISOString(),
      });
      billIds.push(hardOnly.id);
      await createTestBillContent(hardOnly.id, { difficulty_level: "hard" });
      await createTestBillTag(hardOnly.id, tag.id);

      const draft = await createTestBill({ publish_status: "draft" });
      billIds.push(draft.id);
      await createTestBillContent(draft.id, { difficulty_level: "normal" });
      await createTestBillTag(draft.id, tag.id);

      const result = await findPublishedBillCandidatesByTag(tag.id, "normal");

      expect(result).toEqual([
        {
          id: withNormal.id,
          name: withNormal.name,
          council_session_id: session.id,
        },
      ]);
    });
  });

  // ============================================================
  // findPublishedBillCandidatesByTerm
  // ============================================================

  describe("findPublishedBillCandidatesByTerm", () => {
    /** ほかのテストの議案に当たらないよう、毎回ちがう番号を全角で入れる */
    const wideDigits = (n: string) =>
      n.replace(/[0-9]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0));
    const termPattern = (raw: string) =>
      toIlikePattern(normalizeSearchQuery(raw) ?? "");

    it("全角の英数字・括弧で書かれた議案名に、半角の検索語で当たる", async () => {
      const n = String(Date.now());
      const bill = await createTestBill({
        name: `補正予算（第１号）ＴＩＣＡＤ${wideDigits(n)}`,
        publish_status: "published",
        published_at: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findPublishedBillCandidatesByTerm(
        termPattern(`(第1号)TICAD${n}`),
        "normal"
      );

      expect(result.map((r) => r.id)).toEqual([bill.id]);
    });

    it("全角の題・要約にも当たり、下書きと選んでいない説明だけの議案は数えない", async () => {
      const n = String(Date.now());
      const byTitle = await createTestBill({
        publish_status: "published",
        published_at: new Date().toISOString(),
      });
      billIds.push(byTitle.id);
      await createTestBillContent(byTitle.id, {
        difficulty_level: "normal",
        title: `第３１４条の７ 番号${wideDigits(n)}`,
      });

      const bySummary = await createTestBill({
        publish_status: "published",
        published_at: new Date().toISOString(),
      });
      billIds.push(bySummary.id);
      await createTestBillContent(bySummary.id, {
        difficulty_level: "normal",
        summary: `延べ面積は１２０㎡です。番号${wideDigits(n)}`,
      });

      const draft = await createTestBill({ publish_status: "draft" });
      billIds.push(draft.id);
      await createTestBillContent(draft.id, {
        difficulty_level: "normal",
        title: `番号${wideDigits(n)}`,
      });

      const hardOnly = await createTestBill({
        publish_status: "published",
        published_at: new Date().toISOString(),
      });
      billIds.push(hardOnly.id);
      await createTestBillContent(hardOnly.id, {
        difficulty_level: "hard",
        title: `番号${wideDigits(n)}`,
      });

      const result = await findPublishedBillCandidatesByTerm(
        termPattern(`番号${n}`),
        "normal"
      );
      expect(result.map((r) => r.id).sort()).toEqual(
        [byTitle.id, bySummary.id].sort()
      );

      // 全角・半角が混ざった書き方と、NFKC で形が変わる文字（㎡ → m2）にも当たる
      const mixed = await findPublishedBillCandidatesByTerm(
        termPattern("314条の7"),
        "normal"
      );
      expect(mixed.map((r) => r.id)).toContain(byTitle.id);
      const square = await findPublishedBillCandidatesByTerm(
        termPattern("120㎡"),
        "normal"
      );
      expect(square.map((r) => r.id)).toContain(bySummary.id);
    });
  });

  // ============================================================
  // findPublishedBillCandidatesByBody
  // ============================================================

  describe("findPublishedBillCandidatesByBody", () => {
    it("本文に語がある公開議案だけを返し、下書きと選んでいない説明は数えない", async () => {
      const word = `本文だけの言葉${Date.now()}`;
      const create = async (
        publishStatus: "published" | "draft",
        level: "normal" | "hard"
      ) => {
        const bill = await createTestBill({ publish_status: publishStatus });
        billIds.push(bill.id);
        await createTestBillContent(bill.id, {
          difficulty_level: level,
          content: `## くわしく\n\n${word}のことです。`,
        });
        return bill.id;
      };
      const published = await create("published", "normal");
      await create("draft", "normal");
      await create("published", "hard");

      const pattern = toIlikePattern(word);
      const result = await findPublishedBillCandidatesByBody(pattern, "normal");
      expect(result.map((r) => r.id)).toEqual([published]);
      // 題と短い説明だけを見る探し方では当たらない
      expect(
        await findPublishedBillCandidatesByTerm(pattern, "normal")
      ).toEqual([]);
    });
  });

  // ============================================================
  // findBillsByNamePattern
  // ============================================================

  describe("findBillsByNamePattern", () => {
    it("全角・半角が混ざった議案名に、NFKC でそろえた条例名で当たる（公開していない議案も）", async () => {
      const n = String(Date.now());
      const wide = n.replace(/[0-9]/g, (c) =>
        String.fromCharCode(c.charCodeAt(0) + 0xfee0)
      );
      const mixed = await createTestBill({
        name: `第3${wide}条の７第１項に掲げる寄附金に関する条例の一部改正`,
      });
      billIds.push(mixed.id);

      const result = await findBillsByNamePattern(
        toIlikePattern(`第3${n}条の7第1項に掲げる寄附金に関する条例`)
      );

      expect(result.map((r) => r.id)).toEqual([mixed.id]);
    });
  });

  // ============================================================
  // findFeaturedBillsWithContents
  // ============================================================

  describe("findFeaturedBillsWithContents", () => {
    it("注目の議案を取得できる", async () => {
      const session = await createTestDietSession();
      councilSessionIds.push(session.id);

      const bill = await createTestBill({
        publish_status: "published",
        is_featured: true,
        council_session_id: session.id,
        published_at: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, {
        difficulty_level: "normal",
        title: "注目議案タイトル",
      });

      const result = await findFeaturedBillsWithContents("normal", session.id);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
      expect(found?.is_featured).toBe(true);
      expect(found?.bill_contents).toHaveLength(1);
      expect(found?.bill_contents[0].title).toBe("注目議案タイトル");
    });

    it("is_featured=falseの議案は含まれない", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        is_featured: false,
        published_at: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findFeaturedBillsWithContents("normal", null);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeUndefined();
    });

    it.each([
      "draft",
      "coming_soon",
    ] as const)("公開していない（%s）注目の議案は含まれない", async (publishStatus) => {
      const bill = await createTestBill({
        publish_status: publishStatus,
        is_featured: true,
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findFeaturedBillsWithContents("normal", null);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeUndefined();
    });

    it("councilSessionIdがnullの場合は全会期から取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        is_featured: true,
        published_at: new Date().toISOString(),
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, { difficulty_level: "normal" });

      const result = await findFeaturedBillsWithContents("normal", null);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
    });
  });

  // ============================================================
  // findComingSoonBills
  // ============================================================

  describe("findComingSoonBills", () => {
    it("coming_soon議案を取得できる", async () => {
      const session = await createTestDietSession();
      councilSessionIds.push(session.id);

      const bill = await createTestBill({
        publish_status: "coming_soon",
        council_session_id: session.id,
        name: "近日公開テスト議案",
      });
      billIds.push(bill.id);
      await createTestBillContent(bill.id, {
        difficulty_level: "normal",
        title: "近日公開タイトル",
      });

      const result = await findComingSoonBills(session.id);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
      expect(found?.name).toBe("近日公開テスト議案");
    });

    it("councilSessionIdがnullの場合は全会期から取得できる", async () => {
      const bill = await createTestBill({
        publish_status: "coming_soon",
        name: "全会期近日公開テスト",
      });
      billIds.push(bill.id);

      const result = await findComingSoonBills(null);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeDefined();
    });

    it("publishedの議案は含まれない", async () => {
      const bill = await createTestBill({
        publish_status: "published",
        published_at: new Date().toISOString(),
      });
      billIds.push(bill.id);

      const result = await findComingSoonBills(null);

      const found = result.find((b) => b.id === bill.id);
      expect(found).toBeUndefined();
    });
  });

  // ============================================================
  // findPreviewToken
  // ============================================================

  describe("findPreviewToken", () => {
    it("有効なプレビュートークンを取得できる", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);

      const futureDate = new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ).toISOString();
      const previewToken = await createTestPreviewToken(bill.id, {
        token: "valid-test-token",
        expires_at: futureDate,
      });

      const result = await findPreviewToken(bill.id, "valid-test-token");

      expect(result).not.toBeNull();
      expect(result?.expires_at).toBe(previewToken.expires_at);
    });

    it("存在しないトークンではnullを返す", async () => {
      const bill = await createTestBill();
      billIds.push(bill.id);

      const result = await findPreviewToken(bill.id, "nonexistent-token");

      expect(result).toBeNull();
    });

    it("別の議案のトークンでは取得できない", async () => {
      const bill1 = await createTestBill();
      const bill2 = await createTestBill();
      billIds.push(bill1.id, bill2.id);

      await createTestPreviewToken(bill1.id, {
        token: "bill1-token",
      });

      const result = await findPreviewToken(bill2.id, "bill1-token");

      expect(result).toBeNull();
    });
  });
});
