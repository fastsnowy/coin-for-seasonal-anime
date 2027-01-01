import assert from "node:assert/strict";
import { test } from "node:test";
import {
  collectVoteAnnictIds,
  formatSeasonLabel,
  getAnnictUsername,
  getUserDisplayName,
  groupVotes,
  summarizeVoteHistory,
} from "../src/components/vote-history-model";

test("groupVotes groups rows by created_id and sorts items by coinValue descending", () => {
  const groups = groupVotes([
    {
      created_id: "v1",
      season: "2026-autumn",
      coin_value: 10,
      annict_id: 101,
      created_at: "2026-10-10T10:00:00Z",
    },
    {
      created_id: "v1",
      season: "2026-autumn",
      coin_value: 50,
      annict_id: 102,
      created_at: "2026-10-10T10:00:00Z",
    },
    {
      created_id: "v2",
      season: "2026-summer",
      coin_value: 30,
      annict_id: 101,
      created_at: "2026-07-10T10:00:00Z",
    },
    {
      created_id: "v2",
      season: "2026-summer",
      coin_value: 20,
      annict_id: null,
      created_at: "2026-07-10T10:00:00Z",
    },
  ]);

  assert.equal(groups.length, 2);
  assert.equal(groups[0].totalCoins, 60);
  assert.equal(groups[0].seasonLabel, "2026年秋");
  assert.deepEqual(groups[0].items, [
    { annictId: 102, coinValue: 50 },
    { annictId: 101, coinValue: 10 },
  ]);
  assert.equal(groups[1].totalCoins, 50);
  assert.deepEqual(groups[1].items, [{ annictId: 101, coinValue: 30 }]);
});

test("collectVoteAnnictIds collects all unique non-null anime IDs across all groups", () => {
  const groups = groupVotes([
    {
      created_id: "v1",
      season: "2026-autumn",
      coin_value: 10,
      annict_id: 1,
      created_at: "2026-10-10T10:00:00Z",
    },
    {
      created_id: "v1",
      season: "2026-autumn",
      coin_value: 9,
      annict_id: 2,
      created_at: "2026-10-10T10:00:00Z",
    },
    {
      created_id: "v1",
      season: "2026-autumn",
      coin_value: 8,
      annict_id: 3,
      created_at: "2026-10-10T10:00:00Z",
    },
    {
      created_id: "v1",
      season: "2026-autumn",
      coin_value: 7,
      annict_id: 4,
      created_at: "2026-10-10T10:00:00Z",
    },
    {
      created_id: "v1",
      season: "2026-autumn",
      coin_value: 6,
      annict_id: 5,
      created_at: "2026-10-10T10:00:00Z",
    },
    {
      created_id: "v2",
      season: "2026-summer",
      coin_value: 5,
      annict_id: 2,
      created_at: "2026-07-10T10:00:00Z",
    },
  ]);

  assert.deepEqual(collectVoteAnnictIds(groups), [1, 2, 3, 4, 5]);
});

test("summarizeVoteHistory counts each season and work once and totals coins", () => {
  const row = (created_id: string, season: string, annict_id: number, coin_value: number) => ({
    created_id,
    season,
    annict_id,
    coin_value,
    created_at: "2026-10-15T10:00:00Z",
  });

  assert.deepEqual(
    summarizeVoteHistory(
      groupVotes([
        row("v4", "2026-autumn", 10, 40),
        row("v4", "2026-autumn", 20, 20),
        row("v3", "2026-autumn", 10, 5),
        row("v2", "2026-summer", 20, 30),
        row("v1", "2026-winter", 30, 10),
      ]),
    ),
    { seasonCount: 3, uniqueWorkCount: 3, totalCoins: 105 },
  );
});

test("summarizeVoteHistory handles empty history", () => {
  assert.deepEqual(summarizeVoteHistory([]), {
    seasonCount: 0,
    uniqueWorkCount: 0,
    totalCoins: 0,
  });
});

test("formatSeasonLabel and user metadata helpers normalize values", () => {
  assert.equal(formatSeasonLabel("2026-spring"), "2026年春");
  assert.equal(formatSeasonLabel("custom"), "custom");

  assert.equal(
    getUserDisplayName({
      email: "a@example.com",
      user_metadata: { name: "テスト太郎", username: "taro" },
    }),
    "テスト太郎",
  );
  assert.equal(
    getUserDisplayName({ email: "a@example.com", user_metadata: { user_name: "hanako" } }),
    "hanako",
  );
  assert.equal(getUserDisplayName({ user_metadata: {} }), "ユーザー");

  assert.equal(getAnnictUsername({ user_metadata: { username: "taro" } }), "taro");
  assert.equal(getAnnictUsername({ user_metadata: { username: "" } }), undefined);
});
