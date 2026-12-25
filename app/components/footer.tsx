import { Link } from "react-router";
import { getPolicyPath, policies } from "~/utils/policies";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const socialLinks = [
    {
      href: "https://www.instagram.com/delphineleblancyoga/",
      label: "Instagram de Delphine (nouvel onglet)",
      icon: (
        <svg
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="h-5 w-5"
        >
          <path
            d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
            className="fill-current"
          />
        </svg>
      ),
    },
    {
      href: "https://www.youtube.com/@delphineleblancyoga",
      label: "Chaîne YouTube de Delphine (nouvel onglet)",
      icon: (
        <svg
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="h-5 w-5"
        >
          <path
            d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
            className="fill-current"
          />
        </svg>
      ),
    },
    {
      href: "https://www.facebook.com/delphineleblancyoga",
      label: "Page Facebook de Delphine (nouvel onglet)",
      icon: (
        <svg
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="h-5 w-5"
        >
          <path
            d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
            className="fill-current"
          />
        </svg>
      ),
    },
  ];

  const columns = [
    {
      title: "Cours",
      label: "Navigation des cours",
      links: [
        { to: "/schedule", label: "Programme" },
        { to: "/gift-cards", label: "Cartes-cadeaux" },
        { to: "/yoga-balles", label: "Yoga-balles" },
      ],
    },
    {
      title: "Découvrir",
      label: "Navigation de découverte",
      links: [
        { to: "/about", label: "À propos" },
        { to: "/videos", label: "Vidéos" },
        { to: "/contact", label: "Contact" },
      ],
    },
  ];

  const linkClass =
    "flex min-h-11 items-center rounded-sm text-purple-200 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-purple-300 focus-visible:outline-hidden";

  return (
    <footer
      className="to-purple-1000 w-full bg-gradient-to-b from-purple-900 pt-9 pb-5 md:pt-12 lg:pt-14 lg:pb-6"
      aria-label="Pied de page"
    >
      <div className="mx-8 lg:mx-20 xl:mx-0">
        <div className="width-constraints">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.25rem),1fr))] gap-x-6 gap-y-7 border-b border-purple-700 pb-4 md:grid-cols-[2fr_1fr_1fr] md:gap-x-10 md:pb-6 lg:gap-x-16 lg:pb-8">
            <div className="col-span-full flex flex-col gap-3 md:col-span-1 md:gap-4">
              <span className="font-sans text-xl font-semibold text-white md:text-2xl">
                Yoga <span className="text-purple-300">by</span> Delphine
              </span>
              <p className="text-base leading-normal text-balance text-purple-200">
                Le yoga qui vous fait bouger, respirer et briller
              </p>
              <ul className="flex gap-3" aria-label="Réseaux sociaux">
                {socialLinks.map((social) => (
                  <li key={social.label}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-purple-700 text-white transition-colors hover:bg-purple-500 focus-visible:ring-2 focus-visible:ring-purple-300 focus-visible:ring-offset-2 focus-visible:ring-offset-purple-900 focus-visible:outline-hidden"
                      aria-label={social.label}
                    >
                      {social.icon}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {columns.map(({ title, label, links }) => (
              <nav key={title} aria-label={label}>
                <h2 className="mb-2 text-base font-semibold text-white">
                  {title}
                </h2>
                <ul>
                  {links.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className={`${linkClass} text-base lg:min-h-9`}
                        prefetch="intent"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <div className="flex flex-col gap-3 pt-2 md:flex-row-reverse md:flex-wrap md:items-center md:justify-between md:gap-6 md:pt-3">
            <nav aria-label="Informations légales">
              <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.25rem),1fr))] gap-x-6 md:flex md:flex-wrap lg:gap-x-7">
                {policies.map(({ slug, shortTitle }) => (
                  <li key={slug}>
                    <Link
                      to={getPolicyPath(slug)}
                      className={`${linkClass} text-sm`}
                      prefetch="intent"
                    >
                      {shortTitle}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <p className="shrink-0 text-sm text-purple-200">
              © {currentYear} Yoga by Delphine
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
