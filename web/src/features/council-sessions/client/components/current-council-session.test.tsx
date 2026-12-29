// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ScheduleSessionView } from "../../shared/utils/council-schedule";
import { CurrentCouncilSession } from "./current-council-session";

const planned: ScheduleSessionView = {
  slug: "r09-1",
  name: "令和9年第1回定例会",
  start: "2027-01-27",
  end: "2027-03-16",
  periodUnknown: false,
  status: "open",
  days: [],
};

describe("CurrentCouncilSession", () => {
  afterEach(cleanup);

  it("初日に議案がまだ載っていなくても、市の予定で開会中と出す", () => {
    const { container } = render(
      <CurrentCouncilSession
        session={null}
        scheduledSession={planned}
        nextPlenary={{ dateLabel: "1月27日（水）", daysLeft: 0 }}
        hasSessionBills={false}
      />
    );
    expect(container.textContent).toContain("市会の開会中");
    expect(container.textContent).toContain("できたものから順に載せます");
    expect(container.textContent).toContain("第1回定例会");
    expect(container.textContent).toContain("今日は本会議の日です");
  });

  it("会期の外では、次の本会議まであと何日かを出す", () => {
    const { container } = render(
      <CurrentCouncilSession
        session={null}
        scheduledSession={null}
        nextPlenary={{ dateLabel: "1月27日（水）", daysLeft: 34 }}
        hasSessionBills={false}
      />
    );
    expect(container.textContent).toContain("市会の閉会中");
    expect(container.textContent).not.toContain("できたものから順に載せます");
    expect(container.textContent).toContain(
      "次の本会議は1月27日（水） あと34日"
    );
    expect(container.querySelector("a")?.getAttribute("href")).toBe(
      "/schedule"
    );
  });

  it("開会中の回の議案を載せていれば、まだ載せていないという文は出さない", () => {
    const { container } = render(
      <CurrentCouncilSession
        session={null}
        scheduledSession={planned}
        nextPlenary={null}
        hasSessionBills
      />
    );
    expect(container.textContent).not.toContain("まだ載せていません");
  });
});
