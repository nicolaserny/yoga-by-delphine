import clsx from "clsx";
import { Link, type MetaFunction } from "react-router";
import { BlurrableImage } from "~/components";
import AnchorLink from "~/components/anchorLink";
import Button from "~/components/button";
import { blurDataUrls } from "~/generated/blurDataUrls";
import { getImgProps, images, type ImageBuilder } from "~/images";
import { getSeo, getUrl, siteUrl } from "~/utils/seo";

export const meta: MetaFunction = ({ location }) => {
  const url = getUrl(location);
  return [
    ...getSeo({
      title: "Delphine, professeur de Yoga",
      description:
        "Delphine Leblanc, professeur de yoga formée à l'École française du yoga : hatha, vinyasa, LYT, yoga pour runner et yoga-balles. Découvrez son parcours.",
      url,
    }),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        url,
        inLanguage: "fr",
        mainEntity: {
          "@type": "Person",
          "@id": `${siteUrl}/about#delphine`,
          url,
          name: "Delphine Leblanc",
          jobTitle: "Professeur de yoga",
          image: images["profile-4"]({
            quality: "auto",
            format: "auto",
            resize: { width: 1100 },
          }),
          knowsAbout: [
            "Hatha yoga",
            "Vinyasa yoga",
            "LYT yoga",
            "Yoga pour runner",
            "Yoga-balles",
          ],
          alumniOf: {
            "@type": "EducationalOrganization",
            name: "École française du yoga",
            url: "https://ecolefrancaisedeyoga.fr",
          },
          worksFor: { "@id": `${siteUrl}/#business` },
          sameAs: [
            "https://www.instagram.com/delphineleblancyoga/",
            "https://www.facebook.com/delphineleblancyoga",
            "https://www.youtube.com/@delphineleblancyoga",
          ],
        },
      },
    },
  ];
};

interface ListEntry {
  before?: string;
  link?: { label: string; href: string };
  after?: string;
}

const influences: ListEntry[] = [
  { before: "Hatha yoga, vinyasa yoga" },
  {
    link: {
      label: "CSV (core strength vinyasa)",
      href: "https://yogaforlifeonline.com/the-yoga-teacher-revolution-training/",
    },
    after: " yoga et yoga shred",
  },
  { before: "LYT yoga method" },
  {
    link: {
      label: "Primal vinyasa yoga",
      href: "https://primalvinyasayoga.com/",
    },
  },
  {
    link: {
      label: "Budokon yoga",
      href: "https://budokonacademy.thinkific.com/",
    },
  },
  { link: { label: "Animal flow", href: "https://animalflow.com/" } },
];

const formations: ListEntry[] = [
  {
    before: "Hatha yoga : ",
    link: {
      label: "EFY, école française du yoga",
      href: "https://ecolefrancaisedeyoga.fr",
    },
  },
  {
    before: "Yoga alchimique, avec ",
    link: { label: "Mira Jamadi", href: "https://www.dayogaschool.com" },
  },
  {
    link: { label: "Yoga pour runner", href: "https://www.running-yogis.com" },
    after: " avec Bénédicte Opsomer",
  },
  {
    link: { label: "LYT yoga", href: "https://lytyoga.com/teacher-training/" },
    after: " avec Lara Heimann",
  },
  {
    link: { label: "Diva yoga", href: "https://universitedeyoga.com/" },
    after: " avec Maryse Lehoux",
  },
  {
    link: {
      label: "Yoga balles",
      href: "https://universitedeyoga.com/balles/",
    },
    after: " avec Mireille Martel et Julie Cadorette",
  },
];

const CheckBadge = () => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    aria-hidden="true"
    focusable="false"
    className="mt-0.5 flex-none text-purple-600 xl:mt-[3px]"
  >
    <circle cx="12" cy="12" r="11" fill="currentColor" />
    <path
      d="M7 12.5l3.5 3.5L17 9"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface ListCardProps {
  id: string;
  title: string;
  entries: ListEntry[];
}

const ListCard = ({ id, title, entries }: ListCardProps) => (
  <section
    aria-labelledby={id}
    className="row-span-2 grid grid-rows-subgrid gap-y-6 rounded-2xl bg-white px-5 py-8 shadow-[0_1px_3px_rgba(16,42,67,0.1)] lg:px-8 lg:py-10"
  >
    <h2 id={id} className="text-xl font-semibold text-gray-900 lg:text-2xl">
      {title}
    </h2>
    <ul className="flex flex-col gap-4 text-base leading-normal xl:text-lg">
      {entries.map(({ before, link, after }) => (
        <li
          key={`${before ?? ""}${link?.label ?? ""}${after ?? ""}`}
          className="flex items-start gap-4"
        >
          <CheckBadge />
          <span>
            {before}
            {link ? (
              <AnchorLink
                href={link.href}
                target="_blank"
                rel="noreferrer noopener"
                size="base"
                responsive={true}
                // Links get w-max from Button; let long labels wrap instead.
                className="w-auto!"
              >
                {link.label}
                <span className="sr-only"> (nouvel onglet)</span>
              </AnchorLink>
            ) : null}
            {after}
          </span>
        </li>
      ))}
    </ul>
  </section>
);

interface PhotoProps {
  image: ImageBuilder;
  className: string;
  imgClassName?: string;
  sizes: string[];
  /** Above-the-fold image: fetch it first and show it without waiting for hydration. */
  priority?: boolean;
}

const Photo = ({
  image,
  className,
  imgClassName,
  sizes,
  priority = false,
}: PhotoProps) => {
  const img = (
    <img
      className={clsx(
        "absolute inset-0 h-full w-full object-cover",
        imgClassName,
      )}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      {...getImgProps(image, {
        widths: [280, 560, 840, 1100, 1650],
        sizes,
      })}
      alt={image.alt}
    />
  );
  const wrapperClassName = clsx("relative overflow-hidden", className);

  if (priority) {
    return <div className={wrapperClassName}>{img}</div>;
  }
  return (
    <BlurrableImage
      className={wrapperClassName}
      blurDataUrl={blurDataUrls[image.id as keyof typeof blurDataUrls]}
      img={img}
    />
  );
};

function About() {
  return (
    <main className="width-constraints mt-6 mb-14 flex flex-col gap-10 md:mt-10 md:gap-14 lg:mt-16 lg:mb-20 lg:gap-20">
      <section className="grid items-center gap-8 md:grid-cols-[3fr_2fr] lg:gap-16">
        <div className="flex flex-col items-start gap-6">
          <h1 className="text-[clamp(1.625rem,7.6vw,1.875rem)] leading-tight font-semibold text-balance text-gray-900 md:text-4xl lg:text-[2.5rem] xl:text-5xl">
            Je suis Delphine, professeur de Yoga...
          </h1>
          <div aria-hidden="true" className="h-1 w-16 rounded bg-purple-600" />
          <h2 className="text-2xl font-semibold text-balance text-purple-700">
            Le yoga est un style de vie
          </h2>
          <p className="max-w-130 text-lg leading-relaxed md:text-xl">
            Mes cours représentent ma pratique personnelle. Ils évoluent donc
            avec ce que j'explore, découvre et expérimente.
          </p>
          <Button
            as={Link}
            to="/schedule"
            prefetch="intent"
            variant="solid"
            colorScheme="purple"
          >
            Voir le programme
          </Button>
        </div>
        <div className="relative pb-6 pl-6">
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 size-[70%] rounded-3xl bg-purple-100"
          />
          <Photo
            image={images["profile-4"]}
            className="aspect-[4/5] rounded-2xl shadow-[0_10px_25px_rgba(16,42,67,0.15)]"
            imgClassName="object-[50%_35%]"
            priority
            sizes={[
              "(max-width: 767px) 100vw",
              "(max-width: 1023px) calc(40vw - 62px)",
              "(max-width: 1279px) calc(40vw - 114px)",
              "430px",
            ]}
          />
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2 lg:gap-8">
        <ListCard
          id="influences-title"
          title="Mes influences actuelles"
          entries={influences}
        />
        <ListCard
          id="formations-title"
          title="Mes formations"
          entries={formations}
        />
      </div>

      <section
        aria-label="Photos de Delphine"
        className="grid gap-5 sm:grid-cols-2 lg:gap-8"
      >
        <Photo
          image={images["profile-2"]}
          className="aspect-square rounded-2xl"
          imgClassName="object-[50%_30%]"
          sizes={[
            "(max-width: 639px) 100vw",
            "(max-width: 1279px) 50vw",
            "600px",
          ]}
        />
        <Photo
          image={images["profile-3"]}
          className="aspect-square rounded-2xl"
          imgClassName="object-[50%_40%]"
          sizes={[
            "(max-width: 639px) 100vw",
            "(max-width: 1279px) 50vw",
            "600px",
          ]}
        />
      </section>
    </main>
  );
}

export default About;
