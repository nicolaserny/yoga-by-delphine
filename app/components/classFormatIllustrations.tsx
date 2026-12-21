import LazyIllustration from "./lazyIllustration";
import onlineYogaUrl from "~/assets/illustrations/online-yoga.svg";
import studioYogaUrl from "~/assets/illustrations/studio-yoga.svg";

interface IllustrationProps {
  className?: string;
}

export const OnlineYogaIllustration = ({ className }: IllustrationProps) => (
  <LazyIllustration
    src={onlineYogaUrl}
    alt="Illustration cours de yoga en ligne sur Zoom"
    width={660}
    height={454}
    className={className}
  />
);

export const StudioIllustration = ({ className }: IllustrationProps) => (
  <LazyIllustration
    src={studioYogaUrl}
    alt="Illustration cours de yoga en studio"
    width={703}
    height={476}
    className={className}
  />
);
