import { http, HttpResponse } from "msw";
import LegalRoute, { loader, meta } from "./legal.$policy";
import { policyHtmlFixture } from "~/../test/fixtures/policy";
import { errorHandlers } from "~/../test/mocks/handlers";
import { server } from "~/../test/mocks/server";
import { render, screen } from "~/../test/test-utils";
import { createLoaderArgs } from "~/../test/utils/createDataFunctionArgs";
import { policies } from "~/utils/policies";

const load = (policy: string) =>
  loader(
    createLoaderArgs(new Request(`http://localhost/legal/${policy}`), {
      ip: "127.0.0.1",
      params: { policy },
    }),
  );

describe("legal loader", () => {
  it.each(policies)("loads $slug from Shopify", async ({ slug, title }) => {
    const result = await load(slug);

    expect(result.data).toEqual({ title, html: policyHtmlFixture });
    expect(result.init?.status).toBe(200);
  });

  it("answers 404 for an unknown policy", async () => {
    const result = await load("inconnue");

    expect(result.data).toBeNull();
    expect(result.init?.status).toBe(404);
  });

  it("answers 404 when the policy is not filled in in Shopify", async () => {
    server.use(
      http.post(
        "https://:shopName.myshopify.com/api/:version/graphql.json",
        () => HttpResponse.json({ data: { shop: { policy: null } } }),
      ),
    );
    const result = await load("mentions-legales");

    expect(result.data).toBeNull();
    expect(result.init?.status).toBe(404);
  });

  it("answers 503 when Shopify fails", async () => {
    server.use(...errorHandlers);
    const result = await load("mentions-legales");

    expect(result.data).toEqual({ title: "Mentions légales", html: undefined });
    expect(result.init?.status).toBe(503);
  });
});

describe("legal page", () => {
  it("shows the policy under its title", async () => {
    render(<LegalRoute />, {
      loader: () => ({ title: "Mentions légales", html: policyHtmlFixture }),
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Mentions légales",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 2, name: /article 1/i }),
    ).toBeVisible();
  });

  it("offers to get in touch when the text is unavailable", async () => {
    render(<LegalRoute />, {
      loader: () => ({ title: "Mentions légales", html: undefined }),
    });

    expect(
      await screen.findByRole("link", { name: /contactez-moi/i }),
    ).toHaveAttribute("href", "/contact");
  });

  it("stays out of search results", () => {
    const tags = meta({
      location: { pathname: "/legal/mentions-legales" },
      loaderData: { title: "Mentions légales", html: "" },
    } as Parameters<typeof meta>[0]);

    expect(tags).toContainEqual({ name: "robots", content: "noindex" });
  });
});
