import { createHmac, timingSafeEqual } from "node:crypto";
import { toSafeHttpUrl } from "./safe-url";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// SVG はスクリプトを含められるため許可しない
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

/** 画像URLへの HMAC-SHA256 署名 (base64url)。署名付きURLのみプロキシが応答する (オープンプロキシ化の防止) */
export function signImageUrl(imageUrl: string, secret: string): string {
  return createHmac("sha256", secret).update(imageUrl).digest("base64url");
}

export function verifyImageSignature(imageUrl: string, sig: string | null, secret: string): boolean {
  if (!sig) return false;
  const expected = Buffer.from(signImageUrl(imageUrl, secret));
  const actual = Buffer.from(sig);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** プロキシ経由の同一オリジン画像URL (Annict 以外のホストの画像は混在コンテンツ回避にも使う) (外部サイトの CORP: same-origin を回避するため) */
export function ogImageProxyPath(imageUrl: string, secret: string): string {
  return `/api/og-image?u=${encodeURIComponent(imageUrl)}&sig=${signImageUrl(imageUrl, secret)}`;
}

/**
 * Annict 以外の外部画像URLについて、表示用URLとフォールバック用プロキシURLを決定する。
 * - https:// はまず直接読み込み、CORP 等で失敗したときのみプロキシへフォールバックする
 * - http:// は混在コンテンツ回避のため最初からプロキシ経由にする
 */
export function resolveExternalImageUrls(
  imageUrl: string,
  secret: string,
): { image: string; imageFallback?: string } {
  const proxyUrl = ogImageProxyPath(imageUrl, secret);
  if (imageUrl.startsWith("https://")) {
    return { image: imageUrl, imageFallback: proxyUrl };
  }
  return { image: proxyUrl, imageFallback: undefined };
}

const PROXY_PATH_PREFIX = "/api/og-image?";

/** 作品画像の取得元URL。プロキシのパスは署名済みの元URLに戻し、プレースホルダ (相対パス) は画像なしとする */
export function toImageSourceUrl(image: string): string | undefined {
  const raw = image.startsWith(PROXY_PATH_PREFIX)
    ? new URLSearchParams(image.slice(PROXY_PATH_PREFIX.length)).get("u")
    : image;
  return toSafeHttpUrl(raw);
}

/** 画像描画で扱える PNG / JPEG だけを中身のバイト列で判定し、data URI にする (Content-Type は信用しない) */
export function toRasterDataUri(bytes: Uint8Array): string | undefined {
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isPng && !isJpeg) return undefined;
  return `data:image/${isPng ? "png" : "jpeg"};base64,${Buffer.from(bytes).toString("base64")}`;
}

/** Annict 自身の画像ホスト (CORP 制限がなくそのまま表示できる)。`annict.com.evil.com` のような類似ホストは含まない */
export function isAnnictImageUrl(imageUrl: string): boolean {
  try {
    const url = new URL(imageUrl);
    return url.protocol === "https:" && (url.hostname === "annict.com" || url.hostname.endsWith(".annict.com"));
  } catch {
    return false;
  }
}

/** 配信してよい画像の Content-Type か。パラメータは無視し、正規化した type を返す */
export function toAllowedImageType(contentType: string | null): string | undefined {
  const type = contentType?.split(";")[0].trim().toLowerCase();
  return type && ALLOWED_IMAGE_TYPES.has(type) ? type : undefined;
}

/** Content-Length 宣言が上限を超えているか */
export function exceedsImageLimit(contentLength: string | null): boolean {
  if (contentLength === null) return false;
  const n = Number(contentLength);
  return Number.isFinite(n) && n > MAX_IMAGE_BYTES;
}
