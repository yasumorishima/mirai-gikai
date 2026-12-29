/** 議案の種別（決め方は features/bills/shared/utils/bill-kind.ts の getBillKind） */
export type BillKind =
  | "settlement"
  | "petition"
  | "opinion"
  | "budget"
  | "contract"
  | "manager"
  | "dispute"
  | "personnel"
  | "road"
  | "property";

/**
 * 議案の種別の絵（議案に写真が無いとき、テーマの絵より先に出す）。
 * どれもこのサイトで描いた線画で、議案が何をするものか（お金の計画・工事の契約など）が
 * 一目で分かるようにしている。label はカードの隅と議案ページの説明に出す短い名前。
 */
export type BillKindImage = {
  kind: BillKind;
  label: string;
  src: string;
  /** 描いたもの（出典のページに書く） */
  description: string;
};

export const BILL_KIND_IMAGES: Record<BillKind, BillKindImage> = {
  budget: {
    kind: "budget",
    label: "予算",
    src: "/images/themes/budget-2.webp",
    description: "お金と電卓の絵",
  },
  settlement: {
    kind: "settlement",
    label: "決算",
    src: "/images/kinds/settlement-2.webp",
    description: "開いた帳面と棒グラフと確かめた印の絵",
  },
  contract: {
    kind: "contract",
    label: "契約",
    src: "/images/kinds/contract-2.webp",
    description: "契約書とペンと印鑑の絵",
  },
  manager: {
    kind: "manager",
    label: "指定管理者",
    src: "/images/kinds/manager-2.webp",
    description: "施設の建物と鍵の絵",
  },
  property: {
    kind: "property",
    label: "財産",
    src: "/images/kinds/property-2.webp",
    description: "土地と建物と値札の絵",
  },
  dispute: {
    kind: "dispute",
    label: "訴え・和解・賠償",
    src: "/images/kinds/dispute-2.webp",
    description: "天秤の絵",
  },
  personnel: {
    kind: "personnel",
    label: "人事",
    src: "/images/kinds/personnel-2.webp",
    description: "並んだ人と名札の絵",
  },
  opinion: {
    kind: "opinion",
    label: "意見書",
    src: "/images/kinds/opinion-2.webp",
    description: "封筒から出した手紙と、送る向きの矢印の絵",
  },
  petition: {
    kind: "petition",
    label: "請願",
    src: "/images/kinds/petition-2.webp",
    description: "人と、受け付けの箱に入れる手紙の絵",
  },
  road: {
    kind: "road",
    label: "道路の認定",
    src: "/images/kinds/road-2.webp",
    description: "道と標識と街灯の絵",
  },
};
