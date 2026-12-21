"use client";

import { PLACEHOLDER_IMAGE } from "@/lib/annict-works";
import { type ImgHTMLAttributes, useCallback, useState } from "react";

type ThumbnailProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & {
  src: string;
  fallbackSrc?: string;
  alt: string;
};

/** src → fallbackSrc → PLACEHOLDER_IMAGE の重複を除いた試行順リストを返す */
export function buildThumbnailCandidates(src: string, fallbackSrc?: string): string[] {
  const list: string[] = [];
  for (const candidate of [src, fallbackSrc, PLACEHOLDER_IMAGE]) {
    if (candidate && !list.includes(candidate)) {
      list.push(candidate);
    }
  }
  return list;
}

/**
 * 画像の読み込みに失敗したら、fallbackSrc (プロキシ等) → プレースホルダ の順に切り替える。
 * 各候補は1回のみ試すためループしない。
 */
export function Thumbnail({ src, fallbackSrc, alt, ...props }: ThumbnailProps) {
  const candidates = buildThumbnailCandidates(src, fallbackSrc);
  const maxStage = candidates.length - 1;
  const [failure, setFailure] = useState<{ src: string; stage: number }>({ src, stage: 0 });
  const stage = failure.src === src ? Math.min(failure.stage, maxStage) : 0;
  const currentSrc = candidates[stage] ?? PLACEHOLDER_IMAGE;

  const advanceFrom = useCallback(
    (failedStage: number) => {
      setFailure((prev) => {
        const currentStage = prev.src === src ? prev.stage : 0;
        if (currentStage !== failedStage || currentStage >= maxStage) return prev;
        return { src, stage: currentStage + 1 };
      });
    },
    [src, maxStage],
  );

  const handleHydrationRef = useCallback(
    (img: HTMLImageElement | null) => {
      // ハイドレーション前に初期 src が失敗していた場合、onError は発火済みのため stage 0 のみ検出して進める
      if (img?.complete && img.naturalWidth === 0 && src !== PLACEHOLDER_IMAGE) {
        advanceFrom(0);
      }
    },
    [src, advanceFrom],
  );

  return (
    // eslint-disable-next-line @next/next/no-img-element -- Vercel Image Optimization (/_next/image) を介さず直接配信するため
    <img
      {...props}
      ref={handleHydrationRef}
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => advanceFrom(stage)}
    />
  );
}
