import { DB_VIEWS } from "@/config/database";
import { getAnimeByIds } from "@/lib/anime-data";
import { renderResultImage } from "./image";
import { toSeasonLabel } from "@/lib/seasons";
import { createSupabaseServerClient } from "@/lib/supabaseClient";
import { voteGroupIdSchema } from "@/lib/vote-input";
import { summarizeVotes } from "./summary";

export const runtime = "nodejs";
export const maxDuration = 20;

const CACHE_CONTROL = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

export async function GET(request: Request) {
  const id = voteGroupIdSchema.safeParse(new URL(request.url).searchParams.get("id"));
  if (!id.success) return new Response(null, { status: 404 });

  const supabase = await createSupabaseServerClient();
  const { data: votes } = await supabase
    .from(DB_VIEWS.PUBLIC_COINS)
    .select("annict_id, coin_value, season")
    .eq("created_id", id.data);
  if (!votes || votes.length === 0) return new Response(null, { status: 404 });

  try {
    const annictIds = [...new Set(votes.flatMap((vote) => (vote.annict_id === null ? [] : [vote.annict_id])))];
    const animeList = await getAnimeByIds(annictIds);
    const image = await renderResultImage({
      seasonLabel: toSeasonLabel(votes[0]?.season),
      ...summarizeVotes(votes, animeList),
    });
    image.headers.set("Cache-Control", CACHE_CONTROL);
    return image;
  } catch (error) {
    console.error("Failed to render result image", error);
    return new Response(null, { status: 500 });
  }
}
