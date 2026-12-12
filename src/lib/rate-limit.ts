const LIMIT = 5;
const WINDOW_SECONDS = 600;
const seen = new Map<string, number[]>();

/** Counts in this server's memory. Enough on its own for a small site; Upstash counts across all servers. */
function tooManyHere(id: string) {
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  const recent = (seen.get(id) ?? []).filter((t) => now - t < WINDOW_SECONDS * 1000);
  seen.set(id, [...recent, now].slice(-LIMIT - 1));
  return recent.length >= LIMIT;
}

export async function tooMany(id: string) {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;
  if (!url || !token) return tooManyHere(id);
  try {
    const key = `lead:${id}`;
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, WINDOW_SECONDS, "NX"]]),
      signal: AbortSignal.timeout(3000),
    });
    const [count] = (await res.json()) as { result?: number }[];
    if (typeof count?.result !== "number") throw new Error(`Upstash answered ${res.status}`);
    return count.result > LIMIT;
  } catch (error) {
    console.error("Upstash failed:", error);
    return tooManyHere(id);
  }
}
