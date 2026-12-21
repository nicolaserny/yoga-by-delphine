import LazyIllustration from "./lazyIllustration";
import hathaYogaUrl from "~/assets/illustrations/hatha-yoga.svg";
import runningYogaUrl from "~/assets/illustrations/running-yoga.svg";
import vinyasaYogaUrl from "~/assets/illustrations/vinyasa-yoga.svg";
import yogaBallesUrl from "~/assets/illustrations/yoga-balles.svg";

interface IllustrationProps {
  className?: string;
}

export const HathaYogaIllustration = ({ className }: IllustrationProps) => (
  <LazyIllustration
    src={hathaYogaUrl}
    alt="Illustration Hatha yoga"
    width={386}
    height={349}
    className={className}
  />
);

export const VinyasaYogaIllustration = ({ className }: IllustrationProps) => (
  <LazyIllustration
    src={vinyasaYogaUrl}
    alt="Illustration Vinyasa yoga"
    width={386}
    height={424}
    className={className}
  />
);

export const RunningYogaIllustration = ({ className }: IllustrationProps) => (
  <LazyIllustration
    src={runningYogaUrl}
    alt="Illustration Yoga pour runner"
    width={386}
    height={338}
    className={className}
  />
);

export const YogaBallesIllustration = ({ className }: IllustrationProps) => (
  <LazyIllustration
    src={yogaBallesUrl}
    alt="Illustration Yoga-balles"
    width={1024}
    height={1024}
    className={className}
  />
);
