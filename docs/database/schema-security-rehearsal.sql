-- Qued / CPRG306 — Account, catalogue, review and watchlist schema and access control
-- ROLLBACK-ONLY REHEARSAL. Run the entire script in one SQL Editor execution.
-- The shared database is temporarily locked; coordinate with the group first.
-- No COMMIT is present. If an assertion fails, the transaction is aborted.
-- Based on the four public tables inspected on December 8, 2026.
-- No auth users are deleted. No existing table or data row is deleted.
-- This draft intentionally aborts if the four public tables have any rows.
-- Re-audit first if another group member has added data since the inspection.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

-- Prevent concurrent writes to the four tables during the migration.
LOCK TABLE public.account, public."TMDBID", public.reviews, public.watchlist
  IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.account)
     OR EXISTS (SELECT 1 FROM public."TMDBID")
     OR EXISTS (SELECT 1 FROM public.reviews)
     OR EXISTS (SELECT 1 FROM public.watchlist) THEN
    RAISE EXCEPTION 'Qued schema changed since audit: stop and review existing data';
  END IF;
END;
$$;

-- 1. Account identity is the existing Supabase Auth user ID.
-- Keep the existing foreign key to auth.users and existing primary key.
ALTER TABLE public.account
  ALTER COLUMN id DROP DEFAULT,
  ALTER COLUMN display_name SET DEFAULT 'New user',
  ADD COLUMN username text,
  ADD COLUMN biography text NOT NULL DEFAULT '',
  ADD CONSTRAINT account_display_name_check
    CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 40),
  ADD CONSTRAINT account_username_check
    CHECK (username IS NULL OR username ~ '^[A-Za-z0-9_]{3,24}$'),
  ADD CONSTRAINT account_biography_check
    CHECK (char_length(biography) <= 300);

-- Username is optional until the user completes their profile.
CREATE UNIQUE INDEX account_username_lower_key
  ON public.account (lower(username));

-- 2. A TMDB movie and TV show may have the same numeric ID.
-- Preserve the existing catalogue UUID primary key. Use a composite unique
-- key for application lookups and child foreign keys. All writers must now
-- provide media_type explicitly; old single-column upserts must be updated.
ALTER TABLE public."TMDBID"
  ADD COLUMN media_type text NOT NULL,
  ADD CONSTRAINT tmdbid_media_type_check CHECK (media_type IN ('movie', 'tv')),
  ADD CONSTRAINT tmdbid_positive_integer_check
    CHECK ("TMDBID" BETWEEN 1 AND 9007199254740991
      AND "TMDBID" = trunc("TMDBID"));

ALTER TABLE public.reviews
  DROP CONSTRAINT "reviews_TMDBID_fkey",
  ADD COLUMN media_type text NOT NULL,
  ALTER COLUMN user_id DROP DEFAULT,
  ALTER COLUMN "TMDBID" DROP DEFAULT,
  ALTER COLUMN review_score DROP DEFAULT,
  ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
  ADD CONSTRAINT reviews_score_check CHECK (
    review_score IN (0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5)
  ),
  ADD CONSTRAINT reviews_text_length_check
    CHECK (review_text IS NULL OR char_length(review_text) <= 1000),
  ADD CONSTRAINT reviews_user_title_key UNIQUE (user_id, "TMDBID", media_type);

ALTER TABLE public.watchlist
  DROP CONSTRAINT "watchlist_TMDBID_fkey",
  DROP CONSTRAINT watchlist_pkey,
  ADD COLUMN media_type text NOT NULL,
  ADD CONSTRAINT watchlist_pkey PRIMARY KEY ("TMDBID", media_type, user_id),
  ADD CONSTRAINT watchlist_placement_check CHECK (
    list_placement BETWEEN 1 AND 9007199254740991
    AND list_placement = trunc(list_placement)
  );

ALTER TABLE public."TMDBID"
  DROP CONSTRAINT "TMDBID_TMDBID_key",
  ADD CONSTRAINT tmdbid_title_key UNIQUE ("TMDBID", media_type);

-- Proposed deletion behaviour: preserve referenced catalogue titles.
-- The original FK delete actions were truncated in the audit screenshots;
-- confirm the group's desired action before applying this change.
ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_title_fkey FOREIGN KEY ("TMDBID", media_type)
    REFERENCES public."TMDBID" ("TMDBID", media_type)
    ON UPDATE CASCADE ON DELETE RESTRICT;
ALTER TABLE public.watchlist
  ADD CONSTRAINT watchlist_title_fkey FOREIGN KEY ("TMDBID", media_type)
    REFERENCES public."TMDBID" ("TMDBID", media_type)
    ON UPDATE CASCADE ON DELETE RESTRICT;

CREATE INDEX reviews_title_lookup_idx ON public.reviews ("TMDBID", media_type);
CREATE INDEX watchlist_user_lookup_idx ON public.watchlist (user_id);

-- 3. Remove the unrestricted authenticated policies and replace them.
DROP POLICY authenticated_full_access ON public.account;
DROP POLICY authenticated_full_access ON public."TMDBID";
DROP POLICY authenticated_full_access ON public.reviews;
DROP POLICY authenticated_full_access ON public.watchlist;

ALTER TABLE public.account ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."TMDBID" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;

-- Private account information. A limited public display-name lookup can be
-- designed separately; do not expose all profile fields to all reviewers.
CREATE POLICY account_read_own ON public.account FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);
CREATE POLICY account_update_own ON public.account FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- Shared title catalogue. Signed-in users may register a title, not modify
-- or delete existing catalogue records. Do not register titles on guest browsing.
CREATE POLICY catalogue_read ON public."TMDBID" FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY catalogue_insert ON public."TMDBID" FOR INSERT TO authenticated
  WITH CHECK (true);

-- Proposed product decision: community ratings and reviews are public.
-- Only the author may create, edit or delete their own review.
CREATE POLICY reviews_read ON public.reviews FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY reviews_insert_own ON public.reviews FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY reviews_update_own ON public.reviews FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY reviews_delete_own ON public.reviews FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY watchlist_read_own ON public.watchlist FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
CREATE POLICY watchlist_insert_own ON public.watchlist FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY watchlist_update_own ON public.watchlist FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY watchlist_delete_own ON public.watchlist FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Make table privileges explicit for the API roles as well as RLS.
-- Avoid granting privileges unrelated to application CRUD, e.g. TRUNCATE.
REVOKE ALL ON TABLE public.account, public."TMDBID", public.reviews, public.watchlist
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public."TMDBID", public.reviews TO anon, authenticated;
GRANT SELECT ON TABLE public.account TO authenticated;
GRANT UPDATE (display_name, username, biography) ON public.account TO authenticated;
GRANT INSERT ("TMDBID", media_type) ON public."TMDBID" TO authenticated;
GRANT INSERT (user_id, "TMDBID", media_type, review_score, review_text) ON public.reviews TO authenticated;
GRANT DELETE ON TABLE public.reviews TO authenticated;
GRANT UPDATE (review_score, review_text) ON public.reviews TO authenticated;
GRANT SELECT, DELETE ON TABLE public.watchlist TO authenticated;
GRANT INSERT ("TMDBID", media_type, user_id, list_placement) ON public.watchlist TO authenticated;
GRANT UPDATE (list_placement) ON public.watchlist TO authenticated;

-- 4. Automatically provision an account when Supabase creates an auth user.
-- Put the narrowly scoped trigger function in a non-exposed schema.
-- It has no client-callable permission and only inserts the new auth ID.
CREATE SCHEMA IF NOT EXISTS qued_private;
REVOKE ALL ON SCHEMA qued_private FROM PUBLIC, anon, authenticated;
CREATE FUNCTION qued_private.create_account_for_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.account (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION qued_private.create_account_for_auth_user()
  FROM PUBLIC, anon, authenticated;

CREATE TRIGGER qued_create_account_after_signup
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION qued_private.create_account_for_auth_user();

-- Backfill the currently existing auth user(s) without copying private metadata.
INSERT INTO public.account (id)
SELECT id FROM auth.users
ON CONFLICT (id) DO NOTHING;


-- 5. Rehearsal assertions. SQL Editor normally bypasses RLS; explicitly
-- assume the application roles and emulate JWT identity for these checks.
-- This does not test real Auth sign-up or real HTTP/Data API requests.
DO $$
DECLARE owner_id uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users u LEFT JOIN public.account a ON a.id = u.id WHERE a.id IS NULL) THEN
    RAISE EXCEPTION 'FAIL: account backfill';
  END IF;
  SELECT id INTO owner_id FROM auth.users ORDER BY id LIMIT 1;
  IF owner_id IS NULL THEN
    RAISE EXCEPTION 'FAIL: no auth user available for rehearsal';
  END IF;
  PERFORM set_config('qued.test_owner', owner_id::text, true);
  PERFORM set_config('qued.test_other', gen_random_uuid()::text, true);
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', current_setting('qued.test_owner'), true);
SELECT set_config('request.jwt.claims', json_build_object('sub', current_setting('qued.test_owner'), 'role', 'authenticated')::text, true);

DO $$
DECLARE
  owner_id uuid := current_setting('qued.test_owner')::uuid;
  affected integer;
BEGIN
  IF auth.uid() IS DISTINCT FROM owner_id THEN RAISE EXCEPTION 'FAIL: owner JWT simulation'; END IF;
  UPDATE public.account SET display_name = 'Rehearsal User' WHERE id = owner_id;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN RAISE EXCEPTION 'FAIL: own profile update'; END IF;

  -- Identical numeric IDs must be allowed across media types.
  INSERT INTO public."TMDBID" ("TMDBID", media_type) VALUES (999999999, 'movie'), (999999999, 'tv');
  INSERT INTO public."TMDBID" ("TMDBID", media_type) VALUES (999999999, 'movie')
    ON CONFLICT ("TMDBID", media_type) DO NOTHING;
  IF (SELECT count(*) FROM public."TMDBID" WHERE "TMDBID" = 999999999) <> 2 THEN
    RAISE EXCEPTION 'FAIL: composite catalogue identity';
  END IF;
  INSERT INTO public.reviews (user_id, "TMDBID", media_type, review_score, review_text)
    VALUES (owner_id, 999999999, 'movie', 4.5, NULL), (owner_id, 999999999, 'tv', 3, 'Rehearsal');
  INSERT INTO public.watchlist (user_id, "TMDBID", media_type, list_placement)
    VALUES (owner_id, 999999999, 'movie', 1), (owner_id, 999999999, 'tv', 2);

  BEGIN
    UPDATE public.reviews SET review_score = 6 WHERE user_id = owner_id;
    RAISE EXCEPTION 'FAIL: invalid rating accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.reviews SET review_text = repeat('x',1001) WHERE user_id = owner_id;
    RAISE EXCEPTION 'FAIL: oversized review accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO public.reviews (user_id, "TMDBID", media_type, review_score)
      VALUES (owner_id, 999999999, 'movie', 4);
    RAISE EXCEPTION 'FAIL: duplicate review accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  UPDATE public.reviews SET review_score = 5 WHERE user_id = owner_id AND media_type = 'movie';
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN RAISE EXCEPTION 'FAIL: own review update'; END IF;
END $$;

-- Simulate a distinct signed-in identity (no second auth user is created).
-- This demonstrates row restrictions on the existing owner's rows, not
-- actual multi-account signup or an end-to-end authenticated session.
SELECT set_config('request.jwt.claim.sub', current_setting('qued.test_other'), true);
SELECT set_config('request.jwt.claims', json_build_object('sub', current_setting('qued.test_other'), 'role', 'authenticated')::text, true);
DO $$
DECLARE affected integer;
BEGIN
  IF auth.uid() IS DISTINCT FROM current_setting('qued.test_other')::uuid THEN RAISE EXCEPTION 'FAIL: second identity simulation'; END IF;
  IF EXISTS (SELECT 1 FROM public.account) OR EXISTS (SELECT 1 FROM public.watchlist) THEN
    RAISE EXCEPTION 'FAIL: private records exposed';
  END IF;
  IF (SELECT count(*) FROM public.reviews) <> 2 THEN RAISE EXCEPTION 'FAIL: public reviews hidden'; END IF;
  UPDATE public.reviews SET review_score = 1;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 0 THEN RAISE EXCEPTION 'FAIL: another user updated reviews'; END IF;
  DELETE FROM public.reviews;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 0 THEN RAISE EXCEPTION 'FAIL: another user deleted reviews'; END IF;
  BEGIN
    INSERT INTO public.reviews (user_id, "TMDBID", media_type, review_score)
      VALUES (current_setting('qued.test_owner')::uuid, 999999999, 'movie', 4);
    RAISE EXCEPTION 'FAIL: impersonated review insert accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);
DO $$
BEGIN
  IF (SELECT count(*) FROM public.reviews) <> 2 THEN RAISE EXCEPTION 'FAIL: guest review read'; END IF;
  IF (SELECT count(*) FROM public."TMDBID") <> 2 THEN RAISE EXCEPTION 'FAIL: guest catalogue read'; END IF;
  IF has_table_privilege('anon', 'public.account', 'SELECT') OR has_table_privilege('anon', 'public.watchlist', 'SELECT') THEN RAISE EXCEPTION 'FAIL: guest private table privileges'; END IF;
  BEGIN
    INSERT INTO public.reviews (user_id, "TMDBID", media_type, review_score)
      VALUES (current_setting('qued.test_owner')::uuid, 999999999, 'movie', 3);
    RAISE EXCEPTION 'FAIL: guest review insert accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', current_setting('qued.test_owner'), true);
SELECT set_config('request.jwt.claims', json_build_object('sub', current_setting('qued.test_owner'), 'role', 'authenticated')::text, true);
DO $$
DECLARE affected integer;
BEGIN
  DELETE FROM public.reviews WHERE user_id = auth.uid() AND media_type = 'movie';
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN RAISE EXCEPTION 'FAIL: own review delete'; END IF;
  DELETE FROM public.watchlist WHERE user_id = auth.uid() AND media_type = 'movie';
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 1 THEN RAISE EXCEPTION 'FAIL: own watchlist delete'; END IF;
END $$;
RESET ROLE;
-- All schema changes and temporary records are rolled back, even on success.
ROLLBACK;
