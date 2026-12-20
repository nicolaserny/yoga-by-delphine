export const YOUTUBE_CHANNEL_ID = "UCpigWxuLqYqz0fGZnLJXilg";
export const SHORT_PRACTICES_PLAYLIST_ID = "PLrA1rpsBgiV5jBr5Pu7jk46eAwePas0fm";
const FEED_BASE_URL = "https://www.youtube.com/feeds/videos.xml";
const FEED_TIMEOUT_MS = 5000;

export type YoutubeVideo = {
  id: string;
  title: string;
  subtitle: string;
  style: string;
  publishedAt: string;
  publishedLabel: string;
  thumbnailUrl: string;
};

export type VideoLists = {
  latest: Array<YoutubeVideo>;
  short: Array<YoutubeVideo>;
  /** False when at least one feed could not be loaded. */
  complete: boolean;
};

const XML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeXml(value: string): string {
  return value.replace(
    /&(#x[0-9a-f]+|#\d+|\w+);/gi,
    (match, entity: string) => {
      if (entity[0] === "#") {
        const code =
          entity[1].toLowerCase() === "x"
            ? parseInt(entity.slice(2), 16)
            : parseInt(entity.slice(1), 10);
        return Number.isNaN(code) || code > 0x10ffff
          ? match
          : String.fromCodePoint(code);
      }
      return XML_ENTITIES[entity] ?? match;
    },
  );
}

function readTag(xml: string, tag: string): string | undefined {
  const match = xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  return match ? decodeXml(match[1]) : undefined;
}

const EMOJI = /\p{Extended_Pictographic}|\u200d|\ufe0f/gu;
// Class dates are written in titles as DDMMYYYY (sometimes with a typo).
const DATE_TOKEN = /\b\d{8}\b/g;
const HAS_DATE_TOKEN = /\b\d{8}\b/;

function clean(text: string): string {
  return text
    .replace(EMOJI, "")
    .replace(DATE_TOKEN, "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s-]+|[\s-]+$/g, "");
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1);
}

/**
 * Titles usually follow "Style DDMMYYYY - thème en français - English theme".
 * Anything else is kept as a plain title.
 */
export function parseVideoTitle(rawTitle: string): {
  title: string;
  subtitle: string;
  style: string;
} {
  const parts = rawTitle
    .split(/\s*-\s+/)
    .map(clean)
    .filter(Boolean);
  const [first = "", ...rest] = parts;
  const looksLikeStyle =
    HAS_DATE_TOKEN.test(rawTitle) && first.split(" ").length <= 3;

  if (looksLikeStyle && rest.length > 0) {
    const [title, ...subtitle] = rest;
    return {
      style: capitalize(first),
      title: capitalize(title),
      subtitle: capitalize(subtitle.join(" - ")),
    };
  }
  return {
    style: "",
    title: capitalize(first || clean(rawTitle)),
    subtitle: capitalize(rest.join(" - ")),
  };
}

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Paris",
});

export function parseFeed(xml: string): Array<YoutubeVideo> {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  return entries.flatMap((entry) => {
    const id = readTag(entry, "yt:videoId");
    const rawTitle = readTag(entry, "title");
    const publishedAt = readTag(entry, "published");
    const link = entry.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? "";
    // Shorts are vertical clips: they do not fit the class player.
    if (!id || !rawTitle || !publishedAt || link.includes("/shorts/")) {
      return [];
    }
    const published = new Date(publishedAt);
    if (Number.isNaN(published.getTime())) {
      return [];
    }
    return [
      {
        id,
        ...parseVideoTitle(rawTitle),
        publishedAt: published.toISOString(),
        publishedLabel: dateFormatter.format(published),
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      },
    ];
  });
}

async function fetchFeed(query: string): Promise<Array<YoutubeVideo> | null> {
  try {
    const response = await fetch(`${FEED_BASE_URL}?${query}`, {
      signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`YouTube feed ${query} answered ${response.status}`);
      return null;
    }
    const videos = parseFeed(await response.text());
    // An empty feed is never expected here (consent page, truncated body…):
    // treat it as a failure so it is not cached for long.
    if (videos.length === 0) {
      console.error(`YouTube feed ${query} has no videos`);
      return null;
    }
    return videos;
  } catch (error) {
    console.error(`YouTube feed ${query} failed`, error);
    return null;
  }
}

const byNewest = (a: YoutubeVideo, b: YoutubeVideo) =>
  b.publishedAt.localeCompare(a.publishedAt);

export async function getVideosFromYoutube(): Promise<VideoLists> {
  const [latest, short] = await Promise.all([
    fetchFeed(`channel_id=${YOUTUBE_CHANNEL_ID}`),
    fetchFeed(`playlist_id=${SHORT_PRACTICES_PLAYLIST_ID}`),
  ]);
  return {
    latest: (latest ?? []).sort(byNewest),
    // Playlist feeds follow the playlist order, not the publication date.
    short: (short ?? []).sort(byNewest),
    complete: latest !== null && short !== null,
  };
}
