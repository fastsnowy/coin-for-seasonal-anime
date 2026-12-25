import { ImageResponse } from "next/og";
import { siteName } from "@/config/constant";
import { loadThumbnailDataUri } from "@/lib/anime-data";
import type { ShareSummary } from "./summary";

export const RESULT_IMAGE_SIZE = { width: 1200, height: 630 };

const MAX_ROWS = 6;
const THUMBNAIL = { width: 112, height: 63 };
const GOLD = "#eab308";
const FONT_FAMILY = "Noto Sans JP";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 700; style: "normal" };

/** Satori は日本語グリフを持たないため、描画する文字だけを含む Noto Sans JP を Google Fonts から取得する */
async function loadFonts(text: string): Promise<Font[]> {
  const cssUrl = new URL("https://fonts.googleapis.com/css2");
  cssUrl.searchParams.set("family", `${FONT_FAMILY}:wght@400;700`);
  cssUrl.searchParams.set("text", text);
  const css = await (await fetch(cssUrl, { signal: AbortSignal.timeout(5_000) })).text();
  const faces = [...css.matchAll(/font-weight:\s*(\d+);\s*src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype)'\)/g)];
  if (faces.length === 0) throw new Error("No font faces in Google Fonts response");
  return Promise.all(
    faces.map(async ([, weight, url]) => {
      const res = await fetch(url, { signal: AbortSignal.timeout(5_000) });
      if (!res.ok) throw new Error(`Font fetch failed: ${res.status}`);
      return { name: FONT_FAMILY, data: await res.arrayBuffer(), weight: Number(weight) as 400 | 700, style: "normal" as const };
    }),
  );
}

export async function renderResultImage({ seasonLabel, totalCoins, items }: ShareSummary): Promise<ImageResponse> {
  const rows = items.slice(0, MAX_ROWS);
  const rest = items.length - rows.length;
  const maxCoins = Math.max(1, ...rows.map((item) => item.coins));
  const restLabel = `ほか${rest}作品`;
  const [fonts, thumbnails] = await Promise.all([
    loadFonts(
      [seasonLabel, "0123456789枚のコインを賭けました…", siteName, restLabel, ...rows.map((item) => item.title)].join(""),
    ),
    Promise.all(rows.map((item) => loadThumbnailDataUri(item.image))),
  ]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: "64px",
        gap: "48px",
        backgroundColor: "#09090b",
        backgroundImage: "radial-gradient(circle at 0% 0%, rgba(234,179,8,0.18) 0%, rgba(234,179,8,0) 55%)",
        color: "#fafafa",
        fontFamily: FONT_FAMILY,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: "400px" }}>
        <div style={{ display: "flex", fontSize: 28, color: "#a1a1aa", fontWeight: 700 }}>{seasonLabel}</div>
        <div style={{ display: "flex", alignItems: "baseline", marginTop: "24px", color: GOLD, fontWeight: 700 }}>
          <span style={{ fontSize: totalCoins >= 10_000 ? 120 : 168, lineHeight: 1, letterSpacing: "-0.04em" }}>
            {totalCoins}
          </span>
          <span style={{ fontSize: 56, marginLeft: "8px" }}>枚</span>
        </div>
        <div style={{ display: "flex", fontSize: 38, fontWeight: 700, marginTop: "16px" }}>
          のコインを賭けました
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "14px", marginTop: "auto", fontSize: 32, fontWeight: 700 }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: GOLD,
              border: "5px solid #ca8a04",
            }}
          />
          {siteName}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: "12px" }}>
        {rows.map((item, index) => {
          const thumbnail = thumbnails[index];
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: 一度だけ描画する静的な画像で並び替えがないため
            <div key={`${index}-${item.title}`} style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              {thumbnail ? (
                // biome-ignore lint/performance/noImgElement: Satori で PNG に描画する要素
                <img src={thumbnail} alt="" {...THUMBNAIL} style={{ borderRadius: "8px", objectFit: "cover", backgroundColor: "#27272a" }} />
              ) : (
                <div
                  style={{
                    display: "flex",
                    width: `${THUMBNAIL.width}px`,
                    height: `${THUMBNAIL.height}px`,
                    borderRadius: "8px",
                    background: "#27272a",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#3f3f46" }} />
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: "12px" }}>
                  <span
                    style={{
                      flex: 1,
                      fontSize: 26,
                      fontWeight: 700,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.title}
                  </span>
                  <span style={{ fontSize: 26, fontWeight: 700, color: GOLD }}>{item.coins}枚</span>
                </div>
                <div style={{ display: "flex", height: "8px", borderRadius: "4px", background: "#27272a" }}>
                  <div
                    style={{
                      width: `${(item.coins / maxCoins) * 100}%`,
                      height: "100%",
                      borderRadius: "4px",
                      background: GOLD,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
        {rest > 0 && (
          <div style={{ display: "flex", marginLeft: `${THUMBNAIL.width + 16}px`, fontSize: 22, color: "#a1a1aa" }}>
            {restLabel}
          </div>
        )}
      </div>
    </div>,
    { ...RESULT_IMAGE_SIZE, fonts },
  );
}
