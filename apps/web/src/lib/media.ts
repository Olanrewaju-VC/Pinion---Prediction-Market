import "server-only";

/**
 * Pictures and headlines from outside sources. Only public search words (a team or player name) leave our servers.
 * Every call is cached, time-limited and never throws, so a slow source cannot break a page.
 *
 * Before launch: swap `getNews` for a licensed news API (Google's feed is for personal use only), and show
 * Wikimedia's required credit next to portraits. See SETUP_ACCOUNTS.md.
 */

const UA = "PinionApp/0.1 (prototype; contact via repository)";

export type Portrait = { url: string; page: string };
export type Headline = { title: string; source: string; url: string; at: number; image?: string };

const SPORT_HINT: Record<string, string> = {
  Tennis: "tennis",
  Football: "football team",
  Basketball: "basketball",
  Hockey: "ice hockey",
};

const clean = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** A photo of a person or team from Wikipedia. Rejects results whose page title does not contain the name. */
export async function getPortrait(name: string, sport?: string): Promise<Portrait | null> {
  try {
    const q = `${name} ${SPORT_HINT[sport ?? ""] ?? ""}`.trim();
    const url =
      "https://en.wikipedia.org/w/api.php?action=query&format=json&generator=search&gsrlimit=3&prop=pageimages&piprop=thumbnail&pithumbsize=480&redirects=1&gsrsearch=" +
      encodeURIComponent(q);
    const res = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 86_400 }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const json = (await res.json()) as { query?: { pages?: Record<string, { title: string; index: number; thumbnail?: { source: string } }> } };
    const pages = Object.values(json.query?.pages ?? {}).sort((a, b) => a.index - b.index);
    const last = clean(name).split(/\s+/).filter((t) => t.length > 2).at(-1) ?? clean(name);
    const hit = pages.find((p) => p.thumbnail && clean(p.title).includes(last));
    return hit?.thumbnail ? { url: hit.thumbnail.source, page: `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, "_"))}` } : null;
  } catch {
    return null;
  }
}

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** NewsAPI.org, used when NEWSAPI_KEY is set. The free developer plan is for local development only (it refuses requests from deployed servers), so any failure falls back to the Google feed. */
async function newsApi(query: string, limit: number): Promise<Headline[]> {
  const key = process.env.NEWSAPI_KEY;
  if (!key) return [];
  try {
    const url = `https://newsapi.org/v2/everything?language=en&sortBy=publishedAt&pageSize=${limit + 2}&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { "X-Api-Key": key, "User-Agent": UA }, next: { revalidate: 3600 }, signal: AbortSignal.timeout(3500) });
    if (!res.ok) return [];
    const json = (await res.json()) as { articles?: Array<{ title?: string; url?: string; urlToImage?: string | null; publishedAt?: string; source?: { name?: string } }> };
    return (json.articles ?? [])
      .filter((a) => a.title && a.url && a.title !== "[Removed]")
      .slice(0, limit)
      .map((a) => ({ title: a.title!, source: a.source?.name ?? "", url: a.url!, at: a.publishedAt ? Date.parse(a.publishedAt) : 0, image: a.urlToImage?.startsWith("https://") ? a.urlToImage : undefined }));
  } catch {
    return [];
  }
}

/** Recent headlines about a topic. Titles and links only; we never copy article text. */
export async function getNews(query: string, limit = 4): Promise<Headline[]> {
  const fromApi = await newsApi(query, limit);
  if (fromApi.length > 0) return fromApi;
  try {
    const url = `https://news.google.com/rss/search?hl=en-NG&gl=NG&ceid=NG:en&q=${encodeURIComponent(query + " when:7d")}`;
    const res = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 1800 }, signal: AbortSignal.timeout(3500) });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.split("<item>").slice(1, limit + 3);
    const out: Headline[] = [];
    for (const it of items) {
      const title = decode(it.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
      const link = decode(it.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "");
      const date = it.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1];
      const source = decode(it.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? "");
      if (!title || !link) continue;
      out.push({ title: source && title.endsWith(` - ${source}`) ? title.slice(0, -(source.length + 3)) : title, source, url: link, at: date ? Date.parse(date) : 0 });
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}

/** A word that keeps news about a name on topic (so "France" means the football team, not the country). */
export const newsTopic = (name: string, sport?: string) => `"${name}" ${{ Tennis: "tennis", Football: "football", Basketball: "basketball", Hockey: "hockey" }[sport ?? ""] ?? "sport"}`;

/** "Away @ Home" becomes the two names. Single-name events return one. */
export const participants = (eventName: string) => eventName.split(" @ ").map((s) => s.trim()).filter(Boolean).slice(0, 2);
