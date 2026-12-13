import assert from "node:assert/strict";
import { test } from "node:test";
import { toSeasonLabel } from "../src/lib/seasons";
import { summarizeVotes } from "../src/app/api/og/results/summary";
import { toImageSourceUrl, toRasterDataUri } from "../src/lib/og-image-proxy";

test("season ids become readable labels", () => {
  assert.equal(toSeasonLabel("2027-winter"), "2027年冬アニメ");
  assert.equal(toSeasonLabel("2026-autumn"), "2026年秋アニメ");
  for (const value of ["2026-fall", "", null, undefined]) {
    assert.equal(toSeasonLabel(value), "アニメ");
  }
});

test("share summary lists voted works by coins and totals every vote", () => {
  const summary = summarizeVotes(
    [
      { annict_id: 1, coin_value: 10 },
      { annict_id: 2, coin_value: 30 },
      { annict_id: 3, coin_value: 5 },
      { annict_id: null, coin_value: 2 },
    ],
    [
      { id: 1, title: "作品A", image: "https://example.com/a.jpg" },
      { id: 2, title: "作品B", image: "/placeholder.svg?w=300" },
    ],
  );
  assert.equal(summary.totalCoins, 47);
  assert.deepEqual(summary.items, [
    { title: "作品B", coins: 30, image: "/placeholder.svg?w=300" },
    { title: "作品A", coins: 10, image: "https://example.com/a.jpg" },
  ]);
});

test("thumbnails are fetched from the original image URL and never from the placeholder", () => {
  assert.equal(toImageSourceUrl("https://cdn.example/a.jpg"), "https://cdn.example/a.jpg");
  assert.equal(
    toImageSourceUrl(`/api/og-image?u=${encodeURIComponent("https://site.example/og.png?x=1&y=2")}&sig=abc`),
    "https://site.example/og.png?x=1&y=2",
  );
  for (const image of ["/placeholder.svg?w=300", "javascript:alert(1)", "/api/og-image?sig=abc"]) {
    assert.equal(toImageSourceUrl(image), undefined);
  }
});

test("only PNG and JPEG bytes become thumbnails", () => {
  assert.match(toRasterDataUri(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d])) ?? "", /^data:image\/png;base64,/);
  assert.match(toRasterDataUri(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])) ?? "", /^data:image\/jpeg;base64,/);
  const webp = new TextEncoder().encode("RIFF....WEBPVP8 ");
  const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>");
  for (const bytes of [webp, svg, new Uint8Array()]) {
    assert.equal(toRasterDataUri(bytes), undefined);
  }
});
