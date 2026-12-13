-- みらい議会＠横浜市：Neon 用スキーマ
--
-- サイト（web）が読む 10 表だけを、supabase/migrations を当てた DB から pg_dump で取り出したもの。
-- AI 対話・インタビュー・認証の表は機能を切っているので含めない。
-- 変更するときは supabase/migrations を正とし、同じ手順で取り出し直す（README 参照）。
--
-- Neon に入るデータは公開リポジトリの data/ から同期するものだけ＝すべて公開してよい内容。
-- Data API の anonymous ロール（読み出し専用の鍵）には SELECT だけを許す。

CREATE TYPE public.bill_publish_status AS ENUM ('draft', 'published', 'coming_soon');
CREATE TYPE public.bill_status_enum AS ENUM ('preparing', 'submitted', 'in_committee', 'plenary_session', 'approved', 'rejected', 'adopted', 'partially_adopted', 'reported');
CREATE TYPE public.difficulty_level_enum AS ENUM ('normal', 'hard');
CREATE TYPE public.interview_config_status_enum AS ENUM ('public', 'closed');
CREATE TYPE public.interview_mode_enum AS ENUM ('loop', 'bulk');
CREATE TYPE public.stance_type_enum AS ENUM ('for', 'against', 'neutral', 'conditional_for', 'conditional_against', 'considering', 'continued_deliberation');

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

--
-- PostgreSQL database dump
--

--
-- Name: bill_contents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bill_contents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    difficulty_level public.difficulty_level_enum NOT NULL,
    title text NOT NULL,
    summary text NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

--
-- Name: TABLE bill_contents; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.bill_contents IS '議案の難易度別コンテンツを管理するテーブル';

--
-- Name: COLUMN bill_contents.difficulty_level; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bill_contents.difficulty_level IS '難易度レベル（normal:ふつう, hard:難しい）';

--
-- Name: COLUMN bill_contents.content; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bill_contents.content IS 'Markdown形式の議案内容';

--
-- Name: bills; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bills (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    status public.bill_status_enum NOT NULL,
    status_note text,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    thumbnail_url text,
    publish_status public.bill_publish_status DEFAULT 'draft'::public.bill_publish_status NOT NULL,
    is_featured boolean DEFAULT false NOT NULL,
    share_thumbnail_url text,
    council_session_id uuid,
    committee_id uuid,
    publish_status_order integer GENERATED ALWAYS AS (
CASE publish_status
    WHEN 'draft'::public.bill_publish_status THEN 0
    WHEN 'coming_soon'::public.bill_publish_status THEN 1
    WHEN 'published'::public.bill_publish_status THEN 2
    ELSE NULL::integer
END) STORED,
    bill_number text DEFAULT ''::text NOT NULL,
    status_order integer GENERATED ALWAYS AS (
CASE status
    WHEN 'approved'::public.bill_status_enum THEN 0
    WHEN 'adopted'::public.bill_status_enum THEN 0
    WHEN 'reported'::public.bill_status_enum THEN 0
    WHEN 'partially_adopted'::public.bill_status_enum THEN 1
    WHEN 'rejected'::public.bill_status_enum THEN 2
    WHEN 'plenary_session'::public.bill_status_enum THEN 3
    WHEN 'in_committee'::public.bill_status_enum THEN 4
    WHEN 'submitted'::public.bill_status_enum THEN 5
    WHEN 'preparing'::public.bill_status_enum THEN 6
    ELSE NULL::integer
END) STORED,
    pdf_url text
);

--
-- Name: TABLE bills; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.bills IS '議案の基本情報を格納するテーブル。コンテンツはbill_contentsテーブルで管理。';

--
-- Name: COLUMN bills.status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills.status IS '議案のステータス';

--
-- Name: COLUMN bills.published_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills.published_at IS 'サービスでの議案公開日時';

--
-- Name: COLUMN bills.thumbnail_url; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills.thumbnail_url IS 'URL to the bill thumbnail image stored in Supabase Storage';

--
-- Name: COLUMN bills.publish_status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills.publish_status IS 'Publication status: draft (private) or published (public)';

--
-- Name: COLUMN bills.is_featured; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills.is_featured IS 'Flag to indicate if this bill is featured on the homepage';

--
-- Name: COLUMN bills.share_thumbnail_url; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills.share_thumbnail_url IS 'URL to the share/Twitter OGP image stored in Supabase Storage';

--
-- Name: COLUMN bills.council_session_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills.council_session_id IS '紐付けられた国会会期ID';

--
-- Name: COLUMN bills.bill_number; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills.bill_number IS '議案番号（例: 「第1号」「報告第1号」など）。空文字は未設定を示す。';

--
-- Name: COLUMN bills.pdf_url; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills.pdf_url IS '議案PDFのURL。Web検索補完時にPDF内容の取得に使用する。';

--
-- Name: bills_tags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bills_tags (
    bill_id uuid NOT NULL,
    tag_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

--
-- Name: TABLE bills_tags; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.bills_tags IS 'Junction table for bills and tags relationship';

--
-- Name: COLUMN bills_tags.bill_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills_tags.bill_id IS 'Bill ID';

--
-- Name: COLUMN bills_tags.tag_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bills_tags.tag_id IS 'Tag ID';

--
-- Name: committees; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.committees (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    committee_type text DEFAULT 'standing'::text NOT NULL,
    CONSTRAINT committees_committee_type_check CHECK ((committee_type = ANY (ARRAY['standing'::text, 'special'::text, 'budget'::text, 'audit'::text, 'management'::text])))
);

--
-- Name: COLUMN committees.committee_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.committees.committee_type IS '委員会の区分（常任・特別・予算・決算・議会運営）';

--
-- Name: council_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.council_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    start_date date NOT NULL,
    end_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    slug text,
    council_url text,
    is_active boolean DEFAULT false NOT NULL,
    schedule_milestones jsonb,
    CONSTRAINT end_date_after_start_date CHECK ((end_date >= start_date))
);

--
-- Name: COLUMN council_sessions.slug; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.council_sessions.slug IS 'URL用のスラッグ（例: 219-rinji, 218-jokai）';

--
-- Name: COLUMN council_sessions.council_url; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.council_sessions.council_url IS '衆議院の国会議案情報ページURL';

--
-- Name: COLUMN council_sessions.is_active; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.council_sessions.is_active IS 'Whether this session is the active one displayed on the top page. Only one session can be active at a time.';

--
-- Name: COLUMN council_sessions.schedule_milestones; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.council_sessions.schedule_milestones IS '会期の節目（代表質問・一般質問・常任委員会の期間と議案採決日）。未取得は null';

--
-- Name: faction_stances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.faction_stances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    faction_id uuid NOT NULL,
    type public.stance_type_enum NOT NULL,
    comment text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

--
-- Name: factions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.factions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    display_name text NOT NULL,
    logo_url text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    alternative_names text[] DEFAULT '{}'::text[] NOT NULL
);

--
-- Name: interview_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.interview_configs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    status public.interview_config_status_enum DEFAULT 'closed'::public.interview_config_status_enum NOT NULL,
    themes text[],
    knowledge_source text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    name text NOT NULL,
    mode public.interview_mode_enum DEFAULT 'loop'::public.interview_mode_enum NOT NULL,
    chat_model text,
    estimated_duration integer
);

--
-- Name: TABLE interview_configs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.interview_configs IS '議案ごとのインタビュー設定を管理するテーブル';

--
-- Name: COLUMN interview_configs.bill_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.interview_configs.bill_id IS '対象議案ID（複数設定可、ただしpublicは1つのみ）';

--
-- Name: COLUMN interview_configs.status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.interview_configs.status IS '設定ステータス（public: 公開/有効, closed: 非公開/無効）';

--
-- Name: COLUMN interview_configs.themes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.interview_configs.themes IS 'テーマの配列';

--
-- Name: COLUMN interview_configs.knowledge_source; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.interview_configs.knowledge_source IS '議案のコンテキスト情報';

--
-- Name: COLUMN interview_configs.name; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.interview_configs.name IS '設定名（識別用）';

--
-- Name: COLUMN interview_configs.mode; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.interview_configs.mode IS 'インタビューモード: loop（逐次深掘り）または bulk（一括深掘り）';

--
-- Name: preview_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.preview_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    token text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text
);

--
-- Name: TABLE preview_tokens; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.preview_tokens IS 'Preview tokens for bill access management';

--
-- Name: COLUMN preview_tokens.token; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.preview_tokens.token IS 'Unique preview access token';

--
-- Name: COLUMN preview_tokens.expires_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.preview_tokens.expires_at IS 'Token expiration date (30 days)';

--
-- Name: tags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tags (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    label text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    featured_priority integer,
    description text
);

--
-- Name: TABLE tags; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.tags IS 'Master table for tags';

--
-- Name: COLUMN tags.label; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.tags.label IS 'Tag label (display name)';

--
-- Name: COLUMN tags.featured_priority; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.tags.featured_priority IS 'Featured表示の優先度（数値が小さいほど優先度が高い）。NULLの場合は非表示';

--
-- Name: COLUMN tags.description; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.tags.description IS 'Tag description text';

--
-- Name: bill_contents bill_contents_bill_id_difficulty_level_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_contents
    ADD CONSTRAINT bill_contents_bill_id_difficulty_level_key UNIQUE (bill_id, difficulty_level);

--
-- Name: bill_contents bill_contents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_contents
    ADD CONSTRAINT bill_contents_pkey PRIMARY KEY (id);

--
-- Name: bills bills_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bills
    ADD CONSTRAINT bills_pkey PRIMARY KEY (id);

--
-- Name: bills_tags bills_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bills_tags
    ADD CONSTRAINT bills_tags_pkey PRIMARY KEY (bill_id, tag_id);

--
-- Name: committees committees_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.committees
    ADD CONSTRAINT committees_pkey PRIMARY KEY (id);

--
-- Name: council_sessions diet_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.council_sessions
    ADD CONSTRAINT diet_sessions_pkey PRIMARY KEY (id);

--
-- Name: council_sessions diet_sessions_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.council_sessions
    ADD CONSTRAINT diet_sessions_slug_key UNIQUE (slug);

--
-- Name: faction_stances faction_stances_bill_id_faction_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_bill_id_faction_id_key UNIQUE (bill_id, faction_id);

--
-- Name: faction_stances faction_stances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_pkey PRIMARY KEY (id);

--
-- Name: factions factions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.factions
    ADD CONSTRAINT factions_pkey PRIMARY KEY (id);

--
-- Name: interview_configs interview_configs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interview_configs
    ADD CONSTRAINT interview_configs_pkey PRIMARY KEY (id);

--
-- Name: preview_tokens preview_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preview_tokens
    ADD CONSTRAINT preview_tokens_pkey PRIMARY KEY (id);

--
-- Name: preview_tokens preview_tokens_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preview_tokens
    ADD CONSTRAINT preview_tokens_token_key UNIQUE (token);

--
-- Name: tags tags_label_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_label_key UNIQUE (label);

--
-- Name: tags tags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_pkey PRIMARY KEY (id);

--
-- Name: bills_bill_number_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX bills_bill_number_unique ON public.bills USING btree (bill_number) WHERE (bill_number <> ''::text);

--
-- Name: idx_bill_contents_bill_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bill_contents_bill_id ON public.bill_contents USING btree (bill_id);

--
-- Name: idx_bill_contents_difficulty; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bill_contents_difficulty ON public.bill_contents USING btree (difficulty_level);

--
-- Name: idx_bills_committee_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bills_committee_id ON public.bills USING btree (committee_id);

--
-- Name: idx_bills_council_session_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bills_council_session_id ON public.bills USING btree (council_session_id);

--
-- Name: idx_bills_is_featured; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bills_is_featured ON public.bills USING btree (is_featured) WHERE (is_featured = true);

--
-- Name: idx_bills_publish_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bills_publish_status ON public.bills USING btree (publish_status);

--
-- Name: idx_bills_publish_status_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bills_publish_status_order ON public.bills USING btree (publish_status_order);

--
-- Name: idx_bills_published_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bills_published_at ON public.bills USING btree (published_at DESC);

--
-- Name: idx_bills_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bills_status ON public.bills USING btree (status);

--
-- Name: idx_bills_status_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bills_status_order ON public.bills USING btree (status_order);

--
-- Name: idx_council_sessions_date_range; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_council_sessions_date_range ON public.council_sessions USING btree (start_date, end_date);

--
-- Name: idx_diet_sessions_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_diet_sessions_slug ON public.council_sessions USING btree (slug);

--
-- Name: idx_faction_stances_bill_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_faction_stances_bill_id ON public.faction_stances USING btree (bill_id);

--
-- Name: idx_faction_stances_faction_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_faction_stances_faction_id ON public.faction_stances USING btree (faction_id);

--
-- Name: idx_interview_configs_bill_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_interview_configs_bill_id ON public.interview_configs USING btree (bill_id);

--
-- Name: idx_interview_configs_bill_public; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_interview_configs_bill_public ON public.interview_configs USING btree (bill_id) WHERE (status = 'public'::public.interview_config_status_enum);

--
-- Name: idx_interview_configs_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_interview_configs_status ON public.interview_configs USING btree (status);

--
-- Name: idx_preview_tokens_bill_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_preview_tokens_bill_id ON public.preview_tokens USING btree (bill_id);

--
-- Name: idx_preview_tokens_expires_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_preview_tokens_expires_at ON public.preview_tokens USING btree (expires_at);

--
-- Name: idx_preview_tokens_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_preview_tokens_token ON public.preview_tokens USING btree (token);

--
-- Name: idx_tags_featured_priority; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tags_featured_priority ON public.tags USING btree (featured_priority) WHERE (featured_priority IS NOT NULL);

--
-- Name: committees set_committees_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_committees_updated_at BEFORE UPDATE ON public.committees FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

--
-- Name: faction_stances set_faction_stances_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_faction_stances_updated_at BEFORE UPDATE ON public.faction_stances FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

--
-- Name: factions set_factions_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_factions_updated_at BEFORE UPDATE ON public.factions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

--
-- Name: council_sessions set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.council_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

--
-- Name: bill_contents update_bill_contents_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_bill_contents_updated_at BEFORE UPDATE ON public.bill_contents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

--
-- Name: bills update_bills_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_bills_updated_at BEFORE UPDATE ON public.bills FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

--
-- Name: interview_configs update_interview_configs_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_interview_configs_updated_at BEFORE UPDATE ON public.interview_configs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

--
-- Name: tags update_tags_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_tags_updated_at BEFORE UPDATE ON public.tags FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

--
-- Name: bill_contents bill_contents_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_contents
    ADD CONSTRAINT bill_contents_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

--
-- Name: bills bills_committee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bills
    ADD CONSTRAINT bills_committee_id_fkey FOREIGN KEY (committee_id) REFERENCES public.committees(id);

--
-- Name: bills bills_diet_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bills
    ADD CONSTRAINT bills_diet_session_id_fkey FOREIGN KEY (council_session_id) REFERENCES public.council_sessions(id) ON DELETE SET NULL;

--
-- Name: bills_tags bills_tags_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bills_tags
    ADD CONSTRAINT bills_tags_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

--
-- Name: bills_tags bills_tags_tag_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bills_tags
    ADD CONSTRAINT bills_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE;

--
-- Name: faction_stances faction_stances_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

--
-- Name: faction_stances faction_stances_faction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.faction_stances
    ADD CONSTRAINT faction_stances_faction_id_fkey FOREIGN KEY (faction_id) REFERENCES public.factions(id) ON DELETE CASCADE;

--
-- Name: interview_configs interview_configs_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interview_configs
    ADD CONSTRAINT interview_configs_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

--
-- Name: preview_tokens preview_tokens_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.preview_tokens
    ADD CONSTRAINT preview_tokens_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bills(id) ON DELETE CASCADE;

--
-- Name: bill_contents; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.bill_contents ENABLE ROW LEVEL SECURITY;

--
-- Name: bills; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;

--
-- Name: bills_tags; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.bills_tags ENABLE ROW LEVEL SECURITY;

--
-- Name: committees; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.committees ENABLE ROW LEVEL SECURITY;

--
-- Name: council_sessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.council_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: faction_stances; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.faction_stances ENABLE ROW LEVEL SECURITY;

--
-- Name: factions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.factions ENABLE ROW LEVEL SECURITY;

--
-- Name: interview_configs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.interview_configs ENABLE ROW LEVEL SECURITY;

--
-- Name: preview_tokens; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.preview_tokens ENABLE ROW LEVEL SECURITY;

--
-- Name: tags; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--

-- 読み出し専用の鍵（Data API の anonymous ロール）
GRANT USAGE ON SCHEMA public TO anonymous;
GRANT SELECT ON public.bills TO anonymous;
CREATE POLICY anonymous_read ON public.bills FOR SELECT TO anonymous USING (true);
GRANT SELECT ON public.bill_contents TO anonymous;
CREATE POLICY anonymous_read ON public.bill_contents FOR SELECT TO anonymous USING (true);
GRANT SELECT ON public.council_sessions TO anonymous;
CREATE POLICY anonymous_read ON public.council_sessions FOR SELECT TO anonymous USING (true);
GRANT SELECT ON public.tags TO anonymous;
CREATE POLICY anonymous_read ON public.tags FOR SELECT TO anonymous USING (true);
GRANT SELECT ON public.bills_tags TO anonymous;
CREATE POLICY anonymous_read ON public.bills_tags FOR SELECT TO anonymous USING (true);
GRANT SELECT ON public.faction_stances TO anonymous;
CREATE POLICY anonymous_read ON public.faction_stances FOR SELECT TO anonymous USING (true);
GRANT SELECT ON public.factions TO anonymous;
CREATE POLICY anonymous_read ON public.factions FOR SELECT TO anonymous USING (true);
GRANT SELECT ON public.committees TO anonymous;
CREATE POLICY anonymous_read ON public.committees FOR SELECT TO anonymous USING (true);
GRANT SELECT ON public.preview_tokens TO anonymous;
CREATE POLICY anonymous_read ON public.preview_tokens FOR SELECT TO anonymous USING (true);
GRANT SELECT ON public.interview_configs TO anonymous;
CREATE POLICY anonymous_read ON public.interview_configs FOR SELECT TO anonymous USING (true);
