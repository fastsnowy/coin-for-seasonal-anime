"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { VoteDeleteDialog } from "./vote-delete";

export function VoteCardActions({
  createdId,
  season,
  seasonLabel,
}: {
  createdId: string;
  season: string;
  seasonLabel?: string;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={seasonLabel ? `${seasonLabel}の投票メニュー` : "投票メニュー"}
            className="text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/seasons/${season}`} prefetch={false} className="cursor-pointer">
              <Pencil className="size-4" aria-hidden="true" />
              編集
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            className="cursor-pointer"
            onSelect={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            削除
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <VoteDeleteDialog
        id={createdId}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
}
