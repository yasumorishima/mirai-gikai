import {
  Anchor,
  ArrowDown,
  ArrowRight,
  BriefcaseMedical,
  Building2,
  CircleParking,
  HeartHandshake,
  HousePlus,
  Landmark,
  type LucideIcon,
  Pointer,
  Repeat,
  Search,
  Tent,
  TreePine,
  UsersRound,
  Volleyball,
} from "lucide-react";
import type { Route } from "next";
import Form from "next/form";
import Link from "next/link";
import {
  FOLD_SUMMARY_CLASS,
  FOLD_SUMMARY_GIST_CLASS,
  FoldMark,
} from "@/components/fold-mark";
import { FoldMemory } from "@/components/fold-memory";
import { IconLabel } from "@/components/icon-label";
import { JumpBackLink } from "@/components/jump-back-link";
import { PRESS_CLASS, PRESS_SELECTED_CLASS } from "@/components/press-style";
import { Button } from "@/components/ui/button";
import { SEARCH_QUERY_MAX_LENGTH } from "@/features/bills/shared/utils/search-query";
import { Phrased } from "@/lib/phrase/phrased";
import { routes } from "@/lib/routes";
import { formatDateJa } from "@/lib/utils/date";
import {
  changingFacilities,
  countByKind,
  type Facility,
  type FacilityKind,
  facilityKindLabel,
  isNextUnknown,
  searchFacilities,
  shortFacilityName,
  type Term,
} from "../../shared/utils/facilities-view";

/** nextUnknown は、もうすぐ終わるのに次の相手がまだ無いか */
type Row = Facility & { nextUnknown: boolean };

const PICK_ID = "facilities-pick";
const LIST_ID = "facilities-list";
/** 一覧で、初めから見せる数 */
const FIRST = 10;

const KIND_ICONS: Record<FacilityKind, LucideIcon> = {
  care: HeartHandshake,
  community: UsersRound,
  senior: HousePlus,
  sports: Volleyball,
  culture: Landmark,
  park: TreePine,
  welfare: BriefcaseMedical,
  youth: Tent,
  housing: Building2,
  parking: CircleParking,
  port: Anchor,
  rest: Building2,
};

/** 「市の施設をまかせる相手」のページの中身。指定管理者を決めた議案を、施設ごとに見せる */
export function CityFacilities({
  facilities: found,
  today,
  kind,
  query,
}: {
  facilities: readonly Facility[];
  today: string;
  /** 選んでいる種類 */
  kind?: FacilityKind;
  /** 打った言葉 */
  query: string;
}) {
  const facilities = found.map((f) => ({
    ...f,
    nextUnknown: isNextUnknown(f, today),
  }));
  const changing = changingFacilities(facilities);
  const shown = query
    ? searchFacilities(facilities, query)
    : facilities.filter((f) => f.kind === kind);
  return (
    // 中身が変わったら作り直す（ふりがなが付いた文字は React が書き換えられない）
    <div key={`${kind}:${query}`} className="flex flex-col gap-6">
      <FoldMemory />
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">
          <Phrased text="市の施設をまかせる相手" />
        </h1>
        <p className="leading-relaxed">
          <Phrased text="地区センターや公園など、市の施設には、市に代わって会社や団体が運営しているものがあります。どの団体にいつまでまかせるかは、市会で決めます。" />
        </p>
      </div>

      <section
        aria-labelledby={PICK_ID}
        className="flex flex-col gap-4 rounded-2xl border border-mirai-panel bg-white p-4"
      >
        <h2
          id={PICK_ID}
          tabIndex={-1}
          className="text-lg font-bold outline-hidden"
        >
          <IconLabel icon={Search}>施設を探す</IconLabel>
        </h2>
        <SearchForm query={query} />
        {/* 言葉で探したときは、結果を先に見せる（種類の下だと、画面の外に出る） */}
        {!query && <KindNav facilities={facilities} kind={kind} />}
      </section>

      {(kind || query) && (
        <section aria-labelledby={LIST_ID} className="flex flex-col gap-3">
          <h2
            id={LIST_ID}
            tabIndex={-1}
            className="text-lg font-bold outline-hidden"
          >
            <Phrased
              text={`${
                kind
                  ? facilityKindLabel(kind)
                  : `「${query}」が名前に入る施設・団体`
              }（${shown.length}件）`}
            />
          </h2>
          {shown.length === 0 ? (
            <p className="rounded-2xl border border-mirai-panel bg-white p-4 leading-relaxed">
              <Phrased text="見つかりませんでした。施設の名前の一部だけを入れるか、下の種類から選んでください。" />
            </p>
          ) : (
            <>
              <FacilityRows facilities={shown.slice(0, FIRST)} Heading="h3" />
              {shown.length > FIRST && (
                <details
                  id="facilities-more"
                  className="rounded-2xl border border-mirai-panel bg-white"
                >
                  <summary className={`${FOLD_SUMMARY_CLASS} px-4 py-2`}>
                    <span className="font-bold">
                      <Phrased text={`残りの${shown.length - FIRST}件`} />
                    </span>
                    <FoldMark />
                  </summary>
                  <div className="px-3 pb-4">
                    <FacilityRows
                      facilities={shown.slice(FIRST)}
                      Heading="h3"
                    />
                  </div>
                </details>
              )}
            </>
          )}
          <JumpBackLink targetId={PICK_ID}>探し直す</JumpBackLink>
        </section>
      )}

      {query && (
        <div className="rounded-2xl border border-mirai-panel bg-white p-4">
          <KindNav facilities={facilities} />
        </div>
      )}

      {changing.length > 0 && !query && !kind && (
        <details
          id="facilities-changing"
          className="rounded-2xl border border-mirai-panel bg-white"
        >
          <summary className={FOLD_SUMMARY_GIST_CLASS}>
            <h2 className="text-lg font-bold">
              <IconLabel icon={Repeat}>
                <Phrased text="これから相手の名前が変わる施設" />
              </IconLabel>
            </h2>
            <span className="row-span-2">
              <FoldMark />
            </span>
            <span className="text-sm text-mirai-text">
              <Phrased text={`${changing.length}件・いまと次の相手`} />
            </span>
          </summary>
          <div className="flex flex-col gap-3 px-3 pb-4">
            <p className="px-1 text-sm leading-relaxed">
              <Phrased text="市会で決めた、次の相手の名前がいまと違う施設です。団体の名前や、組む会社の一部だけが変わったものも入っています。" />
            </p>
            <FacilityRows facilities={changing} Heading="h3" />
          </div>
        </details>
      )}

      <details
        id="facilities-notes"
        className="rounded-2xl border border-mirai-panel bg-white"
      >
        <summary className={FOLD_SUMMARY_GIST_CLASS}>
          <h2 className="text-lg font-bold">この一覧の作り方</h2>
          <span className="row-span-2">
            <FoldMark />
          </span>
          <span className="text-sm text-mirai-text">
            <Phrased text="もとにした議案と、数え方" />
          </span>
        </summary>
        <ul className="flex list-disc flex-col gap-1 px-4 pb-4 pl-9 text-sm leading-relaxed">
          <li>
            令和元年の第2回定例会からあとに、市会で可決された「指定管理者の指定」の議案の表から作りました。それより前に決めて、いまも続いているものは載せていません。
          </li>
          <li>
            いくつかの施設をまとめて1つの相手にまかせるときは、1件に数えています。まとめ方が変わる施設は、いまのまとめ方で出しています。
          </li>
          <li>
            次も同じ相手のときは、続けて1つにまとめ、次の期間の終わりの日を出しています。
          </li>
          <li>
            議案に始まる日が書かれていない新しい施設は、「使い始める日から」としています。もう使い始めたかどうかは、議案からは分かりません。
          </li>
          <li>
            団体を選んだ方法と、かかるお金は、議案の表に書かれていないので載せていません。
          </li>
          <li>種類は、施設の名前から、このサイトで分けました。</li>
        </ul>
      </details>
    </div>
  );
}

function SearchForm({ query }: { query: string }) {
  return (
    <Form
      action={routes.facilities()}
      role="search"
      className="flex flex-col gap-2"
    >
      <label htmlFor="facility-q" className="text-sm">
        <Phrased text="施設か団体の名前（一部でも探せます）" />
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="facility-q"
          type="search"
          name="q"
          required
          pattern=".*\S.*"
          title="施設か団体の名前を入れてください"
          defaultValue={query}
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          // 16px 未満だと iPhone が入力時に拡大する
          className="h-12 min-w-0 flex-1 basis-40 rounded-full border border-input bg-white px-5 text-base outline-hidden focus:border-black focus-visible:ring-[3px] focus-visible:ring-mirai-focus"
        />
        <Button type="submit" className="h-12 px-6 text-base">
          探す
        </Button>
      </div>
    </Form>
  );
}

function KindNav({
  facilities,
  kind,
}: {
  facilities: readonly Facility[];
  kind?: FacilityKind;
}) {
  return (
    <nav aria-labelledby="facilities-kinds" className="flex flex-col gap-2">
      <h3
        id="facilities-kinds"
        className="flex items-center gap-2 text-sm font-bold"
      >
        <Pointer
          className="size-5 shrink-0 text-primary-accent print:hidden"
          aria-hidden
        />
        <span>
          <Phrased text="種類を押すと、一覧が出ます" />
        </span>
      </h3>
      <div
        role="list"
        className="grid grid-cols-2 gap-2 md:grid-cols-3 big-text:grid-cols-1"
      >
        {countByKind(facilities).map(({ kind: k, label, count }) => {
          const Icon = KIND_ICONS[k];
          const selected = k === kind;
          return (
            <div role="listitem" key={k} className="flex">
              <Link
                href={`${routes.facilities(k)}#${LIST_ID}` as Route}
                aria-current={selected ? "page" : undefined}
                className={`flex min-h-14 w-full items-center gap-2 rounded-xl px-3 py-2 ${
                  selected ? PRESS_SELECTED_CLASS : PRESS_CLASS
                }`}
              >
                <Icon
                  className={`size-6 shrink-0 ${selected ? "" : "text-primary-accent"}`}
                  aria-hidden
                />
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-bold leading-snug">
                    <Phrased text={label} />
                  </span>
                  <span className="text-sm">{`${count}件`}</span>
                </span>
              </Link>
            </div>
          );
        })}
      </div>
    </nav>
  );
}

function FacilityRows({
  facilities,
  Heading,
}: {
  facilities: readonly Row[];
  Heading: "h3" | "h4";
}) {
  return (
    // <li> だと、ふりがなが中身を書き換えて Link が効かなくなる
    <div role="list" className="flex flex-col gap-2">
      {facilities.map((facility) => (
        <div role="listitem" key={facility.name}>
          <FacilityLink facility={facility} Heading={Heading} />
        </div>
      ))}
    </div>
  );
}

/** 「使い始める日から」は、次の相手が決まっている（もう続いている）施設には付けない */
const termText = (term: Term, { isNext = false, hasNext = false } = {}) => {
  const until = `${formatDateJa(term.until)}まで`;
  if (term.from === null) return hasNext ? until : `使い始める日から${until}`;
  return isNext ? `${formatDateJa(term.from)}から${until}` : until;
};

/** 押すと、いちばん新しい議案へ行く */
function FacilityLink({
  facility: { name, now, next, nextUnknown },
  Heading,
}: {
  facility: Row;
  Heading: "h3" | "h4";
}) {
  const latest = next ?? now;
  if (!latest) return null;
  const same = now !== null && next !== null && now.manager === next.manager;
  return (
    <Link
      href={routes.billDetail(latest.billId)}
      className={`flex break-inside-avoid items-center gap-3 rounded-xl px-3 py-3 ${PRESS_CLASS}`}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <Heading className="font-bold leading-snug">
          <Phrased text={shortFacilityName(name)} />
        </Heading>
        {now && (
          <TermLine
            // 同じ相手が続くときは、続けた終わりの日だけを見せる
            label={next && !same ? "いま" : null}
            manager={now.manager}
            term={termText(same && next ? { ...now, until: next.until } : now, {
              hasNext: next !== null,
            })}
          />
        )}
        {nextUnknown && (
          <span className="text-sm">
            <Phrased text="そのあとの相手は、まだこの一覧にありません" />
          </span>
        )}
        {next && !same && (
          <>
            {now && (
              <ArrowDown className="size-4 text-primary-accent" aria-hidden />
            )}
            <TermLine
              label="次"
              manager={next.manager}
              term={termText(next, { isNext: true })}
            />
          </>
        )}
      </span>
      <ArrowRight className="size-5 shrink-0 text-primary-accent" aria-hidden />
    </Link>
  );
}

function TermLine({
  label,
  manager,
  term,
}: {
  label: string | null;
  manager: string;
  term: string;
}) {
  return (
    <span className="flex flex-col text-sm">
      <span>
        <Phrased text={label ? `${label}：${manager}` : manager} />
      </span>
      <span>
        <Phrased text={term} />
      </span>
    </span>
  );
}
