"use client";

import { Button } from "@/components/ui/button";
import { Copy, ImageDown, Share, Twitter } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useState, useSyncExternalStore } from "react";

type ShareButtonsProps = {
  shareText: string;
  imageUrl: string;
};

const subscribe = () => () => {};
const emptyString = () => "";

export function ShareButtons({ shareText, imageUrl }: ShareButtonsProps) {
  const url = useSyncExternalStore(subscribe, () => window.location.href, emptyString);
  const canShare = useSyncExternalStore(subscribe, () => typeof navigator.share === "function", () => false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  // iOS Safari はクリック後に await を挟むと share() を拒否するため、画像は先に取得しておく
  useEffect(() => {
    const controller = new AbortController();
    fetch(imageUrl, { signal: controller.signal })
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(`status ${res.status}`))))
      .then((blob) => setImageFile(new File([blob], "anicoy-result.png", { type: blob.type || "image/png" })))
      .catch(() => undefined);
    return () => controller.abort();
  }, [imageUrl]);

  const canShareImage = imageFile !== null && canShare && navigator.canShare?.({ files: [imageFile] }) === true;

  const handleImage = async () => {
    if (!imageFile) return;
    if (canShareImage) {
      try {
        await navigator.share({ files: [imageFile], text: `${shareText}${url}` });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        toast.error("共有に失敗しました");
      }
      return;
    }
    const href = URL.createObjectURL(imageFile);
    const link = document.createElement("a");
    link.href = href;
    link.download = imageFile.name;
    link.click();
    URL.revokeObjectURL(href);
    toast.success("画像を保存しました。Xの投稿画面で添付できます");
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        text: shareText,
        url,
      });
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
  twitterUrl.searchParams.set("text", shareText);
  twitterUrl.searchParams.set("url", url);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
      {canShare && (
        <Button
          variant="default"
          className="w-full sm:w-auto gap-2"
          onClick={handleNativeShare}
        >
          <Share className="w-4 h-4" />
          シェアする
        </Button>
      )}
      <Button
        variant={canShare ? "outline" : "default"}
        className={`w-full sm:w-auto gap-2 ${!canShare ? "bg-[#000000] hover:bg-[#000000]/90 text-white" : ""}`}
        asChild
      >
        <a
          href={twitterUrl.toString()}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Twitter className="w-4 h-4 fill-current" />
          Xでシェア
        </a>
      </Button>
      <Button
        variant="outline"
        className="w-full sm:w-auto gap-2"
        onClick={handleCopyUrl}
      >
        <Copy className="w-4 h-4" />
        URLをコピー
      </Button>
      <Button
        variant="outline"
        className="w-full sm:w-auto gap-2"
        onClick={handleImage}
        disabled={!imageFile}
      >
        <ImageDown className="w-4 h-4" />
        {canShareImage ? "画像でシェア" : "画像を保存"}
      </Button>
    </div>
  );
}
