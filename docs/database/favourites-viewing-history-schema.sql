-- Qued database migration: private favourites and viewing history.
-- Requires the account and composite catalogue key from the initial migration.
-- Apply once. Existing accounts, reviews and watchlists are retained.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

-- A favourite and a watched title are independent of the personal watchlist.
CREATE TABLE public.favourites (
  user_id uuid NOT NULL REFERENCES public.account (id) ON DELETE CASCADE,
  "TMDBID" numeric NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('movie', 'tv')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, "TMDBID", media_type),
  FOREIGN KEY ("TMDBID", media_type)
    REFERENCES public."TMDBID" ("TMDBID", media_type)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- Each account can mark a title as watched once. Removing the record marks
-- it as unwatched. The timestamp records when the title was marked as watched.
CREATE TABLE public.viewing_history (
  user_id uuid NOT NULL REFERENCES public.account (id) ON DELETE CASCADE,
  "TMDBID" numeric NOT NULL,
  media_type text NOT NULL CHECK (media_type IN ('movie', 'tv')),
  watched_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, "TMDBID", media_type),
  FOREIGN KEY ("TMDBID", media_type)
    REFERENCES public."TMDBID" ("TMDBID", media_type)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- Support recent activity queries and catalogue foreign key lookups.
CREATE INDEX favourites_recent_idx
  ON public.favourites (user_id, created_at DESC);
CREATE INDEX viewing_history_recent_idx
  ON public.viewing_history (user_id, watched_at DESC);
CREATE INDEX favourites_title_idx
  ON public.favourites ("TMDBID", media_type);
CREATE INDEX viewing_history_title_idx
  ON public.viewing_history ("TMDBID", media_type);

ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.viewing_history ENABLE ROW LEVEL SECURITY;

-- Only an authenticated owner may read, create or remove personal records.
CREATE POLICY favourites_read_own ON public.favourites FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
CREATE POLICY favourites_insert_own ON public.favourites FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY favourites_delete_own ON public.favourites FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY viewing_history_read_own ON public.viewing_history FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
CREATE POLICY viewing_history_insert_own ON public.viewing_history FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY viewing_history_delete_own ON public.viewing_history FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Timestamps are assigned by the database; clients cannot alter saved records.
REVOKE ALL ON TABLE public.favourites, public.viewing_history
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON TABLE public.favourites, public.viewing_history TO authenticated;
GRANT INSERT (user_id, "TMDBID", media_type) ON public.favourites TO authenticated;
GRANT INSERT (user_id, "TMDBID", media_type) ON public.viewing_history TO authenticated;

COMMIT;
