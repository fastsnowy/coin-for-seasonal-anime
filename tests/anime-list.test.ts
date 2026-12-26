import assert from "node:assert/strict";
import { test } from "node:test";
import { filterAndSortAnime, getDefaultSortOrder } from "../src/lib/anime-list";
import { type Anime, toAnime } from "../src/lib/annict-works";

const anime = (id: number, title: string, media: Anime["media"], watchersCount: number): Anime => ({
  id, title, media, watchersCount, image: "/placeholder.svg",
});

const list = [
  anime(1, "ンの物語", "TV", 30),
  anime(2, "あの ガンダム", "MOVIE", 20),
  anime(3, "ＳＰＹ×ＦＡＭＩＬＹ", "OTHER", 10),
];
const coins = [{ annict_id: 2, total_coin_value: 50 }, { annict_id: 3, total_coin_value: 100 }];
const defaults = { query: "", mediaType: "all", sortBy: "coins", sortOrder: "desc" } as const;
const ids = (options: Partial<Parameters<typeof filterAndSortAnime>[2]>) =>
  filterAndSortAnime(list, coins, { ...defaults, ...options }).map(({ id }) => id);

test("title search ignores width, case, kana and whitespace differences", () => {
  assert.deepEqual(ids({ query: "がんだむ" }), [2]);
  assert.deepEqual(ids({ query: "ｶﾞﾝﾀﾞﾑ" }), [2]);
  assert.deepEqual(ids({ query: "あのガン" }), [2]);
  assert.deepEqual(ids({ query: "spy" }), [3]);
  assert.deepEqual(ids({ query: "該当なし" }), []);
  assert.deepEqual(ids({ query: " " }), [3, 2, 1]);
});

test("title search combines with the media filter", () => {
  assert.deepEqual(ids({ query: "の", mediaType: "TV" }), [1]);
});

test("sort order matches its label for every sort key", () => {
  assert.deepEqual(ids({ sortBy: "coins", sortOrder: "desc" }), [3, 2, 1]);
  assert.deepEqual(ids({ sortBy: "coins", sortOrder: "asc" }), [1, 2, 3]);
  assert.deepEqual(ids({ sortBy: "watchers", sortOrder: "desc" }), [1, 2, 3]);
  const titles = [anime(1, "ん", "TV", 0), anime(2, "あ", "TV", 0), anime(3, "か", "TV", 0)];
  const sortTitles = (sortOrder: "asc" | "desc") =>
    filterAndSortAnime(titles, [], { ...defaults, sortBy: "title", sortOrder }).map(({ title }) => title);
  assert.deepEqual(sortTitles("asc"), ["あ", "か", "ん"]);
  assert.deepEqual(sortTitles("desc"), ["ん", "か", "あ"]);
  assert.equal(getDefaultSortOrder("title"), "asc");
  assert.equal(getDefaultSortOrder("coins"), "desc");
});

test("works with other or unknown media appear under the other filter", () => {
  const media = (value: string) => toAnime({ annictId: 1, title: "t", media: value } as never)?.media;
  assert.equal(media("OTHER"), "OTHER");
  assert.equal(media("UNKNOWN"), "OTHER");
  assert.equal(media("MOVIE"), "MOVIE");
  assert.deepEqual(ids({ mediaType: "OTHER" }), [3]);
});
