import type { PolicyField } from "~/utils/policies";
import { postToShopify } from "~/utils/shopify.server";

export type ShopifyPolicyData = {
  shop: { policy: { body: string } | null };
};

/**
 * Shopify's policy templates separate paragraphs with double line breaks and
 * have no headings. Turns them into real paragraphs, and "ARTICLE N" lines
 * into headings, without changing the wording.
 */
export function formatPolicyHtml(body: string): string {
  const cleaned = body
    .replace(/<meta[^>]*>/gi, "")
    .replace(/ style="[^"]*"/gi, "")
    .replace(/<ol>\s*<\/ol>/gi, "")
    .replace(/-{4,}/g, "");
  const html = /<p[ >]/i.test(cleaned) ? cleaned : `<p>${cleaned}</p>`;
  return html
    .replace(/(?:<br\s*\/?>\s*){2,}/gi, "</p>\n<p>")
    .replace(/<p>(?:\s|&nbsp;|<br\s*\/?>)+/gi, "<p>")
    .replace(/(?:\s|&nbsp;|<br\s*\/?>)+<\/p>/gi, "</p>")
    .replace(/<p><\/p>\s*/gi, "")
    .replace(/<p>(.*?)<\/p>/gis, (paragraph, content: string) => {
      const text = content.replace(/<[^>]+>/g, "").trim();
      return /^ARTICLE \d+/.test(text) ? `<h2>${text}</h2>` : paragraph;
    })
    .trim();
}

/** The policy as HTML, or null when Shopify fails or has no such policy. */
export async function getPolicyFromApi(
  field: PolicyField,
  buyerIP?: string,
): Promise<string | null> {
  const response = await postToShopify<ShopifyPolicyData>({
    // `field` comes from our own list of policies, never from the visitor.
    query: `
        query getPolicy {
            shop {
                policy: ${field} { body }
            }
        }
    `,
    buyerIP,
  });
  const body = response?.shop?.policy?.body;
  return body ? formatPolicyHtml(body) : null;
}
