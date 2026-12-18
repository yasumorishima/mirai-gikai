-- 検索用に、議案名・要約の題・要約を NFKC でそろえた写しの列を足す（neon/migrations/0005_search_columns.sql と同じ）。
-- 議案名や要約には全角の英数字・括弧（「（第１号）」「ＴＩＣＡＤ９」）が入っているため、
-- NFKC でそろえた検索語と同じ形の写しに ILIKE をかけて当てる。
alter table public.bills
  add column name_search text generated always as (normalize(name, NFKC)) stored;
alter table public.bill_contents
  add column title_search text generated always as (normalize(title, NFKC)) stored,
  add column summary_search text generated always as (normalize(summary, NFKC)) stored;
