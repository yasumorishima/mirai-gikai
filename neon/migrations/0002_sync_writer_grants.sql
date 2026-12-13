-- GitHub Actions の同期だけが使う書き込み用ロール sync_writer。
-- ⚠️ Neon の画面（Roles → Add role）で作ると neon_superuser に入り BYPASSRLS・CREATEROLE・CREATEDB が付き、
--    neondb_owner では外せない（2026-12-13 に 42501 で確認）。そのため SQL で作る。
-- パスワードはここに書かない：SQL エディタで ALTER ROLE sync_writer PASSWORD '…' を人が実行し、
-- 接続文字列は GitHub の Secret NEON_SYNC_DATABASE_URL にだけ置く。
CREATE ROLE sync_writer LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB;
GRANT USAGE ON SCHEMA public TO sync_writer;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.council_sessions, public.bills TO sync_writer;
-- 両表とも RLS が有効なので、sync_writer にだけ読み書きを許す方針を足す
CREATE POLICY sync_writer_all ON public.council_sessions
  FOR ALL TO sync_writer USING (true) WITH CHECK (true);
CREATE POLICY sync_writer_all ON public.bills
  FOR ALL TO sync_writer USING (true) WITH CHECK (true);
-- bills を消すと、つながる行も ON DELETE CASCADE で消える（その表への権限は要らない）
