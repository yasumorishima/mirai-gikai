-- GitHub Actions の同期だけが使う書き込み用ロール sync_writer。
-- ⚠️ Neon の画面（Roles → Add role）で作ると neon_superuser に入り BYPASSRLS・CREATEROLE・CREATEDB が付き、
--    neondb_owner では外せない（2026-12-13 に 42501 で確認）。そのため SQL で作る。
-- パスワードは Neon が発行する：パスワード無しのロールは画面の Reset password が
-- 422 ROLE_PASSWORD_NOT_AVAILABLE で断られるので、誰も見ない乱数のパスワードを先に付けておき、
-- そのあと Connect（Role=sync_writer）でパスワードを発行し、「Copy snippet」の接続文字列（postgresql://…）を
-- GitHub の Secret NEON_SYNC_DATABASE_URL にだけ置く（Reset password の画面はパスワードしか出さない）。
CREATE ROLE sync_writer LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB;
DO $$ BEGIN
  EXECUTE format('ALTER ROLE sync_writer PASSWORD %L', md5(random()::text) || md5(random()::text));
END $$;
GRANT USAGE ON SCHEMA public TO sync_writer;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.council_sessions, public.bills TO sync_writer;
-- 両表とも RLS が有効なので、sync_writer にだけ読み書きを許す方針を足す
CREATE POLICY sync_writer_all ON public.council_sessions
  FOR ALL TO sync_writer USING (true) WITH CHECK (true);
CREATE POLICY sync_writer_all ON public.bills
  FOR ALL TO sync_writer USING (true) WITH CHECK (true);
-- bills を消すと、つながる行も ON DELETE CASCADE で消える（その表への権限は要らない）
