-- 要約（bill_contents）も data/yokohama/contents から同期するので、sync_writer に読み書きを許す。
-- 会派の賛否・タグなど、ほかの表には引き続き触れない。
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bill_contents TO sync_writer;
CREATE POLICY sync_writer_all ON public.bill_contents
  FOR ALL TO sync_writer USING (true) WITH CHECK (true);
