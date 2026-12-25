"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { hasSupabaseAuthCookieInHeader } from "@/lib/supabase/cookies";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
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

const subscribeNoop = () => () => {};
const getClientHasAuthCookie = () =>
  hasSupabaseAuthCookieInHeader(document.cookie);
const getServerHasAuthCookie = () => false;

export function UserMenu() {
  const pathname = usePathname();
  const hasAuthCookie = useSyncExternalStore(
    subscribeNoop,
    getClientHasAuthCookie,
    getServerHasAuthCookie,
  );
  const [state, setState] = useState<MenuUserState>(GUEST_USER_STATE);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 画面遷移のたびにログイン状態を取得し直すため
  useEffect(() => {
    // サーバー側で cookies() を読むと公開ページの静的生成・ISR が無効化されるため、
    // 認証 Cookie が存在する場合のみクライアントからセッションを取得する。
    if (!hasAuthCookie) {
      return;
    }

    let cancelled = false;
    const supabase = createSupabaseBrowserClient();

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!cancelled) {
        setState(toMenuUserState(user));
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!cancelled) {
        setState(toMenuUserState(session?.user ?? null));
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [hasAuthCookie, pathname]);

  const activeState = hasAuthCookie ? state : GUEST_USER_STATE;

  return (
    <UserMenuClient
      isLoggedIn={activeState.isLoggedIn}
      isAnonymous={activeState.isAnonymous}
      displayName={activeState.displayName}
      avatarUrl={activeState.avatarUrl}
      onSignedOut={() => setState(GUEST_USER_STATE)}
    />
  );
}
