import "server-only";

/**
 * Pictures and headlines from outside sources. Only public search words (a team or player name) leave our servers.
 * Every call is cached, time-limited and never throws, so a slow source cannot break a page.
 *
 * Before launch: swap `getNews` for a licensed news API (Google's feed is for personal use only), and show
 * Wikimedia's required credit next to portraits. See SETUP_ACCOUNTS.md.
 */

const UA = "PinionApp/0.1 (prototype; contact via repository)";

export type Portrait = { url: string; page: string; /** badge = a logo or crest, shown whole instead of cropped */ kind?: "photo" | "badge" };
export type Headline = { title: string; source: string; url: string; at: number; image?: string };

const SPORT_HINT: Record<string, string> = {
  Tennis: "tennis",
  Football: "football team",
  Basketball: "basketball",
  Hockey: "ice hockey",
};

const clean = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const SDB = "https://www.thesportsdb.com/api/v1/json/123"; // TheSportsDB public test key; a paid key lifts its limits
const TEAM_SPORTS = new Set(["Football", "Hockey", "Basketball", "Baseball"]);

/** Team badges and player photos from TheSportsDB. Names must match closely. */
async function sportsDbImage(name: string, sport?: string): Promise<Portrait | null> {
  const get = async (path: string) => {
    const res = await fetch(`${SDB}/${path}`, { headers: { "User-Agent": UA }, next: { revalidate: 86_400 }, signal: AbortSignal.timeout(3000) });
    return res.ok ? ((await res.json()) as Record<string, Array<Record<string, string | null>> | null>) : {};
  };
  const same = (a?: string | null) => !!a && clean(a) === clean(name);
  try {
    const order = TEAM_SPORTS.has(sport ?? "") ? ["team", "player"] : ["player", "team"];
    for (const kind of order) {
      if (kind === "team") {
        const teams = (await get(`searchteams.php?t=${encodeURIComponent(name)}`)).teams ?? [];
        // Exact name first. Short names ("Stanford") may match one team of this sport by its start ("Stanford Cardinal"), but never when it is ambiguous.
        const sameSport = teams.filter((x) => x.strSport && sport && clean(x.strSport).includes(clean(sport).split(" ")[0]!) && clean(x.strTeam ?? "").startsWith(clean(name) + " "));
        const t = teams.find((x) => same(x.strTeam)) ?? (sameSport.length === 1 ? sameSport[0] : undefined);
        if (t?.strBadge) return { url: t.strBadge, page: "https://www.thesportsdb.com", kind: "badge" };
      } else {
        const p = (await get(`searchplayers.php?p=${encodeURIComponent(name)}`)).player?.find((x) => same(x.strPlayer));
        const img = p?.strCutout ?? p?.strThumb;
        if (img) return { url: img, page: "https://www.thesportsdb.com", kind: "photo" };
      }
    }
    return null;
  } catch {
    return null;
  }
}

/** A picture of a person or team. Tries Wikipedia, then TheSportsDB. Returns null when neither has one (the UI then shows initials). */
export async function getPortrait(name: string, sport?: string): Promise<Portrait | null> {
  return (await wikipediaImage(name, sport)) ?? (await sportsDbImage(name, sport));
}

async function wikipediaImage(name: string, sport?: string): Promise<Portrait | null> {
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
