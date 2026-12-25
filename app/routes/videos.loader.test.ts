import { http, HttpResponse } from "msw";
import { CDN_CACHE_CONTROL_ON_ERROR, headers, loader } from "./videos";
import { videosFixture } from "~/../test/fixtures/videos";
import {
  playlistItem,
  shortPracticesResponse,
  videoFormatsResponse,
} from "~/../test/fixtures/youtube/api";
import { YOUTUBE_API_URL, errorHandlers } from "~/../test/mocks/handlers";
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

describe("videos loader", () => {
  afterEach(() => {
    server.events.removeAllListeners();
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

  it("returns empty lists and a short CDN cache when YouTube fails", async () => {
    server.use(...errorHandlers);

    const result = await callLoader();

    expect(result.data).toEqual({ latest: [], short: [], complete: false });
    expect(routeHeaders(result).get("Netlify-CDN-Cache-Control")).toBe(
      CDN_CACHE_CONTROL_ON_ERROR,
    );
  });

  it("keeps the list that loaded when the other one fails, with a short CDN cache", async () => {
    server.use(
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
      complete: false,
    });
    expect(routeHeaders(result).get("Netlify-CDN-Cache-Control")).toBe(
      CDN_CACHE_CONTROL_ON_ERROR,
    );
  });

  it("treats an empty playlist as a failure so it is not cached for long", async () => {
    server.use(
      http.get(`${YOUTUBE_API_URL}/playlistItems`, () =>
        HttpResponse.json({ items: [] }),
      ),
    );

    const result = await callLoader();

    expect(result.data).toEqual({ latest: [], short: [], complete: false });
    expect(routeHeaders(result).get("Netlify-CDN-Cache-Control")).toBe(
      CDN_CACHE_CONTROL_ON_ERROR,
    );
  });

  it("fails without calling YouTube when the API key is missing", async () => {
    vi.stubEnv("YOUTUBE_API_KEY", "");
    const onRequest = vi.fn();
    server.events.on("request:start", onRequest);

    const result = await callLoader();

    expect(result.data).toEqual({ latest: [], short: [], complete: false });
    expect(onRequest).not.toHaveBeenCalled();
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

  it("still shows the videos when their formats cannot be loaded, with a short CDN cache", async () => {
    server.use(
      http.get(
        `${YOUTUBE_API_URL}/videos`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    const result = await callLoader();

    expect(result.data.latest).toHaveLength(4);
    expect(result.data.short).toEqual(videosFixture.short);
    expect(result.data.complete).toBe(false);
    expect(routeHeaders(result).get("Netlify-CDN-Cache-Control")).toBe(
      CDN_CACHE_CONTROL_ON_ERROR,
    );
  });

  it("treats a playlist with only Shorts as a failure", async () => {
    server.use(
      http.get(`${YOUTUBE_API_URL}/playlistItems`, () =>
        HttpResponse.json({
          items: [playlistItem("shortClip01", "Clip", "2026-01-01T08:00:00Z")],
        }),
      ),
      http.get(`${YOUTUBE_API_URL}/videos`, () =>
        HttpResponse.json(videoFormatsResponse(["shortClip01"])),
      ),
    );

    const result = await callLoader();

    expect(result.data).toEqual({ latest: [], short: [], complete: false });
  });
});
