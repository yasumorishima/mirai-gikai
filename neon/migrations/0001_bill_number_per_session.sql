-- 横浜市会の議案番号は年度ごとに 1 から振り直す（市第1号議案が毎年ある）ので、
-- 議案番号の一意を「会期の中で」に変える。
-- （会期の slug は schema.sql の diet_sessions_slug_key ですでに一意）
BEGIN;
DROP INDEX IF EXISTS public.bills_bill_number_unique;
CREATE UNIQUE INDEX bills_session_bill_number_unique
  ON public.bills USING btree (council_session_id, bill_number)
  WHERE (bill_number <> ''::text);
COMMIT;
