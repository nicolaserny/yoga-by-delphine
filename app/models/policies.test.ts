import { formatPolicyHtml } from "./policies.server";
import { policyHtmlFixture } from "~/../test/fixtures/policy";
import { policyShopifyResponse } from "~/../test/fixtures/shopify/policyResponse";

describe("formatPolicyHtml", () => {
  it("turns a template separated by line breaks into paragraphs and headings", () => {
    const body = policyShopifyResponse.data.shop.policy?.body ?? "";
    expect(formatPolicyHtml(body)).toBe(policyHtmlFixture);
  });

  it("keeps rich text, without inline styles or empty blocks", () => {
    expect(
      formatPolicyHtml(
        '<p style="text-align: left;"> </p><p><strong><br /> ARTICLE 2 - CONTACT</strong></p><ul><li>Hébergeur</li></ul><ol></ol><p><strong>Netlify</strong></p>',
      ),
    ).toBe(
      "<h2>ARTICLE 2 - CONTACT</h2><ul><li>Hébergeur</li></ul><p><strong>Netlify</strong></p>",
    );
  });
});
