-- data/yokohama の JSON（build-sync が作る payload）を Neon に反映する。
--   psql "$NEON_SYNC_DATABASE_URL" -X -v ON_ERROR_STOP=1 -v payload_file=/path/payload.json -f neon/sync.sql
-- リポジトリの JSON が正：payload に無い会期・議案は消す。
-- 公開状態（publish_status）もリポジトリから決める：要約が normal・hard の 2 つそろった議案は published、
-- それ以外は draft（要約の PR を merge することが、その議案を公開する判断になる）。
-- テーマ（tags・bills_tags）も、payload に tags があるときだけリポジトリに合わせる
-- （data/yokohama/tags.json と、要約の normal の先頭の tags:）。無ければテーマには触れない。
--
-- 消すときの安全装置：議案を消すと、つながる要約・会派の賛否・タグも ON DELETE CASCADE で消える。
-- そのため次のどれかに当たるときは止める（-v allow_delete=1 を付けたときだけ通す）。
--   ・公開中（draft 以外）の議案が消える
--   ・会期が 1 つでも消える
--   ・議案が 20 件より多く消える
\set ON_ERROR_STOP 1
\if :{?allow_delete}
\else
\set allow_delete 0
\endif
\set payload `cat :'payload_file'`

BEGIN;

SELECT set_config('sync.allow_delete', :'allow_delete', true);

CREATE TEMP TABLE sync_payload ON COMMIT DROP AS SELECT :'payload'::jsonb AS doc;
CREATE TEMP TABLE sync_session_ids ON COMMIT DROP AS
  SELECT (e ->> 'id')::uuid AS id FROM sync_payload, jsonb_array_elements(doc -> 'sessions') e;
CREATE TEMP TABLE sync_bill_ids ON COMMIT DROP AS
  SELECT (e ->> 'id')::uuid AS id FROM sync_payload, jsonb_array_elements(doc -> 'bills') e;
CREATE TEMP TABLE sync_content_ids ON COMMIT DROP AS
  SELECT (e ->> 'id')::uuid AS id
  FROM sync_payload, jsonb_array_elements(coalesce(doc -> 'contents', '[]'::jsonb)) e;

DO $$
DECLARE
  doomed_published int;
  doomed_bills int;
  doomed_sessions int;
  doomed_contents int;
  doomed_published_contents int;
BEGIN
  IF (SELECT count(*) FROM sync_session_ids) = 0 THEN
    RAISE EXCEPTION 'payload に会期がありません（全部消えるので止めます）';
  END IF;
  IF current_setting('sync.allow_delete') = '1' THEN
    RETURN;
  END IF;
  SELECT count(*) FILTER (WHERE b.publish_status <> 'draft'), count(*)
    INTO doomed_published, doomed_bills
    FROM public.bills b WHERE b.id NOT IN (SELECT id FROM sync_bill_ids);
  SELECT count(*) INTO doomed_sessions
    FROM public.council_sessions s WHERE s.id NOT IN (SELECT id FROM sync_session_ids);
  -- 要約は、議案ごと消えるもの（CASCADE）も、要約だけ消えるものも数える
  -- サイトは要約のある議案だけを出すので、公開中の議案の要約が 1 件でも消えるなら止める
  SELECT count(*), count(*) FILTER (WHERE b.publish_status <> 'draft')
    INTO doomed_contents, doomed_published_contents
    FROM public.bill_contents c JOIN public.bills b ON b.id = c.bill_id
    WHERE c.id NOT IN (SELECT id FROM sync_content_ids);
  IF doomed_published > 0 OR doomed_published_contents > 0 OR doomed_sessions > 0
     OR doomed_bills > 20 OR doomed_contents > 40 THEN
    RAISE EXCEPTION '消える行が多すぎます（公開中の議案 %・公開中の議案の要約 %・議案 %・会期 %・要約 %）。意図どおりなら allow_delete=1 で流してください',
      doomed_published, doomed_published_contents, doomed_bills, doomed_sessions, doomed_contents;
  END IF;
END
$$;

INSERT INTO public.council_sessions AS t
  (id, slug, name, start_date, end_date, council_url, is_active)
SELECT id, slug, name, start_date, end_date, council_url, is_active
FROM sync_payload,
  jsonb_to_recordset(doc -> 'sessions') AS x(
    id uuid, slug text, name text, start_date date, end_date date,
    council_url text, is_active boolean)
ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date,
  council_url = EXCLUDED.council_url,
  is_active = EXCLUDED.is_active
WHERE (t.slug, t.name, t.start_date, t.end_date, t.council_url, t.is_active)
  IS DISTINCT FROM
  (EXCLUDED.slug, EXCLUDED.name, EXCLUDED.start_date, EXCLUDED.end_date,
   EXCLUDED.council_url, EXCLUDED.is_active);

INSERT INTO public.bills AS t
  (id, council_session_id, bill_number, name, status, status_note, pdf_url, published_at)
SELECT id, council_session_id, bill_number, name, status::public.bill_status_enum,
  status_note, pdf_url, published_at
FROM sync_payload,
  jsonb_to_recordset(doc -> 'bills') AS x(
    id uuid, council_session_id uuid, bill_number text, name text, status text,
    status_note text, pdf_url text, published_at timestamptz)
ON CONFLICT (id) DO UPDATE SET
  council_session_id = EXCLUDED.council_session_id,
  bill_number = EXCLUDED.bill_number,
  name = EXCLUDED.name,
  status = EXCLUDED.status,
  status_note = EXCLUDED.status_note,
  pdf_url = EXCLUDED.pdf_url,
  published_at = EXCLUDED.published_at
WHERE (t.council_session_id, t.bill_number, t.name, t.status, t.status_note,
       t.pdf_url, t.published_at)
  IS DISTINCT FROM
  (EXCLUDED.council_session_id, EXCLUDED.bill_number, EXCLUDED.name, EXCLUDED.status,
   EXCLUDED.status_note, EXCLUDED.pdf_url, EXCLUDED.published_at);

-- 要約は先に消してから入れる：id が v5 でない行（admin で作った行など）が
-- 同じ (bill_id, difficulty_level) にあると、ON CONFLICT (id) では受けられず一意制約で落ちるため。
-- payload に contents が無い（古い build-sync の）ときは「要約を全部消す」になる＝上の安全装置で止まる。
DELETE FROM public.bill_contents WHERE id NOT IN (SELECT id FROM sync_content_ids);

INSERT INTO public.bill_contents AS t
  (id, bill_id, difficulty_level, title, summary, content)
SELECT id, bill_id, difficulty_level::public.difficulty_level_enum, title, summary, content
FROM sync_payload,
  jsonb_to_recordset(coalesce(doc -> 'contents', '[]'::jsonb)) AS x(
    id uuid, bill_id uuid, difficulty_level text, title text, summary text, content text)
ON CONFLICT (id) DO UPDATE SET
  bill_id = EXCLUDED.bill_id,
  difficulty_level = EXCLUDED.difficulty_level,
  title = EXCLUDED.title,
  summary = EXCLUDED.summary,
  content = EXCLUDED.content
WHERE (t.bill_id, t.difficulty_level, t.title, t.summary, t.content)
  IS DISTINCT FROM
  (EXCLUDED.bill_id, EXCLUDED.difficulty_level, EXCLUDED.title, EXCLUDED.summary,
   EXCLUDED.content);

-- 公開状態：payload の要約が normal・hard そろった議案だけ published。
-- coming_soon など手で付けた状態も、リポジトリに合わせて draft に戻る。
UPDATE public.bills b
SET publish_status = x.want
FROM (
  SELECT b2.id,
    CASE WHEN b2.id IN (
      SELECT (e ->> 'bill_id')::uuid
      FROM sync_payload, jsonb_array_elements(coalesce(doc -> 'contents', '[]'::jsonb)) e
      GROUP BY 1
      HAVING count(DISTINCT e ->> 'difficulty_level') = 2
    ) THEN 'published' ELSE 'draft' END::public.bill_publish_status AS want
  FROM public.bills b2
) x
WHERE b.id = x.id AND b.publish_status IS DISTINCT FROM x.want;

-- テーマ：一覧に無いテーマを先に消す（label は一意なので、id の違う同じ名前の行が残っていると入らない）。
-- テーマを消すと、そのつながり（bills_tags）も ON DELETE CASCADE で消える。
DELETE FROM public.tags
WHERE (SELECT doc ? 'tags' FROM sync_payload)
  AND id NOT IN (
    SELECT (e ->> 'id')::uuid FROM sync_payload, jsonb_array_elements(doc -> 'tags') e);

INSERT INTO public.tags AS t (id, label, description, featured_priority)
SELECT id, label, description, featured_priority
FROM sync_payload,
  jsonb_to_recordset(coalesce(doc -> 'tags', '[]'::jsonb)) AS x(
    id uuid, label text, description text, featured_priority integer)
ON CONFLICT (id) DO UPDATE SET
  label = EXCLUDED.label,
  description = EXCLUDED.description,
  featured_priority = EXCLUDED.featured_priority
WHERE (t.label, t.description, t.featured_priority)
  IS DISTINCT FROM (EXCLUDED.label, EXCLUDED.description, EXCLUDED.featured_priority);

CREATE TEMP TABLE sync_bill_tags ON COMMIT DROP AS
  SELECT DISTINCT (e ->> 'bill_id')::uuid AS bill_id, (e ->> 'tag_id')::uuid AS tag_id
  FROM sync_payload, jsonb_array_elements(coalesce(doc -> 'bill_tags', '[]'::jsonb)) e;

DELETE FROM public.bills_tags bt
WHERE (SELECT doc ? 'tags' FROM sync_payload)
  AND NOT EXISTS (
    SELECT 1 FROM sync_bill_tags s WHERE s.bill_id = bt.bill_id AND s.tag_id = bt.tag_id);

INSERT INTO public.bills_tags (bill_id, tag_id)
SELECT bill_id, tag_id FROM sync_bill_tags
WHERE (SELECT doc ? 'tags' FROM sync_payload)
ON CONFLICT (bill_id, tag_id) DO NOTHING;

DELETE FROM public.bills WHERE id NOT IN (SELECT id FROM sync_bill_ids);
DELETE FROM public.council_sessions WHERE id NOT IN (SELECT id FROM sync_session_ids);

-- 反映した件数（GHA のログ用）
SELECT
  (SELECT count(*) FROM public.council_sessions) AS sessions,
  (SELECT count(*) FROM public.bills) AS bills,
  (SELECT count(*) FROM public.bill_contents) AS contents,
  (SELECT count(*) FROM public.bills WHERE publish_status = 'published') AS published,
  (SELECT count(*) FROM public.tags) AS tags,
  (SELECT count(*) FROM public.bills_tags) AS bills_tags;

COMMIT;
