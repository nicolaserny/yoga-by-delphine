/** Legal pages, served at /legal/<slug>. Their text is edited in Shopify. */
export const policies = [
  { slug: "mentions-legales", title: "Mentions légales", field: "legalNotice" },
  {
    slug: "conditions-generales-de-vente",
    title: "Conditions générales de vente",
    field: "termsOfSale",
  },
  {
    slug: "confidentialite",
    title: "Politique de confidentialité",
    field: "privacyPolicy",
  },
  {
    slug: "annulation-remboursement",
    title: "Annulation et remboursement",
    field: "refundPolicy",
  },
] as const;

export type Policy = (typeof policies)[number];
export type PolicyField = Policy["field"];

export function getPolicyPath(slug: Policy["slug"]): string {
  return `/legal/${slug}`;
}

export function findPolicy(slug?: string): Policy | undefined {
  return policies.find((policy) => policy.slug === slug);
}
