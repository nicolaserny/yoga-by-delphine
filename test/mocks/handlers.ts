import { http, HttpResponse } from "msw";
import { coursesShopifyResponse } from "~/../test/fixtures/shopify/coursesResponse";
import { giftCardsShopifyResponse } from "~/../test/fixtures/shopify/giftCardsResponse";
import { policyShopifyResponse } from "~/../test/fixtures/shopify/policyResponse";
import {
  channelFeedXml,
  shortPracticesFeedXml,
} from "~/../test/fixtures/youtube/feeds";

const YOUTUBE_FEED_URL = "https://www.youtube.com/feeds/videos.xml";

export const handlers = [
  // YouTube RSS feeds, routed by query string (channel or playlist)
  http.get(YOUTUBE_FEED_URL, ({ request }) => {
    const params = new URL(request.url).searchParams;
    if (params.has("channel_id")) {
      return HttpResponse.xml(channelFeedXml);
    }
    if (params.has("playlist_id")) {
      return HttpResponse.xml(shortPracticesFeedXml);
    }
    return new HttpResponse(null, { status: 404 });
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

export const errorHandlers = [
  http.get(YOUTUBE_FEED_URL, () => new HttpResponse(null, { status: 500 })),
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
