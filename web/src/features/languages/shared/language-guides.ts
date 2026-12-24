import { siteConfig } from "@/config/site.config";

/**
 * 日本語が読みにくい人への案内。
 * やさしい日本語の文は、漢字を {漢字|よみ} と書く（parseReadings がふりがなにする）。
 */
export interface LanguageGuide {
  /** 欄の id（ページの中のリンクで使う） */
  id: string;
  /** html の lang */
  lang: string;
  /** その言葉での、言葉の名前 */
  name: string;
  lead: string;
  about: string[];
  howToTitle: string;
  howToLead: string;
  steps: string[];
  cautionTitle: string;
  cautions: string[];
  topLabel: string;
  contactLabel: string;
  cityLabel: string;
  /** 新しいタブで開くことを、読み上げで伝える文 */
  newTabNote: string;
  /** 折りたたみの「開く」「閉じる」 */
  openLabel: string;
  closeLabel: string;
}

/** 市の、横浜に住む人のための外国語のページ */
export const CITY_LANGUAGE_PAGE_URL =
  "https://www.city.yokohama.lg.jp/lang/residents/";

const { siteName } = siteConfig;

export const LANGUAGE_GUIDES: readonly LanguageGuide[] = [
  {
    id: "english",
    lang: "en",
    name: "English",
    lead: "This site explains the bills of the Yokohama City Council in plain Japanese.",
    about: [
      "You can see what each bill is about and whether it passed. For bills with a voting record, you can also see how the groups in the council voted.",
      "This is not an official site. It is run by an individual, not by the City of Yokohama, the City Council, or the political party Team Mirai. The operator is a supporter of Team Mirai.",
      "The summaries are made with AI from the bill documents. They are written only in Japanese.",
    ],
    howToTitle: "How to read this site in English",
    howToLead:
      "Open the top page, then use the translation function of your browser.",
    steps: [
      "Chrome on a phone: tap the More button (three dots), then “Translate”.",
      "Chrome on a computer: right-click the page, then choose “Translate to English”.",
      "Safari on iPhone: tap the button beside the address, then choose “Translate”. It may not appear for some languages.",
    ],
    cautionTitle: "Please note",
    cautions: [
      "The AI summaries and machine translation can be wrong. Before you make an important decision, please check with the city.",
      "Browsers can translate into many other languages too.",
    ],
    topLabel: "Open the top page",
    contactLabel: "Contact form (in Japanese)",
    cityLabel: "City of Yokohama: information for residents in other languages",
    newTabNote: "(opens in a new tab)",
    openLabel: "Open",
    closeLabel: "Close",
  },
  {
    id: "chinese",
    lang: "zh-Hans",
    name: "简体中文",
    lead: "本网站用通俗易懂的日语介绍横滨市议会（横浜市会）的议案。",
    about: [
      "您可以了解每项议案的内容以及是否获得通过。对于有表决记录的议案，还可以查看议会中各会派（议员团体）的表决情况。",
      "本网站不是官方网站，由个人运营，并非由横滨市政府、横滨市议会或政党“Team Mirai”（チームみらい）运营。运营者是 Team Mirai 的支持者。",
      "议案摘要是根据议案文件用 AI 制作的，只有日语版。",
    ],
    howToTitle: "如何用中文阅读本网站",
    howToLead: "请先打开首页，再使用浏览器的翻译功能。",
    steps: [
      "手机版 Chrome：点按“更多”图标（三个点），再点按“翻译”。",
      "电脑版 Chrome：右键点击网页，再选择“翻译成中文（简体）”。",
      "iPhone 的 Safari：点按网址旁边的按钮，再选择“翻译”。部分语言可能不显示此选项。",
    ],
    cautionTitle: "请注意",
    cautions: [
      "AI 摘要和机器翻译都可能有误。在做重要决定之前，请向市政府确认。",
      "浏览器也可以翻译成其他多种语言。",
    ],
    topLabel: "打开首页",
    contactLabel: "联系表单（日语）",
    cityLabel: "横滨市政府：面向居民的多语言信息",
    newTabNote: "（在新标签页中打开）",
    openLabel: "打开",
    closeLabel: "收起",
  },
  {
    id: "korean",
    lang: "ko",
    name: "한국어",
    lead: "이 사이트는 요코하마시 의회(横浜市会)의 의안을 알기 쉬운 일본어로 설명합니다.",
    about: [
      "각 의안의 내용과 가결 여부를 확인할 수 있습니다. 표결 기록이 있는 의안은 의회 내 각 회파(의원 그룹)의 찬반도 확인할 수 있습니다.",
      "공식 사이트가 아닙니다. 개인이 운영하며, 요코하마시, 요코하마시 의회, 정당 ‘팀 미라이’(チームみらい)가 운영하는 사이트가 아닙니다. 운영자는 팀 미라이의 지지자입니다.",
      "요약은 의안 문서를 바탕으로 AI로 작성되었으며, 일본어로만 제공됩니다.",
    ],
    howToTitle: "이 사이트를 한국어로 읽는 방법",
    howToLead: "먼저 메인 페이지를 연 다음, 브라우저의 번역 기능을 사용하세요.",
    steps: [
      "휴대전화의 Chrome: 더보기(점 3개)를 탭한 다음 ‘번역’을 탭합니다.",
      "컴퓨터의 Chrome: 페이지를 마우스 오른쪽 버튼으로 클릭한 다음 ‘한국어로 번역’을 선택합니다.",
      "iPhone의 Safari: 주소 옆의 버튼을 탭한 다음 ‘번역’을 선택합니다. 일부 언어에서는 표시되지 않을 수 있습니다.",
    ],
    cautionTitle: "주의",
    cautions: [
      "AI 요약과 기계 번역에는 오류가 있을 수 있습니다. 중요한 결정을 하기 전에 시청에 확인하세요.",
      "브라우저는 다른 여러 언어로도 번역할 수 있습니다.",
    ],
    topLabel: "메인 페이지 열기",
    contactLabel: "문의 양식(일본어)",
    cityLabel: "요코하마시: 주민을 위한 다국어 정보",
    newTabNote: "(새 탭에서 열림)",
    openLabel: "열기",
    closeLabel: "닫기",
  },
  {
    id: "easy-japanese",
    lang: "ja",
    name: "やさしい{日本語|にほんご}",
    lead: "このサイトは、{横浜市会|よこはましかい}（{横浜市|よこはまし}の {議会|ぎかい}）で {話|はな}しあう ことを、わかりやすく {説明|せつめい}します。",
    about: [
      "{何|なに}を {決|き}めるのか、{決|き}まったかが わかります。{議員|ぎいん}の グループが {賛成|さんせい}か {反対|はんたい}かが わかる ものも あります。",
      "{市役所|しやくしょ}や {市会|しかい}、{政党|せいとう}「チームみらい」の サイトでは ありません。{個人|こじん}が つくっています。つくった {人|ひと}は、チームみらいを {応援|おうえん}しています。",
      "{説明|せつめい}の {文|ぶん}は、{市会|しかい}に {出|だ}された {書類|しょるい}から、AIで つくっています。{日本語|にほんご}だけです。",
    ],
    howToTitle: "{読|よ}みやすく する {方法|ほうほう}",
    howToLead: "{画面|がめん}の {上|うえ}の ボタンを つかってください。",
    steps: [
      "「ふりがな」を おすと、{漢字|かんじ}の {読|よ}みかたが {出|で}ます。",
      "「{大|おお}きく」を おすと、{字|じ}が {大|おお}きく なります。",
      "あなたの {国|くに}の ことばで {読|よ}みたい ときは、ブラウザの「{翻訳|ほんやく}」を つかってください。{翻訳|ほんやく}すると、ふりがなは {消|き}えます。",
    ],
    cautionTitle: "{気|き}をつけること",
    cautions: [
      "{説明|せつめい}や {翻訳|ほんやく}は、まちがって いることが あります。{大切|たいせつ}な ことは、{市役所|しやくしょ}に {聞|き}いてください。",
    ],
    topLabel: "トップページを {見|み}る",
    contactLabel: "このサイトを つくった {人|ひと}に {連絡|れんらく}する",
    cityLabel: "{横浜市|よこはまし}：{外国語|がいこくご}の {案内|あんない}",
    newTabNote: "（{新|あたら}しいタブで {開|ひら}きます）",
    openLabel: "{開|ひら}く",
    closeLabel: "{閉|と}じる",
  },
];

/** 検索の結果に出る説明 */
export const LANGUAGES_DESCRIPTION = `${siteName}: Yokohama City Council bills. How to read this site in your language. 如何用中文阅读本网站。이 사이트를 한국어로 읽는 방법.`;
