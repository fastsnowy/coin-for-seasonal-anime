import assert from "node:assert/strict";
import { test } from "node:test";
import { toSeasonLabel } from "../src/lib/seasons";
import { summarizeVotes } from "../src/app/api/og/results/summary";
import { buildThumbnailCandidates } from "../src/components/thumbnail";
import { PLACEHOLDER_IMAGE } from "../src/lib/annict-works";
import { MAX_IMAGE_BYTES, resolveExternalImageUrls, toImageSourceUrl, toRasterDataUri } from "../src/lib/og-image-proxy";
import { hasSupabaseAuthCookie } from "../src/lib/supabase/cookies";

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

test("external https images load directly with a signed proxy fallback while http uses the proxy directly", () => {
  assert.equal(MAX_IMAGE_BYTES, 2 * 1024 * 1024);

  const httpsResolved = resolveExternalImageUrls("https://official.example/ogp.jpg", "secret");
  assert.equal(httpsResolved.image, "https://official.example/ogp.jpg");
  assert.match(httpsResolved.imageFallback ?? "", /^\/api\/og-image\?u=https%3A%2F%2Fofficial\.example%2Fogp\.jpg&sig=/);

  const httpResolved = resolveExternalImageUrls("http://official.example/ogp.jpg", "secret");
  assert.match(httpResolved.image, /^\/api\/og-image\?u=http%3A%2F%2Fofficial\.example%2Fogp\.jpg&sig=/);
  assert.equal(httpResolved.imageFallback, undefined);
});

test("thumbnail candidates try each distinct URL at most once and end with placeholder", () => {
  assert.deepEqual(
    buildThumbnailCandidates("https://official.example/og.jpg", "/api/og-image?u=x&sig=y"),
    ["https://official.example/og.jpg", "/api/og-image?u=x&sig=y", PLACEHOLDER_IMAGE],
  );
  assert.deepEqual(
    buildThumbnailCandidates("/api/og-image?u=x&sig=y"),
    ["/api/og-image?u=x&sig=y", PLACEHOLDER_IMAGE],
  );
  assert.deepEqual(
    buildThumbnailCandidates("https://same.example/a.jpg", "https://same.example/a.jpg"),
    ["https://same.example/a.jpg", PLACEHOLDER_IMAGE],
  );
  assert.deepEqual(buildThumbnailCandidates(PLACEHOLDER_IMAGE), [PLACEHOLDER_IMAGE]);
});

test("Supabase auth cookie detection matches session tokens and ignores PKCE code verifiers", () => {
  assert.equal(hasSupabaseAuthCookie([]), false);
  assert.equal(hasSupabaseAuthCookie([{ name: "theme" }, { name: "sb-proj-auth-token-code-verifier" }]), false);
  assert.equal(hasSupabaseAuthCookie([{ name: "sb-proj-auth-token" }]), true);
  assert.equal(hasSupabaseAuthCookie([{ name: "sb-proj-auth-token.0" }, { name: "sb-proj-auth-token.1" }]), true);
});
