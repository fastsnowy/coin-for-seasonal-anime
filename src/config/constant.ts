export const siteName = "Anicoy";
export const siteDescription =
  "気になるアニメに「コイン」を賭けて期待度を表そう！";
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

/** 移行前のドメイン。セッションの引き継ぎ元としてのみ許可する */
export const legacyOrigin = "https://coin-for-seasonal-anime.vercel.app";
