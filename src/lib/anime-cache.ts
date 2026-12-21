export interface TtlCacheOptions {
  maxEntries: number;
  ttlMs: number;
  now?: () => number;
}

export interface TtlCache<T> {
  getOrLoad(key: string, loader: () => Promise<T>): Promise<T>;
}

/**
 * プロセス内メモリで確定値のみを保持する上限付き TTL キャッシュ。
 * - 同時リクエストは in-flight Promise を共有して重複取得を防ぐ
 * - 例外 (一時的な通信エラー等) はキャッシュせず呼び出し元へ再送出する
 * - maxEntries 超過時は最も古いエントリを FIFO で破棄する
 */
export function createTtlCache<T>({
  maxEntries,
  ttlMs,
  now = Date.now,
}: TtlCacheOptions): TtlCache<T> {
  const entries = new Map<string, { value: T; expiresAt: number }>();
  const inFlight = new Map<string, Promise<T>>();

  return {
    async getOrLoad(key: string, loader: () => Promise<T>): Promise<T> {
      const currentTime = now();
      const cached = entries.get(key);
      if (cached) {
        if (cached.expiresAt > currentTime) {
          return cached.value;
        }
        entries.delete(key);
      }

      const pending = inFlight.get(key);
      if (pending) {
        return pending;
      }

      const promise = loader().then(
        (value) => {
          inFlight.delete(key);
          if (entries.has(key)) {
            entries.delete(key);
          } else if (entries.size >= maxEntries) {
            const oldestKey = entries.keys().next().value;
            if (oldestKey !== undefined) {
              entries.delete(oldestKey);
            }
          }
          entries.set(key, { value, expiresAt: now() + ttlMs });
          return value;
        },
        (error) => {
          inFlight.delete(key);
          throw error;
        },
      );

      inFlight.set(key, promise);
      return promise;
    },
  };
}
