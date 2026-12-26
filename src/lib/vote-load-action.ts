"use server";

import { DB_TABLES } from "@/config/database";
import { type SeasonVote, toSeasonVote } from "./season-vote";
import { isSessionRejected } from "./supabase/voter-session";
import { createSupabaseServerClient } from "./supabaseClient";
import { seasonIdSchema } from "./vote-input";

export async function getMyVoteAction(season: unknown): Promise<SeasonVote | null> {
  const seasonId = seasonIdSchema.parse(season);
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (!user) {
    if (userError && !isSessionRejected(userError)) throw new Error("Failed to verify user");
    return null;
  }

  const { data, error } = await supabase
    .from(DB_TABLES.COINS)
    .select("created_id, annict_id, coin_value")
    .eq("user_id", user.id)
    .eq("season", seasonId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .order("created_id");
  if (error) {
    console.error("Failed to fetch current vote:", error.code);
    throw new Error("Failed to fetch current vote");
  }
  return toSeasonVote(data);
}
