import {
  type LoaderFunctionArgs,
  type MetaFunction,
  Link,
  data,
  useLoaderData,
} from "react-router";
import NotFoundPage from "./$";
import { PageTitle } from "~/components";
import AnchorLink from "~/components/anchorLink";
import { getPolicyFromApi } from "~/models/policies.server";
import { getBuyerIP } from "~/utils/netlify-context";
import { findPolicy } from "~/utils/policies";
import { getSeo, getUrl } from "~/utils/seo";

export const loader = async ({ params, context }: LoaderFunctionArgs) => {
  const policy = findPolicy(params.policy);
  if (!policy) {
    return data(null, { status: 404 });
  }
  const html = await getPolicyFromApi(policy.field, getBuyerIP(context));
  return data({ title: policy.title, html }, { status: html ? 200 : 503 });
};

// noindex: these pages show a home address and a phone number, which have no
// reason to come up in search results.
export const meta: MetaFunction<typeof loader> = ({ location, loaderData }) =>
  getSeo({
    title: loaderData?.title ?? "404: Not found",
    url: getUrl(location),
    noindex: true,
  });

function LegalRoute() {
  const policy = useLoaderData<typeof loader>();
  if (!policy) {
    return <NotFoundPage />;
  }

  return (
    <main className="width-constraints pb-12 lg:pb-20">
      <PageTitle>{policy.title}</PageTitle>
      {policy.html ? (
        <div
          className="mt-6 max-w-3xl text-base leading-relaxed wrap-break-word text-gray-800 [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-gray-900 [&_li]:font-semibold [&_ol]:mt-6 [&_ol]:mb-4 [&_p]:mb-4 [&_ul]:mt-6 [&_ul]:mb-4"
          // Written by the shop owner in the Shopify admin.
          dangerouslySetInnerHTML={{ __html: policy.html }}
        />
      ) : (
        <p className="mt-6 rounded-xl bg-white px-5 py-4 text-base leading-normal text-gray-800 shadow-sm">
          Cette page est momentanément indisponible. Réessayez plus tard ou{" "}
          <AnchorLink as={Link} to="/contact">
            contactez-moi
          </AnchorLink>
          .
        </p>
      )}
    </main>
  );
}

export default LegalRoute;
