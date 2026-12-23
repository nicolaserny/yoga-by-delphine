import type { ReactNode } from "react";

// Icons for the yoga-balles equipment list. Each is a 56px purple tile with a
// simple drawing of the item. They are decorative: the item name is the text.

interface IconProps {
  className?: string;
}

const Tile = ({ className, children }: IconProps & { children: ReactNode }) => (
  <svg
    viewBox="0 0 56 56"
    width="56"
    height="56"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    <rect width="56" height="56" rx="12" className="fill-purple-100" />
    {children}
  </svg>
);

export const BallPairIcon = ({ className }: IconProps) => (
  <Tile className={className}>
    <circle cx="21" cy="29" r="9" className="fill-purple-600" />
    <circle cx="35" cy="29" r="9" className="fill-purple-400" />
  </Tile>
);

export const AlphaBallIcon = ({ className }: IconProps) => (
  <Tile className={className}>
    <circle cx="28" cy="29" r="15" className="fill-purple-600" />
  </Tile>
);

export const CoregeousBallIcon = ({ className }: IconProps) => (
  <Tile className={className}>
    <circle cx="28" cy="29" r="18" className="fill-purple-300" />
    <path
      d="M13 25 Q28 19 43 25 M12 33 Q28 27 44 33"
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="stroke-purple-100"
    />
  </Tile>
);

export const BlockIcon = ({ className }: IconProps) => (
  <Tile className={className}>
    <rect
      x="14"
      y="20"
      width="28"
      height="18"
      rx="3"
      className="fill-purple-600"
    />
  </Tile>
);

export const StrapIcon = ({ className }: IconProps) => (
  <Tile className={className}>
    <path
      d="M12 37 C20 21 36 21 44 37"
      fill="none"
      strokeWidth="4"
      strokeLinecap="round"
      className="stroke-purple-600"
    />
    <rect
      x="24"
      y="17"
      width="8"
      height="10"
      rx="2"
      className="fill-purple-600"
    />
  </Tile>
);

export const BlanketIcon = ({ className }: IconProps) => (
  <Tile className={className}>
    <rect
      x="12"
      y="18"
      width="32"
      height="6"
      rx="3"
      className="fill-purple-600"
    />
    <rect
      x="12"
      y="26"
      width="32"
      height="6"
      rx="3"
      className="fill-purple-400"
    />
    <rect
      x="12"
      y="34"
      width="32"
      height="6"
      rx="3"
      className="fill-purple-300"
    />
  </Tile>
);
