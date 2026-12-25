import { z } from "zod";

const sessionSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
});

const SESSION_COOKIE_VALUE = /^base64-([A-Za-z0-9_-]+)$/;

/** @supabase/ssr がセッション Cookie に保存する値からトークンを取り出す */
export function parseSessionCookieValue(value: unknown) {
  const encoded = typeof value === "string" ? SESSION_COOKIE_VALUE.exec(value)?.[1] : undefined;
  if (!encoded) return undefined;
  try {
    return sessionSchema.safeParse(JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"))).data;
  } catch {
    return undefined;
  }
}
