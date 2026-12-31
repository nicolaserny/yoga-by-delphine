import { formatPolicyHtml } from "./policies.server";
import { policyHtmlFixture } from "~/../test/fixtures/policy";
import { policyShopifyResponse } from "~/../test/fixtures/shopify/policyResponse";

describe("formatPolicyHtml", () => {
  it("turns a template separated by line breaks into paragraphs and headings", () => {
    const body = policyShopifyResponse.data.shop.policy?.body ?? "";
    expect(formatPolicyHtml(body)).toBe(policyHtmlFixture);
  });

  it.each([
    [
      "drops inline styles and empty blocks",
      '<p style="text-align: left;"> </p><p><em>Bonjour</em></p><ol></ol>',
      "<p><em>Bonjour</em></p>",
    ],
    [
      "finds a heading inside bold text",
      "<p><strong><br /> ARTICLE 2 - CONTACT</strong></p>",
      "<h2>ARTICLE 2 - CONTACT</h2>",
    ],
    [
      "keeps the text that follows a heading in the same paragraph",
      "<p>ARTICLE 1 - Objet<br>Le texte.</p>",
      "<h2>ARTICLE 1 - Objet</h2>\n<p>Le texte.</p>",
    ],
    [
      "does not turn a sentence into a heading",
      '<p>ARTICLE 3 ne vise pas les <a href="/schedule">cours</a>.</p>',
      '<p>ARTICLE 3 ne vise pas les <a href="/schedule">cours</a>.</p>',
    ],
    [
      "turns a list of one short item into a sub-heading",
      "<ul>\n<li>Hébergeur du site</li>\n</ul>",
      "<h3>Hébergeur du site</h3>",
    ],
    [
      "leaves real lists alone",
      "<ul><li>Un<br><br>deux</li><li>Trois</li></ul>",
      "<ul><li>Un<br><br>deux</li><li>Trois</li></ul>",
    ],
    [
      "does not split bold text that spans a blank line",
      "<p><strong>Un<br><br>deux</strong></p>",
      "<p><strong>Un<br><br>deux</strong></p>",
    ],
  ])("%s", (_, body, expected) => {
    expect(formatPolicyHtml(body)).toBe(expected);
  });
});
