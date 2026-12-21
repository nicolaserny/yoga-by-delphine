import type { MetaFunction } from "react-router";
import {
  LandingBlock,
  BenefitsSection,
  YogaInfoBlock,
  ClassFormatSection,
} from "~/components";
import { getSeo, getUrl } from "~/utils/seo";

export const meta: MetaFunction = ({ location }) => {
  return [
    ...getSeo({
      title: "Pratiquer le yoga avec Delphine Leblanc",
      description:
        "Cours de yoga à Issy-les-Moulineaux et en ligne sur Zoom avec Delphine Leblanc : hatha, vinyasa, yoga doux, yoga-balles et yoga pour runner. Tous niveaux.",
      url: getUrl(location),
    }),
  ];
};

export default function Index() {
  return (
    <main className="w-full">
      <LandingBlock />
      <BenefitsSection />
      <YogaInfoBlock />
      <ClassFormatSection />
    </main>
  );
}
