import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { resultImagePath } from "../src/app/api/og/results/summary";
import {
  atomBetCoinValue,
  atomClearVote,
  atomHasUnsavedVote,
  atomLoadSavedVote,
  atomRestoreSavedVote,
  atomSavedVote,
  atomSetBetAmount,
} from "../src/global/atom";
import { toSeasonVote } from "../src/lib/season-vote";

const saved = {
  voteId: "vote",
  items: [
    { annict_id: 1, title: "作品A", coin_value: 10 },
    { annict_id: 2, title: "作品B", coin_value: 20 },
  ],
};

function draftOf(store: ReturnType<typeof createStore>) {
  return Object.fromEntries(store.get(atomBetCoinValue).map((item) => [item.annict_id, item.coin_value]));
}

test("several votes in a season become one vote with the newest coins per work", () => {
  assert.equal(toSeasonVote([]), null);
  assert.deepEqual(
    toSeasonVote([
      { created_id: "new", annict_id: 1, coin_value: 40 },
      { created_id: "old", annict_id: 1, coin_value: 10 },
      { created_id: "old", annict_id: 2, coin_value: 20 },
    ]),
    { voteId: "new", items: [{ annict_id: 1, coin_value: 40 }, { annict_id: 2, coin_value: 20 }] },
  );
});

test("a loaded vote fills the draft without overwriting coins already entered", () => {
  const store = createStore();
  store.set(atomSetBetAmount, { id: 1, title: "作品A", amount: 90 });
  store.set(atomLoadSavedVote, saved);
  assert.deepEqual(draftOf(store), { 1: 90, 2: 20 });
  assert.equal(store.get(atomHasUnsavedVote), true);
  store.set(atomClearVote);
});

test("only changes from the saved vote count as unsaved", () => {
  const store = createStore();
  assert.equal(store.get(atomHasUnsavedVote), false);
  store.set(atomLoadSavedVote, saved);
  assert.equal(store.get(atomHasUnsavedVote), false);
  store.set(atomSetBetAmount, { id: 2, title: "作品B", amount: 0 });
  assert.equal(store.get(atomHasUnsavedVote), true);
  store.set(atomSetBetAmount, { id: 3, title: "作品C", amount: 20 });
  assert.equal(store.get(atomHasUnsavedVote), true);
  store.set(atomRestoreSavedVote);
  assert.deepEqual(draftOf(store), { 1: 10, 2: 20 });
  assert.equal(store.get(atomHasUnsavedVote), false);
  store.set(atomClearVote);
  assert.deepEqual(draftOf(store), {});
  assert.equal(store.get(atomSavedVote), null);
});

test("the share image URL changes only when the vote contents change", () => {
  const votes = [{ annict_id: 1, coin_value: 10 }, { annict_id: 2, coin_value: 20 }];
  const path = resultImagePath("id", votes);
  assert.equal(new URL(path, "https://example.com").searchParams.get("id"), "id");
  assert.equal(resultImagePath("id", [...votes].reverse()), path);
  assert.notEqual(resultImagePath("id", [votes[0], { annict_id: 2, coin_value: 30 }]), path);
});
