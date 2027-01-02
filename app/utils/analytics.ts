import { siteUrl } from "./seo";

/**
 * Inline script loading Plausible on the production host only, so that local
 * development and Netlify deploy previews don't pollute the stats.
 * The check runs in the browser because previews use the same build and server
 * code as production. Elsewhere, window.plausible stays undefined.
 */
export function getPlausibleScript(): string {
  return `
if (window.location.hostname === ${JSON.stringify(new URL(siteUrl).hostname)}) {
  window.plausible = window.plausible || function() { (window.plausible.q = window.plausible.q || []).push(arguments) };
  var script = document.createElement("script");
  script.async = true;
  script.dataset.domain = "yogabydelphine.com";
  script.src = "https://plausible.io/js/plausible.js";
  document.head.appendChild(script);
}`;
}
