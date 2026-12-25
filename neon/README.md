# Neon（みらい議会＠横浜市のデータベース）

サイトは Supabase でなく Neon（無料プラン）から読みます。データの正はリポジトリの `data/yokohama/` で、
merge されると GitHub Actions（`sync_neon.yml`）が Neon に反映します。

| ファイル | 中身 |
|---|---|
| `schema.sql` | サイトが読む 10 表だけを元の Supabase の migration から取り出したもの。`anonymous` ロールは読むだけ |
| `migrations/0001_bill_number_per_session.sql` | 議案番号の一意を「会期の中で」に変える（横浜市会の番号は年度ごとに振り直すため） |
| `migrations/0002_sync_writer_grants.sql` | 同期専用ロール `sync_writer` を作り、会期と議案の表の読み書きだけを許す |
| `migrations/0003_sync_writer_bill_contents.sql` | `sync_writer` に要約の表（`bill_contents`）の読み書きを足す |
| `migrations/0004_sync_writer_tags.sql` | `sync_writer` にテーマの表（`tags`・`bills_tags`）の読み書きを足す。テーマを扱う `sync.sql` より先に流す |
| `migrations/0005_search_columns.sql` | 検索用に、議案名・要約の題・要約を NFKC でそろえた写しの列（`name_search`・`title_search`・`summary_search`・生成列）を足す。サイトの検索はこの列を見るので、検索のコードを出す前に流す |
| `sync.sql` | `build-sync` が作る payload を 1 つのトランザクションで反映する。payload に無い行は消す。公開状態もここで決める |
| `jwks.json` | Data API が読み出し用の鍵（JWT）を確かめる公開鍵。Neon の Settings → Postgres → Data API に `yokohama/develop` の raw URL を登録してある |

## 読み出し

Neon の Data API（PostgREST 互換）に、`role: anonymous` の JWT を付けて読みます。
テンプレートの supabase-js はそのまま使え、接続先を `https://<endpoint>.apirest.<region>.aws.neon.tech/neondb` にするだけです。
鍵が無いと 401、書き込みは 403 になることを確かめてあります。

## 書き込み（同期）

- ロール `sync_writer` は `0002` の SQL で作ります（画面で作ると neon_superuser に入り、外せません）。
- 接続文字列は Neon の Connect で Role=sync_writer を選び、「Copy snippet」の 1 行（`postgresql://sync_writer:…`）を GitHub の Secret `NEON_SYNC_DATABASE_URL` にだけ置きます。Roles の Reset password の画面はパスワードしか出さないので、そのままでは使えません。
- 手元で試すときは Neon に向けず、使い捨ての Postgres に `schema.sql` → `migrations/*` → `sync.sql` の順に流します。

## 公開について

- 要約が `normal`・`hard` の 2 つそろった議案は、同期のたびに `published` になります。それ以外の議案は `draft` のままでサイトに出ません。要約の PR を merge することが、その議案を公開する判断です。
- 公開中の議案の要約を消すと公開が外れるので、同期は止まります。意図どおりなら、Actions の Sync Neon を手で走らせて `allow_delete` を `1` にします。
- 画面などで手で付けた公開状態（`coming_soon` を含む）は、次の同期でリポジトリの状態に戻ります。
- 市のサイトの「内容」「要旨」の文は横浜市の著作物なので、ここには入れません。

## 要約（bill_contents）

- 置き場所は `data/yokohama/contents/<会期>/<議案番号>.normal.md` と `.hard.md`。先頭は `---`・`title: …`・`summary: …`・`---` の 4 行（normal だけ、`summary:` の次に `tags: …` の行を足せる。下の「テーマ」）。サイトは選んだ難易度の要約がある議案だけを出すので、2 つは必ずそろえる（片方だけなら同期が止まる）。
- 議案 PDF を読み、自分の言葉で書く。市の議案一覧の文や PDF の文を写さない（横浜市サイトポリシー）。資料に無いこと・評価（賛否・メリット・懸念）は書かない。

## テーマ（tags・bills_tags）

- テーマの一覧は `data/yokohama/tags.json`（`name`・`emoji`・`description`・`featuredPriority`）。`featuredPriority` はテーマのボタンを並べる順で、1 から順に付けます（無いテーマはトップのボタンに出ません）。サイトには `name` のうしろに `emoji` を付けた名前が出ます。id は名前から決まるので、名前を変えると付けたテーマが外れます（変えるときは要約の `tags:` もそろえる）。
- 議案のテーマは、normal の要約の先頭に `tags: 子育て・教育, 福祉・医療` のように一覧の名前で書きます（「,」か「、」で区切る・2 つまで・hard には書かない）。一覧に無い名前は同期が止まります。
- 同期は一覧と要約に合わせてテーマとつながりを入れ替えます（一覧から消したテーマは Neon からも消えます）。

## 要約の自動作成（`summarize_yokohama.yml`）

- 要約の無い議案を新しい会期から選び、Claude API（`claude-opus-5-5`）が議案 PDF（PDF が無い議案は市の「内容」の文）から normal・hard を書き、もう 1 回資料と照らして直します。2 回とも「決まり＋資料」を先頭に置くので、2 回目は資料をキャッシュから読みます。書けたものは PR「data: 議案の要約を追加（自動）」に入ります。**merge すると公開になります。**
- 走るのは、①新しい議案の PR（毎日の取り込みが出す）を merge したとき、②要約の PR を merge したとき（1 回に書く数に上限があるので、残りの続きを書く）、③手動（`limit`・`slug` を指定できる）。時間では走らせません。書く議案が無ければ、選ぶジョブだけで終わります。
- 費用の上限で 1 件も書けなかったときは PR が出ず、続きを書くきっかけも無くなるので、Issue「要約対応必要」で知らせます。続きは手動で走らせます。
- 認証は ID 連携（Workload Identity Federation）：GitHub Actions が発行する数分だけ有効なトークンを、Console に登録したルールで運営者の組織のトークンに交換します（API キーは置きません）。ルール・組織・サービスアカウントの ID を Variables の `ANTHROPIC_FEDERATION_RULE_ID`・`ANTHROPIC_ORGANIZATION_ID`・`ANTHROPIC_SERVICE_ACCOUNT_ID`・`ANTHROPIC_WORKSPACE_ID` に入れます。ルールは `yokohama/develop` のこの workflow（push・手動）だけを通します。トークンを取れるのは要約を書くジョブだけで、市のサイトを読むジョブ・PR を作るジョブでは取れません。月の利用枠の中だけで動かします。枠が尽きて API が断ったら、そこで止めて Issue「要約対応必要」に書きます（認証が通らない・混雑のときも同じ）。サイトの利用者のためには動かしません。
- 1 回に書く数・1 回の費用の上限・期間（毎月 26 日〜）の合計の上限は、Variables の `SUMMARY_DAILY_LIMIT`（既定 5）・`SUMMARY_RUN_MAX_USD`（既定 3）・`SUMMARY_PERIOD_MAX_USD`（既定 100＝利用枠の全額）。議案ごとに先に入力のトークンを数え（無料）、上限を超えそうなら書く前に止めます。費用は API が返すトークン数（別モデルに回ったときは試したモデルごと）と単価から数え、PR に書きます。
- 使った費用と書けなかった回数は artifact `summarize-state` で次の実行に引き継ぎます。2 回書けなかった議案は次から選びません（手動実行の `reset_failures` で戻せます）。
- テーマは、一覧（`tags.json`）の名前の中から 1〜2 つをモデルに選ばせ、normal の先頭に書きます。選べなかったときは要約だけを書き、PR に ⚠️ を付けます（人が付ける）。
- 書き方の決まりは `packages/yokohama-data/prompts/`（`system.md`・`write.md`・`check.md`）。評価の言葉があるものは PR に入れず、資料と同じ文字が 50 字以上続くものは PR に ⚠️ を付けます。
