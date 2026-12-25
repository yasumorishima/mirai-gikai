/** 指定管理者を決めた議案（data/yokohama/managers.json の 1 件。古い順に並ぶ） */
export type ManagerBill = {
  billId: string;
  rows: readonly {
    facility: string;
    /** まかせる団体 */
    manager: string;
    /** 始まる日。「施設を使い始める日」で、日付が無ければ null */
    from: string | null;
    until: string;
  }[];
};

export type Term = {
  billId: string;
  manager: string;
  from: string | null;
  until: string;
};

export type Facility = {
  name: string;
  kind: FacilityKind;
  /** いまの相手 */
  now: Term | null;
  /** 決まっている、次の相手 */
  next: Term | null;
};

/** 施設の区と数字（data/yokohama/facility-places.json の 1 件） */
export type FacilityPlace = {
  /** 市の外にあるものは「市外」。散らばっていて決められないものは空 */
  wards: readonly string[];
  /** 1 年の利用者数 */
  users: number | null;
  /** 市が払った管理費など（千円） */
  costK: number | null;
};

export type PlacedFacility = Facility & FacilityPlace;

export type FacilityKind =
  | "care"
  | "community"
  | "senior"
  | "sports"
  | "culture"
  | "park"
  | "welfare"
  | "youth"
  | "housing"
  | "parking"
  | "port"
  | "rest";

/** 種類の名前と、施設の名前のどの言葉で見分けるか（上から順に見る） */
export const FACILITY_KINDS: readonly {
  kind: FacilityKind;
  label: string;
  test: RegExp;
}[] = [
  { kind: "care", label: "地域ケアプラザ", test: /地域ケアプラザ/ },
  {
    kind: "community",
    label: "地区センター・会館",
    test: /地区センター|コミュニティハウス|スポーツ会館|集会所|たきがしら会館/,
  },
  { kind: "housing", label: "市営住宅", test: /市営住宅/ },
  { kind: "parking", label: "駐車場", test: /駐車場/ },
  {
    kind: "youth",
    label: "青少年の施設",
    test: /青少年|少年自然の家|こども科学館/,
  },
  {
    kind: "sports",
    label: "スポーツ施設",
    test: /スポーツ|武道館|文化体育館|BUNTAI|^横浜(?:市.*|国際)プール/,
  },
  {
    kind: "culture",
    label: "文化施設・公会堂",
    test: /公会堂|文化センター|文化会館|市民プラザ|ギャラリーあざみ野|市民ギャラリー$|ホール$|美術館|能楽堂|能舞台|考古館|人形の家|にぎわい座|図書館|開港記念会館|社会教育コーナー/,
  },
  {
    kind: "park",
    label: "公園・動物園",
    test: /公園|庭園|花木園|植物園|動物園|自然観察の森/,
  },
  {
    kind: "port",
    label: "港の施設",
    test: /大さん橋|シンボルタワー|日本丸|八景島|海づり|関連施設/,
  },
  {
    kind: "senior",
    label: "高齢者の施設",
    test: /^(?!障害者).*荘$|(?:新橋|天神|浦舟)ホーム|ふれーゆ|晴嵐かなざわ|ユートピア青葉/,
  },
  {
    kind: "welfare",
    label: "福祉・医療の施設",
    test: /福祉|介護|障害|療育|リハビリ|ラポール|医療|みどり園|浦舟園|浩生館|寿生活館|自立支援/,
  },
  { kind: "rest", label: "そのほかの施設", test: /(?:)/ },
];

export const facilityKindOf = (name: string): FacilityKind =>
  FACILITY_KINDS.find((k) => k.test.test(name))?.kind ?? "rest";

export const facilityKindLabel = (kind: FacilityKind): string =>
  FACILITY_KINDS.find((k) => k.kind === kind)?.label ?? "";

/** 住所の ?kind= を、知っている種類だけ受け付ける */
export const pickFacilityKind = (value?: string): FacilityKind | undefined =>
  FACILITY_KINDS.find((k) => k.kind === value)?.kind;

/** 施設ごとに、その日の相手と、次に決まっている相手を出す（どちらも無い施設は出さない） */
export function facilitiesOn(
  bills: readonly ManagerBill[],
  today: string
): Facility[] {
  const found = new Map<string, Facility>();
  for (const { billId, rows } of bills) {
    for (const { facility: name, manager, from, until } of rows) {
      if (until < today) continue;
      const facility = found.get(name) ?? {
        name,
        kind: facilityKindOf(name),
        now: null,
        next: null,
      };
      const term = { billId, manager, from, until };
      // 期間の途中で決め直したときは、あとの議案のものにする
      if (from === null || from <= today) facility.now = term;
      else facility.next = term;
      found.set(name, facility);
    }
  }
  return linkRegrouped([...found.values()]);
}

/** 「甲、乙（丙及び丁に限る。）及び戊」を、1 つずつの施設に分ける（かっこの中では分けない） */
export const facilityParts = (name: string): string[] =>
  name.split(/(?:、|及び)(?![^（]*）)/);

/**
 * まとめ方が変わる施設（別々だったものを、次から 1 つにまとめる等）は、名前では
 * つながらない。同じ施設が入っている次の決定を、いまの行の「次」にする
 */
function linkRegrouped(facilities: Facility[]): Facility[] {
  // 市営住宅は「○区内に存する市営住宅及び共同施設」で、分けると別の区とつながる
  const parts = (f: Facility) =>
    f.kind === "housing" ? [f.name] : facilityParts(f.name);
  const upcoming = facilities.filter((f) => !f.now);
  const linked = facilities.map((f): Facility => {
    if (f.next) return f;
    const own = parts(f);
    const nexts = upcoming
      .filter((u) => parts(u).some((part) => own.includes(part)))
      .flatMap((u) => u.next ?? []);
    const one = new Set(nexts.map((n) => n.manager)).size === 1;
    return one ? { ...f, next: nexts[0] } : f;
  });
  // どの施設も、いまの行の「次」に出したものは、別の行にしない
  const shown = new Set(
    linked.filter((f) => f.now && f.next).flatMap((f) => parts(f))
  );
  return linked.filter((f) => f.now || !parts(f).every((p) => shown.has(p)));
}

/** 期間がもうすぐ（120 日以内に）終わるのに、次の相手がまだ無いか */
export function isNextUnknown({ now, next }: Facility, today: string): boolean {
  if (!now || next) return false;
  return Date.parse(now.until) - Date.parse(today) <= 120 * 24 * 60 * 60 * 1000;
}

/** いちばん多い種類（1 つの議案で、いくつもの種類の施設を決めることがある） */
export function mainKindOf(names: readonly string[]): FacilityKind | null {
  const kinds = names.map(facilityKindOf);
  const count = (kind: FacilityKind) => kinds.filter((k) => k === kind).length;
  return kinds.reduce<FacilityKind | null>(
    (best, kind) => (best && count(best) >= count(kind) ? best : kind),
    null
  );
}

/** 次の相手が、いまと違う施設。始まる日の早い順 */
export const changingFacilities = <T extends Facility>(
  facilities: readonly T[]
): (T & { now: Term; next: Term })[] =>
  facilities
    .filter(
      (f): f is T & { now: Term; next: Term } =>
        f.now !== null && f.next !== null && f.now.manager !== f.next.manager
    )
    .sort((a, b) => (a.next.from ?? "").localeCompare(b.next.from ?? ""));

export function countByKind(
  facilities: readonly Facility[]
): { kind: FacilityKind; label: string; count: number }[] {
  return FACILITY_KINDS.map(({ kind, label }) => ({
    kind,
    label,
    count: facilities.filter((f) => f.kind === kind).length,
  })).filter((k) => k.count > 0);
}

export const facilitiesInWard = <T extends { wards: readonly string[] }>(
  facilities: readonly T[],
  ward: string
): T[] => facilities.filter((f) => f.wards.includes(ward));

/** 種類の並びの順に、施設を種類ごとにまとめる */
export const groupByKind = <T extends Facility>(
  facilities: readonly T[]
): { kind: FacilityKind; label: string; facilities: T[] }[] =>
  FACILITY_KINDS.map(({ kind, label }) => ({
    kind,
    label,
    facilities: facilities.filter((f) => f.kind === kind),
  })).filter((group) => group.facilities.length > 0);

/** 行に添える場所。名前に区が入っているか、見ている区だけなら出さず、多ければ数にする */
export function placeLabel(
  name: string,
  wards: readonly string[],
  /** いま見ている区 */
  current?: string
): string {
  if (wards.length === 1 && wards[0] === current) return "";
  const rest = wards.filter((ward) => !name.includes(ward));
  if (rest.length === 0) return "";
  return rest.length > 3 ? `${rest.length}つの区` : rest.join("・");
}

/** 1 年の利用者数と市が払った管理費。片方だけのこともある */
export function describeUse(
  { users, costK }: Pick<FacilityPlace, "users" | "costK">,
  formatYen: (yen: number) => string
): string[] {
  return [
    users !== null ? `使った人は年に${users.toLocaleString("ja-JP")}人` : "",
    costK !== null ? `市が払った管理費などは${formatYen(costK * 1000)}` : "",
  ].filter(Boolean);
}

const flat = (text: string): string =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s・･]/g, "")
    // 「保土ヶ谷」でも「保土ケ谷」が見つかるように
    .replaceAll("ヶ", "ケ");

/** 名前とちがう、よく使われる呼び名でも探せるようにする */
const searchName = (name: string): string =>
  name.includes("よこはま動物園") ? `${name}ズーラシア` : name;

/** 施設か団体か区の名前に、打った言葉が全部入っているもの */
export function searchFacilities<
  T extends Facility & { wards?: readonly string[] },
>(facilities: readonly T[], query: string): T[] {
  const words = query.normalize("NFKC").split(/\s+/).map(flat).filter(Boolean);
  if (words.length === 0) return [];
  const known = new Set(facilities.flatMap((f) => f.wards ?? []));
  return facilities.filter(({ name, now, next, wards = [] }) => {
    const text = [searchName(name), now?.manager, next?.manager].map((t) =>
      flat(t ?? "")
    );
    return words.every((word) =>
      // 「南区」で「港南区」の施設を出さないように、区は場所だけで見る
      known.has(word)
        ? wards.includes(word)
        : text.some((t) => t.includes(word))
    );
  });
}

/** 名前の先頭の「横浜市」を除く（どの施設も市のもので、並べると見分けにくい） */
export const shortFacilityName = (name: string): string =>
  name.replace(/横浜市(?!民|立(?!場)|会)(?=.)/g, "");
