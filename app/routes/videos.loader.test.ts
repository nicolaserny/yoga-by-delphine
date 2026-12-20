import { http, HttpResponse } from "msw";
import {
  CDN_CACHE_CONTROL,
  CDN_CACHE_CONTROL_ON_ERROR,
  headers,
  loader,
} from "./videos";
import { videosFixture } from "~/../test/fixtures/videos";
import { shortPracticesFeedXml } from "~/../test/fixtures/youtube/feeds";
import { errorHandlers } from "~/../test/mocks/handlers";
import { server } from "~/../test/mocks/server";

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
  it("returns the latest videos and short practices parsed from the YouTube feeds", async () => {
    const result = await callLoader();

    expect(result.data).toEqual(videosFixture);
  });

  it("lets the CDN cache the page for an hour and serve it stale while it refreshes", async () => {
    const result = await callLoader();
    const responseHeaders = routeHeaders(result);

    expect(responseHeaders.get("Netlify-CDN-Cache-Control")).toBe(
      CDN_CACHE_CONTROL,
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

  it("keeps the feed that loaded when the other one fails, with a short CDN cache", async () => {
    server.use(
      http.get("https://www.youtube.com/feeds/videos.xml", ({ request }) =>
        new URL(request.url).searchParams.has("playlist_id")
          ? HttpResponse.xml(shortPracticesFeedXml)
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

  it("treats an empty feed as a failure so it is not cached for long", async () => {
    server.use(
      http.get("https://www.youtube.com/feeds/videos.xml", () =>
        HttpResponse.xml("<feed></feed>"),
      ),
    );

    const result = await callLoader();

    expect(result.data).toEqual({ latest: [], short: [], complete: false });
    expect(routeHeaders(result).get("Netlify-CDN-Cache-Control")).toBe(
      CDN_CACHE_CONTROL_ON_ERROR,
    );
  });
});
