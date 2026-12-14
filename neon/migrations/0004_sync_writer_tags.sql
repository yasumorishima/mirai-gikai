-- テーマ（tags）と、議案とテーマのつながり（bills_tags）も data/yokohama から同期するので、
-- sync_writer に読み書きを許す。会派の賛否など、ほかの表には引き続き触れない。
-- sync.sql の新しい版（tags を扱う版）を流す前に、この 1 回を Neon で流しておく。
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tags TO sync_writer;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bills_tags TO sync_writer;
CREATE POLICY sync_writer_all ON public.tags
  FOR ALL TO sync_writer USING (true) WITH CHECK (true);
CREATE POLICY sync_writer_all ON public.bills_tags
  FOR ALL TO sync_writer USING (true) WITH CHECK (true);
