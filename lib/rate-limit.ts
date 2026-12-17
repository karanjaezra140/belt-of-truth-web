import { LruCache } from "@/lib/dsa/lru";
import { shared } from "@/lib/shared";

// Fixed-window counter. Uses Upstash Redis when configured (needed only when
// several servers run at once); otherwise a bounded in-memory table.

const windows = shared(
  "rate-windows",
  () => new LruCache<{ count: number }>({ maxSize: 50_000, ttlMs: 60 * 60 * 1000 })
);

export async function allowRequest(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const bucket = `rl:${key}:${Math.floor(Date.now() / 1000 / windowSeconds)}`;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    try {
      const response = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify([
          ["INCR", bucket],
          ["EXPIRE", bucket, windowSeconds],
        ]),
        signal: AbortSignal.timeout(2000),
      });
      const [counter] = (await response.json()) as { result: number }[];
      return counter.result <= limit;
    } catch (error) {
      console.error("Rate limiter unavailable, using memory:", error);
    }
  }

  const entry = windows.get(bucket) ?? { count: 0 };
  entry.count++;
  windows.set(bucket, entry);
  return entry.count <= limit;
}

export function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown"
  );
}
