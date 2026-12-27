"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { hasSupabaseAuthCookieInHeader } from "@/lib/supabase/cookies";
import { useState } from "react";
import { UserMenuClient } from "./user-menu-client";
import { getUserDisplayName } from "./vote-history-model";

interface MenuUserState {
  isLoggedIn: boolean;
  isAnonymous: boolean;
  displayName?: string;
  avatarUrl?: string;
}

const GUEST_USER_STATE: MenuUserState = {
  isLoggedIn: false,
  isAnonymous: true,
};

function toMenuUserState(
  user: {
    is_anonymous?: boolean;
    email?: string | null;
    user_metadata?: Record<string, unknown>;
  } | null,
): MenuUserState {
  if (!user) return GUEST_USER_STATE;
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === "string"
      ? user.user_metadata.avatar_url
      : undefined;
  return {
    isLoggedIn: true,
    isAnonymous: user.is_anonymous ?? true,
    displayName: getUserDisplayName(user),
    avatarUrl,
  };
}

export function UserMenu() {
  const [state, setState] = useState<MenuUserState>(GUEST_USER_STATE);

  // サーバー側で cookies() を読むと公開ページの静的生成・ISR が無効化されるため、
  // メニューを開いたときにクライアントでログイン状態を確認する
  const refreshUser = async () => {
    if (!hasSupabaseAuthCookieInHeader(document.cookie)) {
      setState(GUEST_USER_STATE);
      return;
    }
    const { data } = await createSupabaseBrowserClient().auth.getSession();
    setState(toMenuUserState(data.session?.user ?? null));
  };

  return (
    <UserMenuClient
      {...state}
      onOpenChange={(open) => {
        if (open) void refreshUser();
      }}
      onSignedOut={() => setState(GUEST_USER_STATE)}
    />
  );
}
