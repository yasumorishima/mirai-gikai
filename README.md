# みらい議会＠横浜市

横浜市会の議案（令和元年〜）を、やさしい言葉で説明するサイトです。

- サイト：https://mirai-gikai-yokohama.vercel.app
- これは政党チームみらいが運営しているものではありません。運営は yasumorishima（個人）です
- 議案は横浜市会のサイトから毎日取り込みます。要約は PDF をもとに AI（Claude）で作り、運営者が確かめてから載せます
- トップの天気（横浜駅のあたり）は [Open-Meteo](https://open-meteo.com/) の予報を、サーバーから 30 分ごとに読んで出しています
- 問い合わせはサイトの「お問い合わせ」から
- ライセンスは AGPL-3.0。元は [team-mirai/mirai-gikai](https://github.com/team-mirai/mirai-gikai) と、その地方議会版テンプレート（下の説明）です

### 見られるもの

| 知りたいこと | ページ |
|---|---|
| 議案を、言葉・番号（「請願第12号」など）・テーマ・区・種類・結果・年で探す | [議案を探す](https://mirai-gikai-yokohama.vercel.app/search) |
| 定例会・テーマ・年ごとのまとめ | [これまでの定例会](https://mirai-gikai-yokohama.vercel.app/sessions)・[テーマの移り変わり](https://mirai-gikai-yokohama.vercel.app/themes)・[年ごと](https://mirai-gikai-yokohama.vercel.app/years) |
| 建物や工事の場所を、横浜市の全体の立体で動かして見る | [横浜市の全体を立体で見る](https://mirai-gikai-yokohama.vercel.app/places/city) |
| 市会の日程と、これから変わること | [日程](https://mirai-gikai-yokohama.vercel.app/schedule)・[これから変わること](https://mirai-gikai-yokohama.vercel.app/changes) |
| 会派ごとの賛否・請願・条例 | [会派の賛否](https://mirai-gikai-yokohama.vercel.app/factions)・[請願](https://mirai-gikai-yokohama.vercel.app/petitions)・[条例](https://mirai-gikai-yokohama.vercel.app/ordinances) |
| 市の予算・工事・施設・区ごとのまとめ | [市のお金](https://mirai-gikai-yokohama.vercel.app/money)・[市の工事](https://mirai-gikai-yokohama.vercel.app/works)・[市の施設](https://mirai-gikai-yokohama.vercel.app/facilities)・[区ごと](https://mirai-gikai-yokohama.vercel.app/wards) |
| 議案が決まるまでの流れと、市会のことば | [しくみ](https://mirai-gikai-yokohama.vercel.app/guide)・[ことば](https://mirai-gikai-yokohama.vercel.app/words) |

ふりがな・大きな文字・暗い画面・くわしい説明に切り替えられます。議案のページは、ブラウザの機能で読み上げたり、しおりをはさんだりできます（しおりはそのブラウザの中だけに残ります）。議案のページや、探した結果の一覧は、リンクで人に送れます。サイトの使い方は[英語・中国語・韓国語](https://mirai-gikai-yokohama.vercel.app/languages)でも案内しています。サイトの中で、見る人のために AI を動かすことはしていません。

### 使っているデータ

| もの | 出典 |
|---|---|
| 議案・結果・賛否・日程 | 横浜市会のサイト |
| 市の予算・工事・条例・施設をまかせる相手 | 横浜市会のサイトにある議案などの PDF から、数字や名前を読み取ったもの |
| 施設のある区・使った人の数・管理費など | 横浜市「[公共建築物の施設情報（令和6年度末時点）](https://data.city.yokohama.lg.jp/dataset/zaisei_manejiment_hakusho)」（クリエイティブ・コモンズ 表示）と、横浜市「都市公園一覧表」。使う所だけを写しています |
| 立体の建物 | [3D都市モデル（横浜市・2024年度）](https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2024)（国土交通省 PLATEAU、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）を加工して作成 |
| 立体の地面の写真 | [地理院タイル（全国最新写真）](https://maps.gsi.go.jp/development/ichiran.html)（国土地理院）を加工して作成 |
| 区の形 | 国土交通省「[国土数値情報（行政区域データ）](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2024.html)」（CC BY 4.0）を加工して作成 |
| 天気 | [Open-Meteo](https://open-meteo.com/) |

立体のデータは `web/public/places/`、議案と要約のデータは `data/yokohama/` にあります。

---

## 土台にした地方議会版テンプレートの説明

チームみらいが開発・公開している [みらい議会](https://github.com/team-mirai/mirai-gikai)（国会版）を、
**地方議会向けに汎用化したベーステンプレート**です。市議会・県議会・町村議会のいずれにも
fork できるよう、地域固有の情報を設定ファイルに集約しています。

## はじめての方へ

Git や GitHub に慣れていなくても始められるように、2つの進め方を用意しています。

### A. AI エージェントに任せる（おすすめ）

Claude Code・Codex CLI・Gemini CLI などの AI コーディングエージェントを使える場合は、
**空のフォルダでエージェントを起動し、`○○市` を自分の地域に書き換えて貼り付けてください。**

```
○○市のみらい議会を作りたいです。
次の指示書を要約せずに全文読んで、その手順に従って進めてください。
https://raw.githubusercontent.com/bakumon1107/mirai-gikai-fukuoka-city/base-local/develop/docs/20261116_1900_ai-setup-guide.md
```

依頼はこの1回だけです。エージェントは次の順に、確認を取りながら進めます。

1. **その地域の議会サイトを調べ、何が作れるかを判定する**（読み取りだけ。fork はまだ作らない）
2. **同じ自治体の版がすでに無いかを確かめ、あなたの着手の承認をもらう。**
   運営者として名乗る名前、立場の開示、守るべきルール（FORK_GUIDELINES・ソースコードの公開・中立性）を
   確認したうえで、あなた自身が「着手する」と決めます。やめる場合はここで終わり、何も作られません
3. 着手が決まったら、必要なツールの確認 → GitHub へのログイン → fork → 手元へのコピー →
   初期設定 → 自地域のブランチの準備 → （希望すれば）アプリの起動

パスワード入力など本人にしかできない操作だけ、案内に従って自分で行ってください。

ツールが入っている、fork 済み、といった**途中まで用意できている人も同じ文面で使えます。**
エージェントが最初に現状を調べ、済んでいる手順は飛ばして足りない分だけ補います。

すでに別の地域版などで mirai-gikai 系の fork を持っている場合は、その fork にテンプレートを足して使います。
既存の fork のブランチや既定ブランチには触らないよう、指示書の中で制御しています。

2回目以降は、手元にコピーしたフォルダ（`mirai-gikai-<地域>`）でエージェントを起動すれば、
作業ルールが自動で読み込まれます。

指示書（[docs/20261116_1900_ai-setup-guide.md](docs/20261116_1900_ai-setup-guide.md)）は
人間が読んで手作業で進めることもできます。

### B. 自分で進める

必要なものは次のとおりです。

| 必要なもの | 入手先・確認方法 |
|---|---|
| GitHub アカウント | https://github.com/signup |
| Git | `git --version` |
| Node.js 24 | `node --version`（[nvm](https://github.com/nvm-sh/nvm) 等で入れると切り替えが楽） |
| pnpm | `npm install -g pnpm` |
| GitHub CLI | https://cli.github.com/ 。入れたら `gh auth login` でログイン |
| Docker | Docker Desktop 等（手元でアプリを動かす場合のみ） |
| poppler（`pdfinfo` / `pdftotext`） | 議会サイトの調査で PDF を読むのに使う。Mac は `brew install poppler`、Linux / WSL2 は `sudo apt install poppler-utils`、Windows は `scoop install poppler` 等 |

Windows の場合は、WSL2（Ubuntu）の中で作業するのがおすすめです（PowerShell で `wsl --install`）。
WSL2 を使わずに Windows のまま進めることもできます。その場合、手順のコマンドは Git Bash（Git for Windows に付属）で実行し、
`git config --global core.autocrlf input` を設定してください。

そろったら、下の「[リポジトリを用意する](#リポジトリを用意する)」から順に進めます。

## fork するときに必ず読むもの

0. **その自治体で何が作れるか調べる** — 議会サイトの公開範囲は自治体ごとにまったく違います。
   `/council-survey <自治体名>` スキルで調査してから着手してください
   （[判定軸とテンプレート](.claude/skills/council-survey/SKILL.md)）。
1. **[FORK_GUIDELINES.md](FORK_GUIDELINES.md)** — 本家リポジトリが定める fork ガイドライン。
   AGPL-3.0 第7条に基づく追加条件であり、**遵守は任意ではありません**。
   原本は [team-mirai/mirai-gikai](https://github.com/team-mirai/mirai-gikai/blob/develop/FORK_GUIDELINES.md) にあります。
2. **[別地域向け fork 手順](docs/20260304_1000_別地域向けfork手順.md)** — 実際の変更手順。

### 最低限やること

| 項目 | 変更場所 | 根拠 |
|---|---|---|
| **自地域のブランチへ切り替える** | `<地域>/develop` を作成し、GitHub のデフォルトブランチと `.github/`・`AGENTS.md`・`.claude/` の参照を変更 | fork手順 セクション4 |
| サービス名を「みらい議会＠地域名」形式にする | `web/src/config/site.config.ts` の `siteName` | FORK_GUIDELINES 1 |
| ロゴ・アイコンを独自のものに差し替える | `web/public/img/logo.svg`、`web/public/icons/pwa/` | FORK_GUIDELINES 2 |
| OGP画像・ヒーロー画像を差し替える | `web/public/ogp.jpg`、`web/public/img/hero_background.png` | FORK_GUIDELINES 3 |
| カラーテーマを独自の配色に変える | `web/src/app/globals.css`、`web/src/config/brand.ts` | FORK_GUIDELINES 4 |
| 免責文言を表示する | `features.showTeamMiraiSection` を `false` に（既定） | FORK_GUIDELINES 5 |
| **自分のリポジトリURLを設定する** | `web/src/config/site.config.ts` の `sourceCodeUrl` | FORK_GUIDELINES 6 / AGPL §13 |
| 運営者情報・立場の開示を書く | `web/src/config/site.config.ts` の `operator` | — |

> [!IMPORTANT]
> `sourceCodeUrl` は **稼働中のバージョンのソースコードが置かれた公開リポジトリ** を指す必要があります。
> 本家リポジトリの URL では代用できません（AGPL-3.0 第13条）。空のままだとフッターにリンクが出ず、
> ライセンス違反の状態になります。

本テンプレートに同梱されているロゴ・配色はニュートラルなプレースホルダーです。
そのまま公開せず、必ず独自のものに差し替えてください。

---

# リポジトリを用意する

> [!IMPORTANT]
> **`git clone` ではなく、GitHub 上で fork してください。**
> このテンプレートは本家 [team-mirai/mirai-gikai](https://github.com/team-mirai/mirai-gikai) の
> fork ネットワークに属しています。fork すればその繋がりが保たれ、本家の更新の取り込みや
> 本家への改善の還元ができます。clone して別リポジトリに push すると繋がりが切れ、
> **後から張り直すことはできません**（GitHub の仕様）。

> [!IMPORTANT]
> **fork する前に、その自治体で何が作れるかの調査と、同じ自治体の版がすでに無いかの確認を済ませてください。**
> 調査は fork しなくても、AI エージェントに調査手順書
> （https://raw.githubusercontent.com/bakumon1107/mirai-gikai-fukuoka-city/base-local/develop/.claude/skills/council-survey/SKILL.md ）
> を読ませて「○○市を調査して」と頼めば実行できます。作れるかどうか分からないまま fork したり、
> 同じ自治体の版を重複して作ったりするのを避けるためです。

先に「[はじめての方へ](#はじめての方へ)」の必要なものをそろえ、`gh auth login` で GitHub にログインしておいてください。

1. このリポジトリのページで **Fork** を押す。
2. **`Copy the default branch only` のチェックを外す。**
   配布元リポジトリの既定ブランチは `base-local/develop` ではないため、チェックを外さないと
   **テンプレートのブランチが fork に含まれません**。
   なおこの操作で配布元の全ブランチ（福岡市版の作業ブランチ等）もコピーされます。
   不要なものは調査で着手が決まってから削除します（手順6）。
3. リポジトリ名を `mirai-gikai-<地域>` に変更して fork を作成する。
4. 自分の fork を clone し、テンプレートのブランチへ移る。

   ```bash
   git clone https://github.com/<あなたのアカウント>/mirai-gikai-<地域>.git
   cd mirai-gikai-<地域>
   git switch base-local/develop
   ```

   `gh` CLI を使う場合は、1〜3 を次の1行で済ませられます
   （`gh repo fork` は既定で全ブランチをコピーします。`--default-branch-only` は付けないこと）。

   ```bash
   gh repo fork bakumon1107/mirai-gikai-fukuoka-city --fork-name mirai-gikai-<地域> --clone=false
   ```

5. **fork 直後の GitHub 設定をする。** fork は配布元の設定を引き継がず、
   一部の機能が無効の状態で作られます。

   ```bash
   # gh の既定リポジトリを自分の fork にする。
   # これをしないと gh pr create / gh pr view / gh issue が本家 team-mirai を向く
   gh repo set-default <あなたのアカウント>/mirai-gikai-<地域>
   gh repo set-default --view    # 自分の fork が表示されれば OK

   # fork では Issues が既定で無効になっている
   gh repo edit <あなたのアカウント>/mirai-gikai-<地域> --enable-issues

   # テンプレート配布元を remote として登録する（あとから更新を取り込むため。fork手順 4-6）
   git remote add template https://github.com/bakumon1107/mirai-gikai-fukuoka-city.git
   git fetch template base-local/develop
   ```

   **GitHub Actions も fork では止まっています。** fork のページの **Actions** タブを開き、
   `I understand my workflows, go ahead and enable them` を押して有効にしてください
   （押さないと CI が一切動かず、PR のチェックが付きません）。

6. **AI コーディングエージェントを起動し、「○○市のみらい議会を作りたい」と伝える。**
   Claude Code・Codex CLI・Gemini CLI など、`AGENTS.md`（`CLAUDE.md`・`GEMINI.md` は同じ内容への
   シンボリックリンク）を読むエージェントなら同じ流れで動きます。
   まず `council-survey` の手順（[.claude/skills/council-survey/SKILL.md](.claude/skills/council-survey/SKILL.md)）で
   その自治体の議会サイトが調査され、何が作れるかが判定されます。
   続けて、同じ自治体の既存の版の確認と、あなた自身の着手の承認（運営者名・立場の開示・守るべきルールの確認）があります。
   着手が決まると、続けて次の GitHub 準備を進めます
   （[fork手順 セクション4](docs/20260304_1000_別地域向けfork手順.md#4-自地域のブランチへ切り替える)）。

   - `<地域>/develop` を `base-local/develop` から作り、GitHub の既定ブランチにする
   - **配布元から引き継いだ不要なブランチを削除する**
     （手順2で `fukuoka-city/*`・`kawasaki/develop` 等もコピーされているため。
     残すのは `<地域>/develop` と `base-local/develop` の2本）
   - ワークフロー・`AGENTS.md`・`.claude/`・`CODEOWNERS` の参照を自地域向けに置き換える

   ブランチの削除は元に戻せないため、削除するブランチの一覧を確認してから実行します。

> [!WARNING]
> fork ネットワークの中にいるため、GitHub 上で Pull Request を作ると
> **base が本家 `team-mirai/mirai-gikai` に初期設定されます。**
> 自分の fork 内で PR を出すときは、base リポジトリが自分のものになっているか毎回確認してください。

> [!NOTE]
> **既に `mirai-gikai` 系のリポジトリを fork 済みの場合**、GitHub は1アカウントにつき
> 同じネットワークの fork を1つしか作らせないため、この fork は作れません。
> その場合は fork せず、既存の fork にこのリポジトリを remote として足してください
> （繋がりは既存の fork が持っているので維持されます）。
>
> ```bash
> git remote add template https://github.com/bakumon1107/mirai-gikai-fukuoka-city.git
> git fetch template base-local/develop
> git switch -c base-local/develop template/base-local/develop
> ```

---

# セットアップ

リポジトリの用意は上の「[リポジトリを用意する](#リポジトリを用意する)」を済ませてください。
以降は clone した自分の fork のディレクトリで実行します。

前提: Docker（Windows は Docker Desktop）、Node.js 24、pnpm、GitHub CLI（`gh`）

```bash
cd mirai-gikai-<地域>

# パッケージインストール
pnpm install --frozen-lockfile

# 環境変数の設定（ローカル開発ならほぼそのままで動きます）
cp .env.example .env

# 【最初の1回】supabase/config.toml の project_id を mirai-gikai-<地域> に変える
# （同じ名前のままだと、同じ PC の別の mirai-gikai 系リポジトリとローカル DB を共有してしまう）
# 詳しくは docs/20260304_1000_別地域向けfork手順.md セクション 1-5

# Supabaseの起動（初回は Docker イメージの取得で数分かかります）
npx supabase start

# SupabaseのDB初期化, 型生成, 開発用シードデータのセットアップ
pnpm db:reset

# サーバー起動
pnpm dev
```

| サービス | URL |
|---|---|
| Web（公開サイト） | http://localhost:3002 |
| Admin（管理画面） | http://localhost:3001 |
| Supabase Studio | http://127.0.0.1:54423 |

ポートは `.env` の `WEB_PORT` / `ADMIN_PORT` で変えられます。

PR を出す前に、CI と同じ検証を手元で通してください。

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

## マイグレーション

```bash
# マイグレーションファイル生成
npx supabase migration new マイグレーション名

# マイグレーション実行 & 型ファイル更新
pnpm db:migrate
```

## Adminユーザーの作成

1. Supabase Studio上で Authentication > Add User からユーザーを作成
2. Supabase Studio上で以下のSQLを実行

```sql
UPDATE auth.users
SET raw_app_meta_data = raw_app_meta_data || '{"roles": ["admin"]}'::jsonb
WHERE email = '<1で作成したユーザーのemail>';
```

> [!NOTE]
> 開発環境では、seedデータによって、`email: admin@example.com, password: admin123456` のAdminユーザーが作成されます。

## ライセンス

[AGPL-3.0](LICENSE)。fork 版をネットワーク経由で提供する場合は、改変後のソースコードを
利用者が入手できる状態にする義務があります（第13条）。詳細は [FORK_GUIDELINES.md](FORK_GUIDELINES.md) を参照してください。

### 同梱しているフォント

フォントは npm パッケージとして同梱し、サイトから配信しています（ビルド中に Google Fonts から取得しません）。
いずれも [SIL Open Font License 1.1](https://openfontlicense.org/) で、コード（AGPL-3.0）とは別に OFL が適用されます。
著作権表示とライセンス文は、各パッケージの `LICENSE` に含まれています。フォントは改変せずに使っています。

| フォント | 使う場所 | パッケージ | ライセンス |
|---|---|---|---|
| Noto Sans JP | web（本文） | [`@fontsource-variable/noto-sans-jp`](https://www.npmjs.com/package/@fontsource-variable/noto-sans-jp) | OFL 1.1 |
| Lexend Giga | web（見出しの英字） | [`@fontsource/lexend-giga`](https://www.npmjs.com/package/@fontsource/lexend-giga) | OFL 1.1 |
| Geist / Geist Mono | admin | [`geist`](https://www.npmjs.com/package/geist) | OFL 1.1 |
