import { http, HttpResponse } from "msw";
import { coursesShopifyResponse } from "~/../test/fixtures/shopify/coursesResponse";
import { giftCardsShopifyResponse } from "~/../test/fixtures/shopify/giftCardsResponse";
import { policyShopifyResponse } from "~/../test/fixtures/shopify/policyResponse";
import {
  shortPracticesResponse,
  uploadsResponse,
  videoFormatsResponse,
} from "~/../test/fixtures/youtube/api";
import {
  channelFeedXml,
  shortPracticesFeedXml,
} from "~/../test/fixtures/youtube/feeds";
import {
  SHORT_PRACTICES_PLAYLIST_ID,
  UPLOADS_PLAYLIST_ID,
} from "~/models/videos.server";

export const YOUTUBE_API_URL = "https://youtube.googleapis.com/youtube/v3";

export const YOUTUBE_RSS_URL = "https://www.youtube.com/feeds/videos.xml";

const hasYoutubeApiKey = (request: Request) =>
  request.headers.get("X-Goog-Api-Key") === "test-youtube-key";

export const handlers = [
  // YouTube Data API: playlist items, routed by playlist, then video formats
  http.get(`${YOUTUBE_API_URL}/playlistItems`, ({ request }) => {
    if (!hasYoutubeApiKey(request)) {
      return new HttpResponse(null, { status: 403 });
    }
    const params = new URL(request.url).searchParams;
    if (
      params.get("part") !== "snippet,contentDetails,status" ||
      params.get("maxResults") !== "50"
    ) {
      return new HttpResponse(null, { status: 400 });
    }
    switch (params.get("playlistId")) {
      case UPLOADS_PLAYLIST_ID:
        return HttpResponse.json(uploadsResponse);
      case SHORT_PRACTICES_PLAYLIST_ID:
        return HttpResponse.json(shortPracticesResponse);
      default:
        return new HttpResponse(null, { status: 404 });
    }
  }),
  http.get(`${YOUTUBE_API_URL}/videos`, ({ request }) => {
    if (!hasYoutubeApiKey(request)) {
      return new HttpResponse(null, { status: 403 });
    }
    const params = new URL(request.url).searchParams;
    // YouTube only gives the player dimensions when a size is asked for.
    if (params.get("part") !== "player" || params.get("maxWidth") !== "640") {
      return new HttpResponse(null, { status: 400 });
    }
    return HttpResponse.json(
      videoFormatsResponse(params.get("id")?.split(",") ?? []),
    );
  }),
  // YouTube RSS feeds, the fallback when the API fails
  http.get(YOUTUBE_RSS_URL, ({ request }) => {
    switch (new URL(request.url).searchParams.get("playlist_id")) {
      case UPLOADS_PLAYLIST_ID:
        return HttpResponse.xml(channelFeedXml);
      case SHORT_PRACTICES_PLAYLIST_ID:
        return HttpResponse.xml(shortPracticesFeedXml);
      default:
        return new HttpResponse(null, { status: 404 });
    }
  }),
  // Netlify form submissions are posted to a static file (see contact route)
  http.post(
    "*/favicon-32x32.png",
    () => new HttpResponse(null, { status: 200 }),
  ),
  http.post(
    "https://:shopName.myshopify.com/api/:version/graphql.json",
    async ({ request }) => {
      const body = (await request.json()) as { query: string };
      const query = body.query;

      if (query.includes("getCourses")) {
        return HttpResponse.json(coursesShopifyResponse);
      }

      if (query.includes("getGiftCards")) {
        return HttpResponse.json(giftCardsShopifyResponse);
      }

      if (query.includes("getPolicy")) {
        return HttpResponse.json(policyShopifyResponse);
      }

      if (query.includes("cartCreate")) {
        return HttpResponse.json({
          data: {
            cartCreate: {
              cart: {
                id: "gid://shopify/Cart/test123",
                checkoutUrl: "https://checkout.shopify.com/test-checkout",
              },
            },
          },
        });
      }

      return HttpResponse.json({ data: null });
    },
  ),
  http.post(
    "https://:shopName.myshopify.com/admin/api/:version/graphql.json",
    async ({ request }) => {
      const body = (await request.json()) as { query: string };
      const query = body.query;

      if (query.includes("draftOrderCreate")) {
        return HttpResponse.json({
          data: {
            draftOrderCreate: {
              draftOrder: {
                id: "gid://shopify/DraftOrder/test456",
                invoiceUrl: "https://checkout.shopify.com/draft-invoice",
              },
            },
          },
        });
      }

      return HttpResponse.json({ data: null });
    },
  ),
];

export const youtubeApiErrorHandler = http.get(
  `${YOUTUBE_API_URL}/*`,
  () => new HttpResponse(null, { status: 500 }),
);

export const youtubeRssErrorHandler = http.get(
  YOUTUBE_RSS_URL,
  () => new HttpResponse(null, { status: 503 }),
);

export const errorHandlers = [
  youtubeApiErrorHandler,
  youtubeRssErrorHandler,
  http.post("https://:shopName.myshopify.com/api/:version/graphql.json", () => {
    return HttpResponse.json({
      errors: [{ message: "Internal server error" }],
    });
  }),
  http.post(
    "https://:shopName.myshopify.com/admin/api/:version/graphql.json",
    () => {
      return HttpResponse.json({
        errors: [{ message: "Internal server error" }],
      });
    },
  ),
];
