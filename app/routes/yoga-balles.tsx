import type React from "react";
import { Link, type MetaFunction } from "react-router";
import yogaBallesUrl from "~/assets/illustrations/yoga-balles.svg";
import AnchorLink from "~/components/anchorLink";
import Button from "~/components/button";
import CheckIcon from "~/components/checkIcon";
import {
  AlphaBallIcon,
  BallPairIcon,
  BlanketIcon,
  BlockIcon,
  CoregeousBallIcon,
  StrapIcon,
} from "~/components/equipmentIcons";
import { getSeo, getUrl } from "~/utils/seo";
import { businessId } from "~/utils/structuredData";

export const meta: MetaFunction = ({ location }) => {
  const url = getUrl(location);
  return [
    ...getSeo({
      title: "Yoga-balles : automassage méthode Roll Model",
      description:
        "Le yoga-balles (méthode Roll Model de Jill Miller) : automassage avec des balles pour soulager les douleurs, gagner en mobilité et réduire le stress.",
      url,
    }),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "Service",
        name: "Yoga-balles",
        serviceType: "Automassage (méthode Roll Model)",
        description:
          "Cours d'automassage avec des balles, selon la méthode Roll Model de Jill Miller, en ligne sur Zoom ou en studio à Issy-les-Moulineaux.",
        url,
        inLanguage: "fr",
        provider: { "@id": businessId },
        areaServed: { "@type": "Country", name: "France" },
      },
    },
  ];
};

const benefits = [
  "Réduire ou éliminer les douleurs",
  "Améliorer votre posture",
  "Réduire le niveau de stress",
  "Gagner en mobilité et en souplesse",
  "Relâcher les tensions musculaires",
  "Améliorer vos performances sportives",
];

interface Equipment {
  name: string;
  /** What to use until you have the real thing. */
  fallback?: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const equipment: Equipment[] = [
  {
    name: "Une paire de balles Yoga Tune Up régulières",
    fallback: "balles de tennis, bas ou chaussettes",
    Icon: BallPairIcon,
  },
  { name: "Une balle Alpha", Icon: AlphaBallIcon },
  {
    name: "Un ballon Coregeous",
    fallback: "une serviette roulée",
    Icon: CoregeousBallIcon,
  },
  { name: "Un bloc", fallback: "un livre épais", Icon: BlockIcon },
  {
    name: "Une sangle",
    fallback: "une ceinture ou une écharpe",
    Icon: StrapIcon,
  },
  {
    name: "Une couverture",
    fallback: "une grande serviette de plage",
    Icon: BlanketIcon,
  },
];

const shops = [
  {
    label: "Nouveau Yoga",
    href: "https://nouveauyoga.com/products/troussededepartyogaballes",
    variant: "solid",
  },
  {
    label: "Tune Up Fitness",
    href: "https://www.tuneupfitness.com/shop/self-massage-therapy-balls",
    variant: "outline",
  },
] as const;

const amazonLinks = [
  { label: "Kit de balles", href: "https://www.amazon.fr/dp/B00PA12WKU" },
  { label: "Balles régulières", href: "https://www.amazon.fr/dp/B00U3712CK" },
  { label: "Balle Alpha", href: "https://www.amazon.fr/dp/B00CWAQGLS" },
  { label: "Ballon Coregeous", href: "https://www.amazon.fr/dp/B00NQIUI96" },
];

const NewTab = () => <span className="sr-only"> (nouvel onglet)</span>;

const sectionTitle =
  "text-2xl font-semibold text-balance text-gray-900 md:text-3xl";
const card = "rounded-xl bg-white p-5 shadow-sm md:p-6";

function YogaBallsRoute() {
  return (
    <main className="mb-14 lg:mb-20">
      <section className="width-constraints grid items-center gap-8 pt-6 pb-16 md:pt-10 md:pb-20 lg:grid-cols-2 lg:gap-16 lg:pt-16 lg:pb-24">
        <div className="flex flex-col items-start gap-5 md:gap-6">
          <p className="rounded-full bg-purple-100 px-2.5 py-0.5 text-sm font-semibold text-purple-800">
            Automassage · Roll Model Method
          </p>
          <h1 className="text-3xl leading-[1.1] font-bold text-gray-900 md:text-4xl lg:text-5xl">
            Yoga-balles
          </h1>
          <p className="max-w-152.5 text-base leading-relaxed md:text-lg">
            Le yoga-balles est une méthode d’automassage simple et efficace,
            créée par{" "}
            <AnchorLink
              href="https://www.tuneupfitness.com/therollmodel/about"
              target="_blank"
              rel="noreferrer noopener"
              responsive={true}
              className="w-auto! md:text-lg"
            >
              Jill Miller
              <NewTab />
            </AnchorLink>{" "}
            (Roll Model Method), pour prendre votre santé en charge&nbsp;: des
            balles en caoutchouc souples et adhérentes pour masser, pétrir et
            étirer vos muscles et tissus conjonctifs.
          </p>
          <div className="flex flex-wrap gap-4">
            <Button
              as={Link}
              to="/schedule"
              prefetch="intent"
              variant="solid"
              colorScheme="purple"
              size="large"
            >
              Voir le programme
            </Button>
            <Button
              as="a"
              href="#materiel"
              variant="outline"
              colorScheme="purple"
              size="large"
            >
              Le matériel
            </Button>
          </div>
        </div>
        <img
          src={yogaBallesUrl}
          alt="Femme allongée sur un tapis, deux balles de massage sous le haut du dos"
          width={1024}
          height={1024}
          fetchPriority="high"
          decoding="async"
          className="aspect-[16/9] h-auto w-full max-w-[440px] justify-self-center object-cover object-[50%_52%] lg:aspect-auto"
        />
      </section>

      <section
        aria-labelledby="bienfaits-title"
        className="-mx-8 bg-purple-100 py-16 md:py-20 lg:-mx-20 lg:py-24 xl:mx-0"
      >
        <div className="width-constraints flex flex-col items-center gap-8 px-8 md:gap-10 lg:px-20 xl:px-10 2xl:px-0">
          <h2 id="bienfaits-title" className={`${sectionTitle} text-center`}>
            Les bienfaits du yoga-balles
          </h2>
          <ul className="grid w-full gap-4 md:grid-cols-2 md:gap-x-10 md:gap-y-6 lg:grid-cols-3">
            {benefits.map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-4 text-base font-semibold text-purple-900 md:text-lg"
              >
                <CheckIcon className="shrink-0 text-purple-600" />
                {benefit}
              </li>
            ))}
          </ul>
          <p className="rounded-xl bg-white px-4 py-3 text-center text-sm font-semibold text-purple-800 md:rounded-full md:px-3.5 md:py-1.5">
            Convient à tous, même aux femmes enceintes et aux personnes à
            mobilité réduite
          </p>
        </div>
      </section>

      <div className="width-constraints flex flex-col gap-16 pt-16 md:gap-20 md:pt-20 lg:gap-24 lg:pt-24">
        <section aria-labelledby="cours-title" className="flex flex-col gap-6">
          <h2 id="cours-title" className={sectionTitle}>
            Le cours
          </h2>
          <div className="grid gap-4 md:grid-cols-2 md:gap-6">
            <div className={`${card} flex flex-col gap-2`}>
              <h3 className="text-lg font-semibold text-gray-900">
                Une heure, un mur, un tapis
              </h3>
              <p className="leading-relaxed">
                Le cours dure généralement une heure et nécessite un peu de
                matériel, l’accès à un mur ou surface équivalente (porte fermée,
                sans risque qu’elle ne s’ouvre…), un tapis de yoga ou une grande
                serviette pour s’isoler du sol.
              </p>
            </div>
            <div className={`${card} flex flex-col gap-2`}>
              <h3 className="text-lg font-semibold text-gray-900">
                Une tenue près du corps
              </h3>
              <p className="leading-relaxed">
                Portez une tenue confortable proche du corps pour que les balles
                adhèrent à la peau sous le vêtement, et pas seulement au tissu.
                L’idéal&nbsp;: un accès direct à la peau.
              </p>
            </div>
          </div>
        </section>

        <section
          id="materiel"
          aria-labelledby="materiel-title"
          className="flex scroll-mt-6 flex-col gap-6"
        >
          <div className="flex flex-col gap-2">
            <h2 id="materiel-title" className={sectionTitle}>
              Matériel nécessaire
            </h2>
            <p className="leading-relaxed text-gray-700">
              Pas encore équipé&nbsp;? Des objets du quotidien font l’affaire en
              attendant.
            </p>
          </div>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {equipment.map(({ name, fallback, Icon }) => (
              <li
                key={name}
                className={`${card} flex items-start gap-4 md:gap-5`}
              >
                <Icon className="shrink-0" />
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-lg leading-tight font-semibold text-gray-900">
                    {name}
                  </h3>
                  {fallback ? (
                    <p className="text-sm leading-relaxed text-gray-700">
                      À défaut&nbsp;: {fallback}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="acheter-title"
          className="flex flex-col gap-5 rounded-2xl bg-purple-100 p-6 md:p-8"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-1">
              <h2
                id="acheter-title"
                className="text-lg font-semibold text-purple-900"
              >
                Où acheter le matériel&nbsp;?
              </h2>
              <p className="leading-relaxed">
                Pas encore disponible dans les boutiques physiques en
                France&nbsp;: on le commande en ligne.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {shops.map(({ label, href, variant }) => (
                <Button
                  key={href}
                  as="a"
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  variant={variant}
                  colorScheme="purple"
                  // White gap so the focus ring stands out on the purple panel.
                  className="focus-visible:ring-offset-2"
                >
                  {label}
                  <NewTab />
                </Button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2 border-t border-purple-200 pt-4 md:flex-row md:items-baseline md:gap-6">
            <h3 className="shrink-0 text-sm font-semibold text-gray-700">
              Sur Amazon&nbsp;:
            </h3>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 md:gap-x-6">
              {amazonLinks.map(({ label, href }) => (
                <li key={href}>
                  <AnchorLink
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {label}
                    <NewTab />
                  </AnchorLink>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </main>
  );
}

export default YogaBallsRoute;
