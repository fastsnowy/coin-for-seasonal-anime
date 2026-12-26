"use server";

import { DB_FUNCTIONS } from "@/config/database";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "./supabaseClient";
import { createVoteInputSchema } from "./vote-input";

type CreateVoteResult = { status: "saved"; resultId: string } | { status: "conflict" };

/** シーズンの投票を保存する。voteId を渡すとその投票を更新し、結果ページの URL を保つ */
export async function createVoteAction(input: unknown): Promise<CreateVoteResult> {
  const parsedInput = createVoteInputSchema.safeParse(input);
  if (!parsedInput.success) {
    throw new Error("Failed to create vote data");
  }

  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Authentication required");

  const { seasonName, voteId, betAnimes } = parsedInput.data;
  const { data: resultId, error } = await supabase.rpc(DB_FUNCTIONS.SAVE_VOTE, {
    p_season: seasonName,
    p_items: betAnimes,
    p_vote_id: voteId,
  });

  if (error?.code === "PT409") return { status: "conflict" };
  if (error) {
    console.error("Failed to save vote:", error.code);
    throw new Error("Failed to save vote data");
  }

  revalidatePath(`/results/${resultId}`);
  return { status: "saved", resultId };
}
