-- GitHub Actions の同期だけが使う書き込み用ロール（sync_writer）の権限。
-- ロールそのものは Neon の画面（Roles → New role）で作る（パスワードは Neon が発行し、GitHub の Secret にだけ置く）。
-- 書けるのは同期する表だけ。表の作成・削除や、ほかの表への書き込みはできない。
-- Neon の画面で作ったロールは neon_superuser に入り、BYPASSRLS・CREATEROLE・CREATEDB が付く
-- （2026-12-13 に pg_roles で確認）。同期に要らないので全部外す。
REVOKE neon_superuser FROM sync_writer;
ALTER ROLE sync_writer NOBYPASSRLS NOCREATEROLE NOCREATEDB;
GRANT USAGE ON SCHEMA public TO sync_writer;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.council_sessions, public.bills TO sync_writer;
-- 両表とも RLS が有効なので、sync_writer にだけ読み書きを許す方針を足す（BYPASSRLS は付けない）
CREATE POLICY sync_writer_all ON public.council_sessions
  FOR ALL TO sync_writer USING (true) WITH CHECK (true);
CREATE POLICY sync_writer_all ON public.bills
  FOR ALL TO sync_writer USING (true) WITH CHECK (true);
-- bills を消すと、つながる行も ON DELETE CASCADE で消える（その表への権限は要らない）
