-- Transactional tests for the favourites and viewing history migration.
-- Requires the initial schema and at least two existing accounts.
-- Run the entire script before applying the migration. The transaction rolls
-- back the new tables and test records. Prefer a disposable database.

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

-- Reuse existing accounts without changing their profile or authentication data.
DO $$
DECLARE
  first_user uuid;
  second_user uuid;
BEGIN
  SELECT id INTO first_user FROM public.account ORDER BY id LIMIT 1;
  SELECT id INTO second_user FROM public.account WHERE id <> first_user ORDER BY id LIMIT 1;
  IF first_user IS NULL OR second_user IS NULL THEN
    RAISE EXCEPTION 'Two existing accounts are required for ownership tests';
  END IF;
  PERFORM set_config('qued.test_owner', first_user::text, true);
  PERFORM set_config('qued.test_other', second_user::text, true);
END;
$$;

-- A single numeric identifier is valid for both media types.
-- The high identifier is used only inside the rolled-back transaction.
INSERT INTO public."TMDBID" ("TMDBID", media_type)
VALUES (9007199254740991, 'movie'), (9007199254740991, 'tv')
ON CONFLICT ("TMDBID", media_type) DO NOTHING;

-- Simulate the owner with the same role and identity used by the Data API.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', current_setting('qued.test_owner'), true);
SELECT set_config('request.jwt.claims', json_build_object(
  'sub', current_setting('qued.test_owner'), 'role', 'authenticated')::text, true);

DO $$
DECLARE
  owner_id uuid := current_setting('qued.test_owner')::uuid;
  other_id uuid := current_setting('qued.test_other')::uuid;
BEGIN
  INSERT INTO public.favourites (user_id, "TMDBID", media_type)
  VALUES (owner_id, 9007199254740991, 'movie'), (owner_id, 9007199254740991, 'tv');
  INSERT INTO public.viewing_history (user_id, "TMDBID", media_type)
  VALUES (owner_id, 9007199254740991, 'movie'), (owner_id, 9007199254740991, 'tv');

  IF (SELECT count(*) FROM public.favourites WHERE user_id = owner_id) <> 2
     OR (SELECT count(*) FROM public.viewing_history WHERE user_id = owner_id) <> 2 THEN
    RAISE EXCEPTION 'Owner insert or composite title key test failed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.favourites WHERE created_at IS NULL)
     OR EXISTS (SELECT 1 FROM public.viewing_history WHERE watched_at IS NULL) THEN
    RAISE EXCEPTION 'Timestamp default test failed';
  END IF;

  BEGIN
    INSERT INTO public.favourites (user_id, "TMDBID", media_type)
    VALUES (owner_id, 9007199254740991, 'movie');
    RAISE EXCEPTION 'Duplicate favourite was accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.viewing_history (user_id, "TMDBID", media_type)
    VALUES (owner_id, 9007199254740991, 'movie');
    RAISE EXCEPTION 'Duplicate watched title was accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO public.favourites (user_id, "TMDBID", media_type)
    VALUES (other_id, 9007199254740991, 'movie');
    RAISE EXCEPTION 'Favourite insert for another account was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.viewing_history (user_id, "TMDBID", media_type)
    VALUES (other_id, 9007199254740991, 'movie');
    RAISE EXCEPTION 'Viewing history insert for another account was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  IF has_any_column_privilege('public.favourites', 'UPDATE')
     OR has_any_column_privilege('public.viewing_history', 'UPDATE')
     OR has_column_privilege('public.favourites', 'created_at', 'INSERT')
     OR has_column_privilege('public.viewing_history', 'watched_at', 'INSERT') THEN
    RAISE EXCEPTION 'Unexpected record modification privileges';
  END IF;
END;
$$;

-- A different account must not see or delete the first account's records.
SELECT set_config('request.jwt.claim.sub', current_setting('qued.test_other'), true);
SELECT set_config('request.jwt.claims', json_build_object(
  'sub', current_setting('qued.test_other'), 'role', 'authenticated')::text, true);
DO $$
DECLARE
  other_id uuid := current_setting('qued.test_other')::uuid;
  owner_id uuid := current_setting('qued.test_owner')::uuid;
  affected integer;
BEGIN
  IF EXISTS (SELECT 1 FROM public.favourites WHERE user_id = owner_id)
     OR EXISTS (SELECT 1 FROM public.viewing_history WHERE user_id = owner_id) THEN
    RAISE EXCEPTION 'Private records were exposed to another account';
  END IF;

  DELETE FROM public.favourites WHERE user_id = owner_id;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 0 THEN RAISE EXCEPTION 'Another account deleted a favourite'; END IF;
  DELETE FROM public.viewing_history WHERE user_id = owner_id;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 0 THEN RAISE EXCEPTION 'Another account deleted viewing history'; END IF;

  INSERT INTO public.favourites (user_id, "TMDBID", media_type)
  VALUES (other_id, 9007199254740991, 'movie');
  INSERT INTO public.viewing_history (user_id, "TMDBID", media_type)
  VALUES (other_id, 9007199254740991, 'movie');
  DELETE FROM public.favourites WHERE user_id = other_id AND "TMDBID" = 9007199254740991;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN RAISE EXCEPTION 'Owner favourite removal failed'; END IF;
  DELETE FROM public.viewing_history WHERE user_id = other_id AND "TMDBID" = 9007199254740991;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN RAISE EXCEPTION 'Owner watched-title removal failed'; END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', current_setting('qued.test_owner'), true);
SELECT set_config('request.jwt.claims', json_build_object(
  'sub', current_setting('qued.test_owner'), 'role', 'authenticated')::text, true);
DO $$
BEGIN
  IF (SELECT count(*) FROM public.favourites) <> 2
     OR (SELECT count(*) FROM public.viewing_history) <> 2 THEN
    RAISE EXCEPTION 'Original owner records were changed by another account';
  END IF;
END;
$$;

-- Signed-out visitors have neither table nor column access to personal records.
RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);
DO $$
BEGIN
  IF has_any_column_privilege('public.favourites', 'SELECT, INSERT, UPDATE')
     OR has_any_column_privilege('public.viewing_history', 'SELECT, INSERT, UPDATE')
     OR has_table_privilege('public.favourites', 'DELETE')
     OR has_table_privilege('public.viewing_history', 'DELETE') THEN
    RAISE EXCEPTION 'Guest access to personal records was granted';
  END IF;
END;
$$;
RESET ROLE;

SELECT 'Favourites and viewing history security checks passed' AS result;
ROLLBACK;
