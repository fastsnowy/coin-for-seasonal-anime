import "server-only";

import { unstable_cache } from "next/cache";
import { GET_ANIME_DETAILS, GET_ANIME_DETAILS_BY_IDS } from "@/gql";
import { createTtlCache } from "./anime-cache";
import { type Anime, PLACEHOLDER_IMAGE, toAnimeList } from "./annict-works";
import { fetchOgImageUrl, fetchPublic, readBodyWithLimit } from "./og-image";
import { isAnnictImageUrl, resolveExternalImageUrls, toImageSourceUrl, toRasterDataUri } from "./og-image-proxy";
import { getOgImageProxySecret } from "./og-image-secret";

export type { Anime } from "./annict-works";

const ANNICT_GRAPHQL_URL = "https://api.annict.com/graphql";
const ANNICT_TIMEOUT_MS = 10_000;
const ANNICT_MEM_CACHE_TTL_MS = 60 * 60 * 1_000;

const annictWorksCache = createTtlCache<Anime[]>({
  maxEntries: 100,
  ttlMs: ANNICT_MEM_CACHE_TTL_MS,
});

async function fetchAnnictWorks(body: { query: string }): Promise<Anime[]> {
  const token = process.env.ANNICT_TOKEN;
  if (!token) {
    throw new Error("ANNICT_TOKEN is not configured");
  }

  const normalizedWorks = await annictWorksCache.getOrLoad(body.query, async () => {
    const res = await fetch(ANNICT_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      // トークン付きリクエストが別ホストへ転送されないようにする
      redirect: "error",
      signal: AbortSignal.timeout(ANNICT_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch Annict data: ${res.status}`);
    }

    const json = (await res.json()) as {
      data?: { searchWorks?: { nodes?: unknown } };
    };
    return toAnimeList(json.data?.searchWorks?.nodes);
  });

  return withOfficialSiteImages(normalizedWorks);
}

const OGP_FETCH_CONCURRENCY = 8;
const OGP_CACHE_SECONDS = 60 * 60 * 24;

// undici の fetch は Next の fetch キャッシュを通らないため、確定した結果のみ Data Cache に保存する (null = OGP なし。一時的な失敗は throw されるので保存されない)
const getCachedOgImageUrl = unstable_cache(
  async (siteUrl: string) => (await fetchOgImageUrl(siteUrl)) ?? null,
  ["og-image-url"],
  { revalidate: OGP_CACHE_SECONDS },
);

// Data Cache (unstable_cache) への往復自体も Vercel Fast Origin Transfer に計上されるため、
// ウォームインスタンス内ではインメモリ TTL キャッシュから即座に返す。
const ogImageMemoryCache = createTtlCache<string | null>({
  maxEntries: 500,
  ttlMs: OGP_CACHE_SECONDS * 1_000,
});

function withExternalImageFallback(anime: Anime, imageUrl: string, secret: string): Anime {
  return { ...anime, ...resolveExternalImageUrls(imageUrl, secret) };
}

/**
 * 画像URLを整える。
 * - Annict に画像が無い作品は公式サイトの OGP 画像で補完する
 * - Annict 以外の https:// 画像はまず直接表示し、CORP 等で失敗したときだけ
 *   署名付きの同一オリジンプロキシ (imageFallback) へ切り替える
 * - http:// 画像は混在コンテンツ回避のため最初からプロキシ経由にする
 */
async function withOfficialSiteImages(animes: Anime[]): Promise<Anime[]> {
  const secret = getOgImageProxySecret();
  const result = animes.map((anime) =>
    anime.image !== PLACEHOLDER_IMAGE && !isAnnictImageUrl(anime.image)
      ? withExternalImageFallback(anime, anime.image, secret)
      : anime,
  );
  const targets = result.flatMap((anime, index) =>
    anime.image === PLACEHOLDER_IMAGE && anime.officialSiteUrl ? [index] : [],
  );
  let cursor = 0;
  const worker = async () => {
    while (cursor < targets.length) {
      const index = targets[cursor++];
      // 一時的な失敗 (throw) はキャッシュされず、この作品はプレースホルダのままにする
      const siteUrl = result[index].officialSiteUrl as string;
      const image = await ogImageMemoryCache
        .getOrLoad(siteUrl, () => getCachedOgImageUrl(siteUrl))
        .catch(() => null);
      if (image) result[index] = withExternalImageFallback(result[index], image, secret);
    }
  };
  await Promise.all(Array.from({ length: Math.min(OGP_FETCH_CONCURRENCY, targets.length) }, worker));
  return result;
}

// 指定された年と季節のアニメを取得する関数
export function getAnimeByYearAndSeason(
  year: number,
  season: string,
): Promise<Anime[]> {
  return fetchAnnictWorks(GET_ANIME_DETAILS(`${year}-${season}`));
}

export function getAnimeByIds(annictIds: number[]): Promise<Anime[]> {
  return fetchAnnictWorks(GET_ANIME_DETAILS_BY_IDS(annictIds));
}

const ANNICT_IDS_CHUNK_SIZE = 200;

/** 複数の作品IDをチャンク分割して取得し、IDをキーとするマップで返す */
export async function getAnimeMapByIds(
  annictIds: number[],
): Promise<Record<number, Anime>> {
  const uniqueIds = Array.from(
    new Set(
      annictIds.filter(
        (id) => Number.isSafeInteger(id) && id > 0 && id <= 2147483647,
      ),
    ),
  );
  if (uniqueIds.length === 0) return {};

  const chunks: number[][] = [];
  for (let i = 0; i < uniqueIds.length; i += ANNICT_IDS_CHUNK_SIZE) {
    chunks.push(uniqueIds.slice(i, i + ANNICT_IDS_CHUNK_SIZE));
  }

  const results = await Promise.all(
    chunks.map(async (chunk) => {
      try {
        return await getAnimeByIds(chunk);
      } catch (error) {
        console.error("Failed to fetch anime chunk", error);
        return [] as Anime[];
      }
    }),
  );

  const map: Record<number, Anime> = {};
  for (const animeList of results) {
    for (const anime of animeList) {
      map[anime.id] = anime;
    }
  }
  return map;
}

const THUMBNAIL_TIMEOUT_MS = 3_000;
const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;

/** 作品画像を共有画像に埋め込む data URI で返す。取得できない・PNG/JPEG でない・時間切れなら undefined */
export async function loadThumbnailDataUri(image: string): Promise<string | undefined> {
  const source = toImageSourceUrl(image);
  if (!source) return undefined;
  try {
    const fetched = await fetchPublic(new URL(source), "image/jpeg,image/png;q=0.9", {
      signal: AbortSignal.timeout(THUMBNAIL_TIMEOUT_MS),
    });
    if (!fetched?.res.ok) {
      await fetched?.res.body?.cancel().catch(() => undefined);
      return undefined;
    }
    const body = await readBodyWithLimit(fetched.res, MAX_THUMBNAIL_BYTES, true);
    return body ? toRasterDataUri(body) : undefined;
  } catch {
    return undefined;
  }
}
