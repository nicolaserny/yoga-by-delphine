import clsx from "clsx";

interface LazyIllustrationProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}

// Below-the-fold illustrations are served as cacheable SVG files instead of
// inline markup, to keep the HTML small. width/height match the SVG viewBox so
// the browser reserves the right space before the file loads (no layout shift).
const LazyIllustration = ({
  src,
  alt,
  width,
  height,
  className,
}: LazyIllustrationProps) => (
  <img
    src={src}
    alt={alt}
    width={width}
    height={height}
    loading="lazy"
    decoding="async"
    className={clsx("h-auto", className)}
  />
);

export default LazyIllustration;
