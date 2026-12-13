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

test("summarizeVoteHistory computes totals, season breakdown order, and top works", () => {
  const groups = groupVotes([
    {
      created_id: "v3",
      season: "2026-autumn",
      coin_value: 40,
      annict_id: 10,
      created_at: "2026-10-15T10:00:00Z",
    },
    {
      created_id: "v3",
      season: "2026-autumn",
      coin_value: 20,
      annict_id: 20,
      created_at: "2026-10-15T10:00:00Z",
    },
    {
      created_id: "v2",
      season: "2026-winter",
      coin_value: 30,
      annict_id: 20,
      created_at: "2026-01-15T10:00:00Z",
    },
    {
      created_id: "v1",
      season: "2026-summer",
      coin_value: 10,
      annict_id: 30,
      created_at: "2026-07-15T10:00:00Z",
    },
  ]);

  const stats = summarizeVoteHistory(groups, 2);
  assert.equal(stats.totalVotes, 3);
  assert.equal(stats.seasonCount, 3);
  assert.equal(stats.uniqueWorkCount, 3);
  assert.equal(stats.totalEntryCount, 4);
  assert.equal(stats.totalCoins, 100);
  assert.equal(stats.avgCoinsPerVote, 33);
  assert.equal(stats.avgWorksPerVote, 1.3);
  assert.equal(stats.latestSeasonLabel, "2026年秋");

  assert.deepEqual(
    stats.seasonSummaries.map((s) => s.season),
    ["2026-autumn", "2026-summer", "2026-winter"],
  );
  assert.equal(stats.seasonSummaries[0].sharePct, 60);

  assert.deepEqual(
    stats.topWorks.map((w) => ({ id: w.annictId, coins: w.totalCoins, count: w.voteCount })),
    [
      { id: 20, coins: 50, count: 2 },
      { id: 10, coins: 40, count: 1 },
    ],
  );
});

test("summarizeVoteHistory handles empty history", () => {
  const stats = summarizeVoteHistory([]);
  assert.equal(stats.totalVotes, 0);
  assert.equal(stats.seasonCount, 0);
  assert.equal(stats.uniqueWorkCount, 0);
  assert.equal(stats.totalCoins, 0);
  assert.equal(stats.latestSeasonLabel, null);
  assert.deepEqual(stats.seasonSummaries, []);
  assert.deepEqual(stats.topWorks, []);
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
