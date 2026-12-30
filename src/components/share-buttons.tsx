"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { Copy, ImageDown, Share } from "lucide-react";
import { toast } from "sonner";
import { useSyncExternalStore } from "react";

type ShareButtonsProps = {
  shareText: string;
  imageUrl: string;
};

const subscribe = () => () => {};
const emptyString = () => "";

export function ShareButtons({ shareText, imageUrl }: ShareButtonsProps) {
  const url = useSyncExternalStore(subscribe, () => window.location.href, emptyString);
  const canShare = useSyncExternalStore(subscribe, () => typeof navigator.share === "function", () => false);
  const text = `${shareText}\n${url}`;

  const handleNativeShare = async () => {
    try {
      await navigator.share({ text });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("共有に失敗しました");
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("URLをコピーしました");
    } catch {
      toast.error("コピーに失敗しました");
    }
  };

  const twitterUrl = new URL("https://twitter.com/intent/tweet");
  twitterUrl.searchParams.set("text", text);

  return (
    <div className="flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
      {canShare && (
        <Button
          variant="default"
          className="w-full sm:w-auto"
          onClick={handleNativeShare}
        >
          <Share className="size-4" aria-hidden="true" />
          シェアする
        </Button>
      )}
      <Button
        variant={canShare ? "outline" : "default"}
        className="w-full sm:w-auto"
        asChild
      >
        <a
          href={twitterUrl.toString()}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon
            icon="fa6-brands:x-twitter"
            aria-hidden="true"
            className="size-4"
          />
          Xでシェア
        </a>
      </Button>
      <Button
        variant="outline"
        className="w-full sm:w-auto"
        onClick={handleCopyUrl}
      >
        <Copy className="size-4" aria-hidden="true" />
        URLをコピー
      </Button>
      <Button variant="outline" className="w-full sm:w-auto" asChild>
        <a href={imageUrl} download="anicoy-result.png">
          <ImageDown className="size-4" aria-hidden="true" />
          画像を保存
        </a>
      </Button>
    </div>
  );
}
