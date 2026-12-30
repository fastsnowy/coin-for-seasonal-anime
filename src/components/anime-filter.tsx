"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { MediaType, SortOrder, SortType } from "@/lib/anime-list";
import { cn } from "@/lib/utils";
import {
  ArrowDown,
  ArrowUp,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";

interface AnimeFilterProps {
  mediaType: MediaType;
  sortBy: SortType;
  sortOrder: SortOrder;
  onMediaTypeChange: (value: MediaType) => void;
  onSortChange: (value: SortType) => void;
  onSortOrderChange: (value: SortOrder) => void;
  activeFilterCount: number;
}

const mediaTypes = [
  { value: "all", label: "すべて" },
  { value: "TV", label: "TV" },
  { value: "OVA", label: "OVA" },
  { value: "MOVIE", label: "映画" },
  { value: "WEB", label: "WEB" },
  { value: "OTHER", label: "他" },
];

const sortOptions = [
  { value: "coins", label: "コイン数" },
  { value: "watchers", label: "視聴者数" },
  { value: "title", label: "タイトル" },
];

export function AnimeFilter({
  mediaType,
  sortBy,
  sortOrder,
  onMediaTypeChange,
  onSortChange,
  onSortOrderChange,
  activeFilterCount,
}: AnimeFilterProps) {
  const resetFilters = () => {
    onMediaTypeChange("all");
    onSortChange("coins");
  };

  return (
    <div className="flex items-center gap-2">
      {/* Desktop */}
      <div className="hidden items-center gap-2 md:flex">
        <Select value={mediaType} onValueChange={onMediaTypeChange}>
          <SelectTrigger
            size="sm"
            className="w-32 text-xs"
            aria-label="メディアで絞り込み"
          >
            <SelectValue placeholder="メディア" />
          </SelectTrigger>
          <SelectContent>
            {mediaTypes.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={onSortChange}>
          <SelectTrigger
            size="sm"
            className="w-32 text-xs"
            aria-label="並び順"
          >
            <SelectValue placeholder="並び順" />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => onSortOrderChange(sortOrder === "desc" ? "asc" : "desc")}
          aria-label={sortOrder === "desc" ? "昇順に切り替える" : "降順に切り替える"}
        >
          {sortOrder === "desc" ? (
            <ArrowDown className="size-4" aria-hidden="true" />
          ) : (
            <ArrowUp className="size-4" aria-hidden="true" />
          )}
        </Button>

        {activeFilterCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={resetFilters}
            aria-label="フィルターをリセット"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {/* Mobile */}
      <Sheet>
        <SheetTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs md:hidden"
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            フィルター
            {activeFilterCount > 0 && (
              <Badge
                variant="default"
                className="min-w-5 rounded-full px-1 py-0 text-xs tabular-nums"
              >
                {activeFilterCount}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>フィルター</SheetTitle>
            <SheetDescription>表示条件を変更します</SheetDescription>
          </SheetHeader>
          <div className="space-y-6 px-4 pb-4">
            <fieldset>
              <legend className="mb-2 text-xs font-medium text-muted-foreground">
                メディア
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {mediaTypes.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={mediaType === t.value}
                    onClick={() => onMediaTypeChange(t.value as MediaType)}
                    className={cn(
                      "h-11 rounded-md text-sm font-medium transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      mediaType === t.value
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div>
              <Label
                htmlFor="mobile-sort-select"
                className="mb-2 text-xs font-medium text-muted-foreground"
              >
                並び順
              </Label>
              <Select value={sortBy} onValueChange={onSortChange}>
                <SelectTrigger id="mobile-sort-select" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sortOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <fieldset>
              <legend className="mb-2 text-xs font-medium text-muted-foreground">
                順序
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {(["desc", "asc"] as const).map((order) => (
                  <button
                    key={order}
                    type="button"
                    aria-pressed={sortOrder === order}
                    onClick={() => onSortOrderChange(order)}
                    className={cn(
                      "flex h-11 items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      sortOrder === order
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {order === "desc" ? (
                      <ArrowDown className="size-4" aria-hidden="true" />
                    ) : (
                      <ArrowUp className="size-4" aria-hidden="true" />
                    )}
                    {order === "desc" ? "降順" : "昇順"}
                  </button>
                ))}
              </div>
            </fieldset>

            {activeFilterCount > 0 && (
              <Button variant="outline" onClick={resetFilters} className="w-full">
                フィルターをリセット
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
