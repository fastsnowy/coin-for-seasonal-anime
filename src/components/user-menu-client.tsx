"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-actions";
import { History, Link2, LogIn, LogOut, Shield, User } from "lucide-react";
import Link from "next/link";

interface UserMenuClientProps {
  isLoggedIn: boolean;
  isAnonymous: boolean;
  displayName?: string;
  avatarUrl?: string;
  onOpenChange?: (open: boolean) => void;
  onSignedOut?: () => void;
}

export function UserMenuClient({
  isLoggedIn,
  isAnonymous,
  displayName,
  avatarUrl,
  onOpenChange,
  onSignedOut,
}: UserMenuClientProps) {
  return (
    <DropdownMenu onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="ユーザーメニュー">
          <User aria-hidden="true" className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {isLoggedIn && !isAnonymous ? (
          <>
            <DropdownMenuLabel className="font-normal">
              <div className="flex items-center gap-2">
                {avatarUrl && (
                  // biome-ignore lint/performance/noImgElement: 外部アバター画像を 画像最適化 を介さず直接表示するため
                  <img
                    src={avatarUrl}
                    alt=""
                    className="size-6 shrink-0 rounded-full object-cover ring-1 ring-border"
                  />
                )}
                <p className="truncate text-xs font-medium text-foreground">
                  {displayName}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        ) : (
          <>
            <DropdownMenuLabel className="font-normal">
              <p className="text-xs text-muted-foreground">ゲストユーザー</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        )}

        {isLoggedIn && !isAnonymous && (
          <DropdownMenuItem asChild>
            <Link href="/mypage" prefetch={false} className="cursor-pointer">
              <User aria-hidden="true" className="size-4" />
              マイページ
            </Link>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem asChild>
          <Link href="/my-votes" prefetch={false} className="cursor-pointer">
            <History aria-hidden="true" className="size-4" />
            投票履歴
          </Link>
        </DropdownMenuItem>

        {!isLoggedIn || isAnonymous ? (
          <>
            {isLoggedIn && isAnonymous && (
              <DropdownMenuItem asChild>
                <Link href="/link" prefetch={false} className="cursor-pointer">
                  <Link2 aria-hidden="true" className="size-4" />
                  Annictアカウント連携
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link href="/login" prefetch={false} className="cursor-pointer">
                <LogIn aria-hidden="true" className="size-4" />
                ログイン
              </Link>
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem
            onClick={async () => {
              onSignedOut?.();
              await signOut();
            }}
            className="cursor-pointer"
          >
            <LogOut aria-hidden="true" className="size-4" />
            ログアウト
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href="/privacy" className="cursor-pointer">
            <Shield aria-hidden="true" className="size-4" />
            プライバシーポリシー
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
