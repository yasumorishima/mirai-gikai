-- 検索用に、議案名・要約の題・要約を NFKC でそろえた写しの列を足す。
-- 議案名や要約には全角の英数字・括弧（「（第１号）」「ＴＩＣＡＤ９」）が入っている。
-- サイトは検索語を NFKC で半角にそろえるので、同じ形の写しに ILIKE をかけて当てる。
-- 生成列なので sync.sql（列を名指しで入れる）は変えなくてよい。anonymous の SELECT は表ごとなので新しい列も読める。
ALTER TABLE public.bills
  ADD COLUMN name_search text GENERATED ALWAYS AS (normalize(name, NFKC)) STORED;
ALTER TABLE public.bill_contents
  ADD COLUMN title_search text GENERATED ALWAYS AS (normalize(title, NFKC)) STORED,
  ADD COLUMN summary_search text GENERATED ALWAYS AS (normalize(summary, NFKC)) STORED;
-- Data API（PostgREST）に新しい列を知らせる
NOTIFY pgrst, 'reload schema';
