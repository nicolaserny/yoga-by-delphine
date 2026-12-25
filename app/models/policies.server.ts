import type { PolicyField } from "~/utils/policies";
import { postToShopify } from "~/utils/shopify.server";

export type ShopifyPolicyData = {
  shop: { policy: { body: string } | null };
};

const BLOCK_TAG = /<(?:p|ul|ol|li|div|table|h[1-6])[ >]/i;
const BLANK_LINE = /(?:<br ?\/?> ?){2,}/i;
const LINE_BREAK = /<br ?\/?>/i;
const MAX_HEADING_LENGTH = 120;

const getText = (html: string): string => html.replace(/<[^<>]*>/g, "").trim();

/** False when the piece cuts through a tag, such as "<strong>text". */
function isBalanced(html: string): boolean {
  const inline = html.replace(/<br ?\/?>/gi, "");
  return (
    (inline.match(/<[a-z]/gi) ?? []).length ===
    (inline.match(/<\/[a-z]/gi) ?? []).length
  );
}

/** "ARTICLE 1 – …", or a short line in capitals. */
function isHeading(html: string): boolean {
  const text = getText(html);
  return (
    text.length <= MAX_HEADING_LENGTH &&
    !/<a /i.test(html) &&
    (/^ARTICLE \d+[^.]*$/.test(text) ||
      (/[A-Z]{3}/.test(text) && text === text.toLocaleUpperCase("fr-FR")))
  );
}

function formatParagraph(html: string): string {
  const content = html
    .replace(/^((?:<(?:strong|em|b|i|span)> ?)*)(?:<br ?\/?> ?)+/i, "$1")
    .replace(/(?:<br ?\/?> ?)+$/i, "")
    .trim();
  if (!content.replace(/&nbsp;/g, "").trim()) return "";

  const [firstLine, ...rest] = content.split(LINE_BREAK);
  if (isHeading(firstLine) && isBalanced(firstLine)) {
    const heading = `<h2>${getText(firstLine)}</h2>`;
    return rest.length > 0
      ? `${heading}\n<p>${rest.join("<br />").trim()}</p>`
      : heading;
  }
  return `<p>${content}</p>`;
}

/**
 * Shopify's policy templates separate paragraphs with double line breaks, and
 * write headings as plain text or as lists of one item. Turns them into real
 * paragraphs and headings, without changing the wording.
 */
export function formatPolicyHtml(body: string): string {
  const cleaned = body
    .replace(/[ \t\r\n]+/g, " ")
    .replace(/<meta[^<>]*>/gi, "")
    .replace(/ style=(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/<(ul|ol)> ?<\/\1>/gi, "")
    .replace(/(^|>) ?-{4,} ?(?=<|$)/g, "$1");
  const html = BLOCK_TAG.test(cleaned) ? cleaned : `<p>${cleaned}</p>`;
  return html
    .replace(/<p(?: [^<>]*)?>(.*?)<\/p>/gi, (_, content: string) => {
      const pieces = content.split(BLANK_LINE);
      return (pieces.every(isBalanced) ? pieces : [content])
        .map(formatParagraph)
        .filter(Boolean)
        .join("\n");
    })
    .replace(
      /<(ul|ol)> ?<li>([^<>]{1,60})<\/li> ?<\/\1>/gi,
      (_, _tag: string, item: string) => `<h3>${item.trim()}</h3>`,
    )
    .trim();
}

/**
 * The policy as HTML, null when it is not filled in in Shopify, or undefined
 * when Shopify cannot be reached.
 */
export async function getPolicyFromApi(
  field: PolicyField,
  buyerIP?: string,
): Promise<string | null | undefined> {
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
  if (!response?.shop) return undefined;
  const body = response.shop.policy?.body;
  return body ? formatPolicyHtml(body) : null;
}
