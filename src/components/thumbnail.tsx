"use client";

import { PLACEHOLDER_IMAGE } from "@/lib/annict-works";
import { type ImgHTMLAttributes, useState } from "react";

type ThumbnailProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & {
  src: string;
  fallbackSrc?: string;
  alt: string;
};

/**
 * 画像の読み込みに失敗したら、fallbackSrc (プロキシ等) → プレースホルダ の順に切り替える。
 * 各候補は1回のみ試すためループしない。
 */
export function Thumbnail({ src, fallbackSrc, alt, ...props }: ThumbnailProps) {
  const candidates = [src, ...(fallbackSrc && fallbackSrc !== src ? [fallbackSrc] : []), PLACEHOLDER_IMAGE];
  const [failure, setFailure] = useState<{ src: string; stage: number }>({ src, stage: 0 });
  const stage = failure.src === src ? failure.stage : 0;
  const currentSrc = candidates[Math.min(stage, candidates.length - 1)] ?? PLACEHOLDER_IMAGE;

  const advance = () => {
    if (stage >= candidates.length - 1) return;
    setFailure({ src, stage: stage + 1 });
  };

  return (
    <img
      {...props}
      ref={(img) => {
        // ハイドレーション前に失敗した画像は onError が発火しないため、ここで検出する
        if (img?.complete && img.naturalWidth === 0 && currentSrc !== PLACEHOLDER_IMAGE) advance();
      }}
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={advance}
    />
  );
}
