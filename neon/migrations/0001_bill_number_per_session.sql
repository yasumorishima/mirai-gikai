-- 横浜市会の議案番号は年度ごとに 1 から振り直す（市第1号議案が毎年ある）ので、
-- 議案番号の一意は「会期の中で」に変える。会期の slug も一意にする。
BEGIN;
DROP INDEX IF EXISTS public.bills_bill_number_unique;
CREATE UNIQUE INDEX bills_session_bill_number_unique
  ON public.bills USING btree (council_session_id, bill_number)
  WHERE (bill_number <> ''::text);
CREATE UNIQUE INDEX IF NOT EXISTS council_sessions_slug_unique
  ON public.council_sessions USING btree (slug);
COMMIT;
