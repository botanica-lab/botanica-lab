// Broti, the botanist robot. Art: CC BY-NC-SA 4.0 (see LICENSE-ART).

import { brotiArt, type BrotiMood } from "./broti/index";

interface Props {
  /** 0 to 3. The sprout in the dome grows as the encyclopedia fills. */
  growth: 0 | 1 | 2 | 3;
  mood?: BrotiMood;
  title: string;
}

export function Broti({ growth, mood, title }: Props) {
  const url = brotiArt(growth, mood);
  if (url) return <img className="broti" src={url} alt={title} />;
  return <BrotiSketch growth={growth} title={title} />;
}

/** Line-drawn stand-in, used only if no illustration is available. */
function BrotiSketch({ growth, title }: { growth: 0 | 1 | 2 | 3; title: string }) {
  return (
    <svg className="broti" viewBox="0 -8 120 178" role="img" aria-label={title}>
      {/* glass dome */}
      <path className="glass" d="M32 62 C32 -18 88 -18 88 62 Z" />
      <path className="glint" d="M40 46 C40 28 45 16 52 10" />

      {/* sprout: the only living colour on the sheet */}
      <g className="sprout">
        <path d="M60 58 C59 48 61 40 60 30" />
        {growth >= 1 && (
          <>
            <path className="leaf" d="M60 44 C50 44 44 38 43 30 C52 30 59 35 60 44 Z" />
            <path className="leaf" d="M60 40 C70 40 76 34 77 26 C68 26 61 31 60 40 Z" />
          </>
        )}
        {growth >= 2 && (
          <>
            <path className="leaf" d="M60 34 C53 33 49 27 49 20 C56 21 60 27 60 34 Z" />
            <path className="leaf" d="M60 31 C67 30 71 24 71 17 C64 18 60 24 60 31 Z" />
          </>
        )}
        {growth >= 3 && (
          <g className="bloom">
            <circle cx="60" cy="14" r="3.2" />
            <circle cx="54.5" cy="12" r="3.2" />
            <circle cx="65.5" cy="12" r="3.2" />
            <circle cx="57" cy="7" r="3.2" />
            <circle cx="63" cy="7" r="3.2" />
            <circle className="bloom-heart" cx="60" cy="10.5" r="2" />
          </g>
        )}
      </g>

      {/* body */}
      <rect className="brass" x="26" y="62" width="68" height="64" rx="14" />
      <path className="seam" d="M26 76 H94" />
      <circle className="eye" cx="46" cy="94" r="8" />
      <circle className="eye" cx="74" cy="94" r="8" />
      <circle className="pupil" cx="47.5" cy="95" r="3" />
      <circle className="pupil" cx="75.5" cy="95" r="3" />
      <path className="seam" d="M50 113 Q60 119 70 113" />
      <circle className="rivet" cx="33" cy="69" r="1.4" />
      <circle className="rivet" cx="87" cy="69" r="1.4" />

      {/* arms */}
      <path className="limb" d="M26 88 C14 90 12 102 16 112" />
      <path className="limb" d="M94 88 C106 90 108 102 104 112" />
      <circle className="brass" cx="16" cy="115" r="4.5" />
      <circle className="brass" cx="104" cy="115" r="4.5" />

      {/* legs and feet */}
      <path className="limb" d="M46 126 V144" />
      <path className="limb" d="M74 126 V144" />
      <path className="brass" d="M34 152 C34 143 58 143 58 152 Z" />
      <path className="brass" d="M62 152 C62 143 86 143 86 152 Z" />
      <path className="ground" d="M18 156 H102" />
    </svg>
  );
}
