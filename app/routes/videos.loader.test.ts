import { http, HttpResponse } from "msw";
import { headers, loader } from "./videos";
import { videosFixture } from "~/../test/fixtures/videos";
import {
  playlistItem,
  shortPracticesResponse,
} from "~/../test/fixtures/youtube/api";
import { shortPracticesFeedXml } from "~/../test/fixtures/youtube/feeds";
import {
  YOUTUBE_API_URL,
  YOUTUBE_RSS_URL,
  errorHandlers,
  youtubeApiErrorHandler,
  youtubeRssErrorHandler,
} from "~/../test/mocks/handlers";
import { server } from "~/../test/mocks/server";
import { SHORT_PRACTICES_PLAYLIST_ID } from "~/models/videos.server";

type LoaderResult = Awaited<ReturnType<typeof loader>>;

// The loader takes no arguments: it reads nothing from the request, which is
// what makes the response safe to share from the CDN cache.
const callLoader = () => loader();

const loaderHeaders = (result: LoaderResult) =>
  new Headers(result.init?.headers);

const routeHeaders = (result: LoaderResult) =>
  new Headers(
    headers({
      loaderHeaders: loaderHeaders(result),
      parentHeaders: new Headers(),
      actionHeaders: new Headers(),
      errorHeaders: undefined,
    } as Parameters<typeof headers>[0]),
  );

const cdnCacheControl = (result: LoaderResult) =>
  routeHeaders(result).get("Netlify-CDN-Cache-Control");

const noVideos = { latest: [], short: [], status: "partial" };

const videoFormatsErrorHandler = http.get(
  `${YOUTUBE_API_URL}/videos`,
  () => new HttpResponse(null, { status: 500 }),
);

describe("videos loader", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns the latest videos and short practices from the YouTube API", async () => {
    const result = await callLoader();

    expect(result.data).toEqual(videosFixture);
  });

  it("lets the CDN cache the page for a day and serve it stale while it refreshes", async () => {
    const result = await callLoader();
    const responseHeaders = routeHeaders(result);

    expect(responseHeaders.get("Netlify-CDN-Cache-Control")).toBe(
      "public, s-maxage=86400, stale-while-revalidate=86400",
    );
    expect(responseHeaders.get("Cache-Control")).toBe(
      "public, max-age=0, must-revalidate",
    );
  });

  it("falls back to the RSS feeds when the API fails, cached for an hour", async () => {
    server.use(youtubeApiErrorHandler);

    const result = await callLoader();

    expect(result.data).toEqual({ ...videosFixture, status: "fallback" });
    expect(cdnCacheControl(result)).toBe("public, s-maxage=3600");
  });

  it("falls back to the RSS feeds when the API key is missing", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", "");

    const result = await callLoader();

    expect(result.data).toEqual({ ...videosFixture, status: "fallback" });
  });

  it("does not call the RSS feeds when the API answers", async () => {
    const onRss = vi.fn();
    server.use(http.get(YOUTUBE_RSS_URL, onRss));

    await callLoader();

    expect(onRss).not.toHaveBeenCalled();
  });

  it("uses the RSS feed only for the list that failed", async () => {
    // Different titles tell which source each list comes from.
    server.use(
      http.get(`${YOUTUBE_API_URL}/playlistItems`, ({ request }) =>
        new URL(request.url).searchParams.get("playlistId") ===
        SHORT_PRACTICES_PLAYLIST_ID
          ? HttpResponse.json({
              items: [playlistItem("api", "Yoga", "2026-01-01T08:00:00Z")],
            })
          : new HttpResponse(null, { status: 503 }),
      ),
    );

    const { latest, short, status } = (await callLoader()).data;

    expect(latest).toEqual(videosFixture.latest);
    expect(short.map(({ id }) => id)).toEqual(["api"]);
    expect(status).toBe("fallback");
  });

  it("uses the RSS feeds, which flag Shorts, when the video formats cannot be loaded", async () => {
    server.use(videoFormatsErrorHandler);

    const result = await callLoader();

    expect(result.data).toEqual({ ...videosFixture, status: "fallback" });
  });

  it("returns empty lists and a short CDN cache when the API and RSS both fail", async () => {
    server.use(...errorHandlers);

    const result = await callLoader();

    expect(result.data).toEqual(noVideos);
    expect(cdnCacheControl(result)).toBe("public, s-maxage=60");
  });

  it("keeps the list that loaded when the other one fails everywhere", async () => {
    server.use(
      youtubeRssErrorHandler,
      http.get(`${YOUTUBE_API_URL}/playlistItems`, ({ request }) =>
        new URL(request.url).searchParams.get("playlistId") ===
        SHORT_PRACTICES_PLAYLIST_ID
          ? HttpResponse.json(shortPracticesResponse)
          : new HttpResponse(null, { status: 503 }),
      ),
    );

    const result = await callLoader();

    expect(result.data).toEqual({
      latest: [],
      short: videosFixture.short,
      status: "partial",
    });
    expect(cdnCacheControl(result)).toBe("public, s-maxage=60");
  });

  it("still shows the videos when only the list without formats is available", async () => {
    server.use(videoFormatsErrorHandler, youtubeRssErrorHandler);

    const result = await callLoader();

    expect(result.data.latest).toHaveLength(4);
    expect(result.data.short).toEqual(videosFixture.short);
    expect(cdnCacheControl(result)).toBe("public, s-maxage=60");
  });

  it("only caches for a minute when one list comes from RSS and the other is missing", async () => {
    server.use(
      youtubeApiErrorHandler,
      http.get(YOUTUBE_RSS_URL, ({ request }) =>
        new URL(request.url).searchParams.get("playlist_id") ===
        SHORT_PRACTICES_PLAYLIST_ID
          ? HttpResponse.xml(shortPracticesFeedXml)
          : new HttpResponse(null, { status: 503 }),
      ),
    );

    const result = await callLoader();

    expect(result.data).toEqual({
      latest: [],
      short: videosFixture.short,
      status: "partial",
    });
    expect(cdnCacheControl(result)).toBe("public, s-maxage=60");
  });

  it("uses the RSS feeds when the API gives no video dimensions", async () => {
    server.use(
      http.get(`${YOUTUBE_API_URL}/videos`, () =>
        HttpResponse.json({ items: [] }),
      ),
    );

    const result = await callLoader();

    expect(result.data).toEqual({ ...videosFixture, status: "fallback" });
  });

  it("does not follow redirects, which would forward the API key", async () => {
    const onRedirect = vi.fn(() => HttpResponse.json({ items: [] }));
    server.use(
      http.get(`${YOUTUBE_API_URL}/playlistItems`, () =>
        HttpResponse.redirect("https://elsewhere.example/", 302),
      ),
      http.get("https://elsewhere.example/", onRedirect),
    );

    const result = await callLoader();

    expect(result.data.status).toBe("fallback");
    expect(onRedirect).not.toHaveBeenCalled();
  });

  it("shares one CDN cache entry between tracking links", async () => {
    const result = await callLoader();

    expect(routeHeaders(result).get("Netlify-Vary")).toBe("query=_routes");
  });

  it("treats empty playlists and feeds as failures", async () => {
    server.use(
      http.get(`${YOUTUBE_API_URL}/playlistItems`, () =>
        HttpResponse.json({ items: [] }),
      ),
      http.get(YOUTUBE_RSS_URL, () => HttpResponse.xml("<feed></feed>")),
    );

    expect((await callLoader()).data).toEqual(noVideos);
  });

  it("treats a playlist with only Shorts as a failure", async () => {
    server.use(
      youtubeRssErrorHandler,
      http.get(`${YOUTUBE_API_URL}/playlistItems`, () =>
        HttpResponse.json({
          items: [playlistItem("shortClip01", "Clip", "2026-01-01T08:00:00Z")],
        }),
      ),
    );

    expect((await callLoader()).data).toEqual(noVideos);
  });

  it("shows at most 15 videos per list, newest first", async () => {
    const days = Array.from({ length: 20 }, (_, index) =>
      String(index + 1).padStart(2, "0"),
    );
    server.use(
      http.get(`${YOUTUBE_API_URL}/playlistItems`, () =>
        HttpResponse.json({
          items: days.map((day) =>
            playlistItem(`video${day}`, "Yoga", `2026-01-${day}T08:00:00Z`),
          ),
        }),
      ),
    );

    const { latest } = (await callLoader()).data;

    expect(latest).toHaveLength(15);
    expect(latest[0].id).toBe("video20");
    expect(latest[14].id).toBe("video06");
  });
});
