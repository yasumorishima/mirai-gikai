import { describe, expect, it } from "vitest";
import {
  mergePeriods,
  parsePastPeriods,
  parsePlenaryLine,
  parseUpcomingSchedule,
} from "./parse-schedule";

// 市会の「過去の定例会・臨時会日程」の形（全角数字・「市会臨時会」・1 日だけの臨時会）
const PAST_HTML = `<html><body><div id="main">
<h2>令和８年</h2>
<p><a href="nittei2603.html">令和８年第３回定例会</a><br>（令和8年9月7日～9月25日）</p>
<h2>令和５年</h2>
<p><a href="a.html">令和５年第１回市会臨時会</a><br>（令和５年６月27日）</p>
<p><a href="b.html">令和５年第１回定例会</a><br>（令和5年1月30日～3月16日）</p>
<p><a href="c.html">令和元年第２回定例会</a><br>（令和元年5月17日～6月4日）</p>
<p><a href="d.html">平成３１年第１回定例会</a><br>（平成31年1月28日～3月19日）</p>
</div></body></html>`;

// 「定例会・委員会の予定」の形（h5 の会期名の下に h6 の日付と p の行。資料のリンク付き）
const UPCOMING_HTML = `<html><body><div id="main">
<div class="wysiwyg_wp"><div class="h3bg"><div><h3><span><strong>定例会 </strong></span></h3></div></div>
<div class="h5bg"><div><h5><span><strong>令和8年第4回市会定例会日程</strong></span></h5></div></div>
<h6>10月28日（水曜日）</h6><p>午前10時　市会運営委員会</p>
<h6>10月29日（木曜日）</h6><p>午前9時15分 　市会運営委員会<br>午前10時　本会議（第1日）会期決定（<a href="x.pdf">質疑通告（PDF：127KB）</a>）（<a href="y.pdf">討論通告（PDF：63KB）</a>）<br>本会議終了後　決算第一特別委員会（運営方法等協議）</p>
<h6>12月15日（火曜日）</h6><p>午前10時　本会議（第5日）議案議決（<a href="a.pdf">通告（PDF：113KB）</a>）、追加議案上程・質疑（<a href="b.pdf">通告（PDF：237KB）</a>）・付託<br>本会議休憩中　総務委員会（<a href="c.pdf">招集通知（PDF：55KB）</a>）<br>常任委員会終了後　市会運営委員会<br>　　　　　　　　　本会議　追加議案議決（<a href="d.pdf">通告（PDF：58KB）</a>）</p>
</div>
<div class="wysiwyg_wp"><div class="h5bg"><div><h5><span><strong>令和9年第1回市会定例会日程</strong></span></h5></div></div>
<h6>1月27日（水曜日）</h6><p>午前9時15分　市会運営委員会<br>午前10時　本会議（第1日）会期決定</p>
<h6>2月2日（火曜日）～2月3日（水曜日）</h6><p>特別委員会</p>
<h6>3月16日（火曜日）</h6><p>午後2時　本会議（第5日）予算議決</p>
</div>
<div class="wysiwyg_wp"><div class="h3bg"><div><h3><span>委員会等</span></h3></div></div><p>現在、予定されている日程はありません。</p></div>
</div></body></html>`;

describe("parsePastPeriods", () => {
  it("令和の会期の初日と最終日を読み、平成は読まない", () => {
    expect(parsePastPeriods(PAST_HTML)).toEqual({
      "r08-3": { start: "2026-09-07", end: "2026-09-25", source: "past" },
      "r05-r1": { start: "2023-06-27", end: "2023-06-27", source: "past" },
      "r05-1": { start: "2023-01-30", end: "2023-03-16", source: "past" },
      "r01-2": { start: "2019-05-17", end: "2019-06-04", source: "past" },
    });
  });

  it("年をまたぐ会期は最終日を翌年にする", () => {
    const html =
      "<div id='main'>令和7年第4回定例会（令和7年12月20日～1月10日）</div>";
    expect(parsePastPeriods(html)["r07-4"]).toEqual({
      start: "2025-12-20",
      end: "2026-01-10",
      source: "past",
    });
  });
});

describe("parsePlenaryLine", () => {
  it("時刻と本会議の議事を分ける", () => {
    expect(parsePlenaryLine("午前10時　本会議（第1日）会期決定")).toEqual({
      time: "午前10時",
      label: "本会議（第1日）会期決定",
    });
  });

  it("時刻の無い続きの本会議も読む", () => {
    expect(parsePlenaryLine("　　　本会議　追加議案議決")).toEqual({
      time: null,
      label: "本会議 追加議案議決",
    });
  });

  it("本会議の休憩中・終了後の委員会や、ほかの会議は読まない", () => {
    expect(parsePlenaryLine("本会議休憩中　総務委員会")).toBeNull();
    expect(parsePlenaryLine("本会議終了後　決算第一特別委員会")).toBeNull();
    expect(parsePlenaryLine("午前10時　市会運営委員会")).toBeNull();
  });
});

describe("parseUpcomingSchedule", () => {
  it("会期ごとに本会議の日付・時刻・議事を読み、資料のリンクの文字は外す", () => {
    expect(parseUpcomingSchedule(UPCOMING_HTML)).toEqual([
      {
        slug: "r08-4",
        name: "令和8年第4回定例会",
        plenaries: [
          {
            date: "2026-10-29",
            time: "午前10時",
            label: "本会議（第1日）会期決定",
          },
          {
            date: "2026-12-15",
            time: "午前10時",
            label: "本会議（第5日）議案議決、追加議案上程・質疑・付託",
          },
          { date: "2026-12-15", time: null, label: "本会議 追加議案議決" },
        ],
      },
      {
        slug: "r09-1",
        name: "令和9年第1回定例会",
        plenaries: [
          {
            date: "2027-01-27",
            time: "午前10時",
            label: "本会議（第1日）会期決定",
          },
          {
            date: "2027-03-16",
            time: "午後2時",
            label: "本会議（第5日）予算議決",
          },
        ],
      },
    ]);
  });

  it("年をまたぐ回は、1 月の日付を翌年にする", () => {
    const html = `<div class="h5bg"><div><h5>令和9年第4回市会定例会日程</h5></div></div>
<h6>12月20日（月曜日）</h6><p>午前10時　本会議（第1日）会期決定</p>
<h6>1月10日（月曜日）</h6><p>午前10時　本会議（第2日）議案議決</p>`;
    expect(parseUpcomingSchedule(html)[0].plenaries.map((p) => p.date)).toEqual(
      ["2027-12-20", "2028-01-10"]
    );
  });

  it("会期の見出しが無ければ空", () => {
    expect(parseUpcomingSchedule("<p>予定はありません</p>")).toEqual([]);
  });
});

describe("mergePeriods", () => {
  const upcoming = parseUpcomingSchedule(UPCOMING_HTML);

  it("予定の会期は本会議の最初と最後の日にする", () => {
    const merged = mergePeriods({}, {}, upcoming);
    expect(merged["r08-4"]).toEqual({
      start: "2026-10-29",
      end: "2026-12-15",
      source: "schedule",
    });
    expect(merged["r09-1"]).toEqual({
      start: "2027-01-27",
      end: "2027-03-16",
      source: "schedule",
    });
  });

  it("過去の日程のページにある会期はそちらを使う", () => {
    const past = {
      "r08-4": {
        start: "2026-10-29",
        end: "2026-12-16",
        source: "past" as const,
      },
    };
    expect(mergePeriods({}, past, upcoming)["r08-4"].source).toBe("past");
  });

  it("どちらのページからも消えた会期は前回の値を残す", () => {
    const previous = {
      "r08-3": {
        start: "2026-09-07",
        end: "2026-09-25",
        source: "schedule" as const,
      },
    };
    expect(mergePeriods(previous, {}, [])).toEqual(previous);
  });
});
