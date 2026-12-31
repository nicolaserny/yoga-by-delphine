import type { ShopifyPolicyData } from "~/models/policies.server";

export const policyShopifyResponse: { data: ShopifyPolicyData } = {
  data: {
    shop: {
      policy: {
        body: '<meta charset="utf-8" />VUE D’ENSEMBLE<br /><br />----<br /><br />Première ligne.<br />Seconde ligne.<br /><br /><br />ARTICLE 1 – CONDITIONS<br /><br />Texte de l’article.<br /><br />',
      },
    },
  },
};
