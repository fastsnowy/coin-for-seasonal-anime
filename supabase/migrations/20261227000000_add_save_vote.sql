BEGIN;

-- One active vote per user and season: saving replaces the caller's current vote in place.
DO $migration$
DECLARE env text;
BEGIN
  FOREACH env IN ARRAY ARRAY['prod', 'dev'] LOOP
    EXECUTE pg_catalog.format($sql$
      CREATE FUNCTION public.save_vote_%1$s(p_season text, p_items jsonb, p_vote_id uuid) RETURNS uuid
      LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $fn$
      DECLARE
        v_user_id uuid := auth.uid();
        v_current_id uuid;
        v_vote_id uuid;
      BEGIN
        IF v_user_id IS NULL THEN
          RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
        END IF;
        IF p_items IS NULL OR pg_catalog.jsonb_typeof(p_items) <> 'array' THEN
          RAISE EXCEPTION 'Invalid vote items' USING ERRCODE = '23514';
        END IF;
        IF pg_catalog.jsonb_array_length(p_items) NOT BETWEEN 1 AND 500 THEN
          RAISE EXCEPTION 'Invalid vote items' USING ERRCODE = '23514';
        END IF;

        PERFORM pg_catalog.pg_advisory_xact_lock(
          pg_catalog.hashtextextended('save_vote_%1$s' || v_user_id::text || p_season, 0));

        SELECT created_id INTO v_current_id
        FROM public.coins_%1$s
        WHERE user_id = v_user_id AND season = p_season AND deleted_at IS NULL
        ORDER BY created_at DESC, created_id
        LIMIT 1;

        -- PostgREST turns PT409 into HTTP 409.
        IF v_current_id IS DISTINCT FROM p_vote_id THEN
          RAISE EXCEPTION 'Vote has changed' USING ERRCODE = 'PT409';
        END IF;

        v_vote_id := COALESCE(v_current_id, pg_catalog.gen_random_uuid());

        DELETE FROM public.coins_%1$s WHERE created_id = v_current_id AND user_id = v_user_id;
        -- Votes cast before this rule can leave several groups in one season.
        UPDATE public.coins_%1$s SET deleted_at = pg_catalog.now()
        WHERE user_id = v_user_id AND season = p_season AND deleted_at IS NULL;

        INSERT INTO public.coins_%1$s (annict_id, coin_value, season, created_id, delete_id, user_id)
        SELECT item.annict_id, item.coin_value, p_season, v_vote_id, '', v_user_id
        FROM pg_catalog.jsonb_to_recordset(p_items) AS item(annict_id integer, coin_value integer);

        RETURN v_vote_id;
      END;
      $fn$;
      REVOKE ALL ON FUNCTION public.save_vote_%1$s(text, jsonb, uuid) FROM PUBLIC, anon, authenticated;
      GRANT EXECUTE ON FUNCTION public.save_vote_%1$s(text, jsonb, uuid) TO authenticated;
    $sql$, env);
  END LOOP;
END;
$migration$;

COMMIT;
