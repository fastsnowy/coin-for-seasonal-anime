"use client";

import { Button } from "@/components/ui/button";
import { Copy, ImageDown, Share, Twitter } from "lucide-react";
import { toast } from "sonner";
import { type MouseEvent, useEffect, useState, useSyncExternalStore } from "react";

type ShareButtonsProps = {
  shareText: string;
  imageUrl: string;
};

const subscribe = () => () => {};
const emptyString = () => "";

const isAbort = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

export function ShareButtons({ shareText, imageUrl }: ShareButtonsProps) {
  const url = useSyncExternalStore(subscribe, () => window.location.href, emptyString);
  const canShare = useSyncExternalStore(subscribe, () => typeof navigator.share === "function", () => false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const text = `${shareText}\n${url}`;

  // iOS Safari はクリック後に await を挟むと share() を拒否するため、画像は先に取得しておく
  useEffect(() => {
    const controller = new AbortController();
    fetch(imageUrl, { signal: controller.signal })
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(`status ${res.status}`))))
      .then((blob) => setImageFile(new File([blob], "anicoy-result.png", { type: blob.type || "image/png" })))
      .catch(() => undefined);
    return () => controller.abort();
  }, [imageUrl]);

  const files = imageFile ? [imageFile] : [];
  const canShareFiles = canShare && files.length > 0 && navigator.canShare?.({ files }) === true;

  const share = async () => {
    try {
      await navigator.share(canShareFiles ? { files, text } : { text });
    } catch (error) {
      if (!isAbort(error)) toast.error("共有に失敗しました");
    }
  };

  // X の投稿URLは画像を添付できないため、ファイル共有できない環境では画像をクリップボードに入れて貼り付けてもらう
  const handleX = (event: MouseEvent<HTMLAnchorElement>) => {
    if (canShareFiles) {
      event.preventDefault();
      void share();
      return;
    }
    if (!imageFile || typeof ClipboardItem === "undefined") return;
    navigator.clipboard
      .write([new ClipboardItem({ [imageFile.type]: imageFile })])
      .then(() => toast.success("画像をコピーしました。投稿画面に貼り付けると添付できます"))
      .catch(() => undefined);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("URLをコピーしました");
    } catch {
      toast.error("コピーに失敗しました");
    }
  };

  const handleSaveImage = () => {
    if (!imageFile) return;
    const href = URL.createObjectURL(imageFile);
    const link = document.createElement("a");
    link.href = href;
    link.download = imageFile.name;
    link.click();
    URL.revokeObjectURL(href);
  };

  const twitterUrl = new URL("https://twitter.com/intent/tweet");
  twitterUrl.searchParams.set("text", text);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
      {canShare && (
        <Button
          variant="default"
          className="w-full sm:w-auto gap-2"
          onClick={share}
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
          onClick={handleX}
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
        onClick={handleSaveImage}
        disabled={!imageFile}
      >
        <ImageDown className="w-4 h-4" />
        画像を保存
      </Button>
    </div>
  );
}
