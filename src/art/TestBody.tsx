// The test body, drawn as an artist's lay figure: it stands in for a human
// without being one. Art: CC BY-NC-SA 4.0 (see LICENSE-ART).

import type { BodyChange } from "../engine/game";
import type { BodySystem } from "../engine/types";

interface Props {
  changes: BodyChange[];
  /** Systems hit by an adverse effect get the denser hatch. */
  adverseSystems: BodySystem[];
  shutDown: boolean;
  label: (system: BodySystem) => string;
  title: string;
}

/** Where each system's leader line starts on the figure. */
const ANCHOR: Record<BodySystem, [number, number]> = {
  nervous: [118, 34],
  immune: [108, 70],
  respiratory: [128, 96],
  cardiovascular: [104, 112],
  hepatic_renal: [122, 164],
  digestive: [110, 184],
  metabolic: [100, 200],
  reproductive: [112, 226],
  skin: [158, 176],
  joints: [118, 320],
};

const LABEL_X = 196;

export function TestBody({ changes, adverseSystems, shutDown, label, title }: Props) {
  // One callout per system: when several variables change, show the largest.
  const active = new Map<BodySystem, BodyChange>();
  for (const change of changes) {
    const current = active.get(change.system);
    if (!current || Math.abs(change.delta) > Math.abs(current.delta)) {
      active.set(change.system, change);
    }
  }
  const zone = (system: BodySystem) =>
    `zone${active.has(system) ? " is-active" : ""}${
      adverseSystems.includes(system) ? " is-adverse" : ""
    }`;

  // Spread the labels evenly so two neighbouring systems never overlap.
  const labelled = (Object.keys(ANCHOR) as BodySystem[])
    .filter((system) => active.has(system))
    .sort((a, b) => ANCHOR[a][1] - ANCHOR[b][1]);
  const labelY = new Map<BodySystem, number>();
  let previous = -Infinity;
  for (const system of labelled) {
    const y = Math.max(ANCHOR[system][1], previous + 40);
    labelY.set(system, y);
    previous = y;
  }

  return (
    <svg
      className={`test-body${shutDown ? " is-shut-down" : ""}`}
      viewBox="0 0 340 430"
      role="img"
      aria-label={title}
    >
      <defs>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="5" className="hatch-line" />
        </pattern>
        <pattern id="cross-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="4" className="hatch-line" />
          <line x1="0" y1="0" x2="4" y2="0" className="hatch-line" />
        </pattern>
      </defs>

      {/* limbs sit behind the torso */}
      <g className="figure">
        <path d="M62 92 L46 150 L42 206" />
        <path d="M138 92 L154 150 L158 206" />
        <path className={`skin-patch ${zone("skin")}`} d="M147 152 L165 150 L166 204 L151 206 Z" />
        <path d="M86 246 L84 320 L84 396" />
        <path d="M114 246 L116 320 L116 396" />
        <path d="M70 404 C70 394 92 394 92 404 Z" />
        <path d="M108 404 C108 394 130 394 130 404 Z" />
        <circle cx="42" cy="212" r="7" />
        <circle cx="158" cy="212" r="7" />

        {/* torso blocks */}
        <path className={zone("respiratory")} d="M62 82 H138 L130 150 H70 Z" />
        <path className={zone("digestive")} d="M72 156 H128 L125 206 H75 Z" />
        <path className={zone("reproductive")} d="M74 212 H126 L118 240 H82 Z" />
        <path d="M92 58 H108 V82 H92 Z" />
        <ellipse className={zone("nervous")} cx="100" cy="34" rx="22" ry="27" />

        {/* organs */}
        <circle className={zone("cardiovascular")} cx="94" cy="112" r="10" />
        <ellipse className={zone("hepatic_renal")} cx="112" cy="166" rx="11" ry="7" />
        <circle className={zone("metabolic")} cx="92" cy="194" r="7" />
        <circle className={zone("immune")} cx="100" cy="70" r="5" />

        {/* ball joints */}
        <circle className="joint" cx="62" cy="90" r="7" />
        <circle className="joint" cx="138" cy="90" r="7" />
        <circle className="joint" cx="46" cy="150" r="6" />
        <circle className="joint" cx="154" cy="150" r="6" />
        <circle className="joint" cx="86" cy="246" r="7" />
        <circle className="joint" cx="114" cy="246" r="7" />
        <circle className={`joint ${zone("joints")}`} cx="84" cy="320" r="7" />
        <circle className={`joint ${zone("joints")}`} cx="116" cy="320" r="7" />
      </g>
      <path className="ground" d="M40 408 H160" />

      {/* leader lines and labels, as on an anatomical plate */}
      {labelled.map((system) => {
        const [x, y] = ANCHOR[system];
        const ly = labelY.get(system)!;
        const change = active.get(system)!;
        return (
          <g key={system} className="callout">
            <path d={`M${x} ${y} L${LABEL_X - 8} ${ly} H${LABEL_X - 2}`} />
            <circle cx={x} cy={y} r="1.8" />
            <text x={LABEL_X} y={ly + 6}>
              {label(system)}
            </text>
            <text className="callout-delta" x={LABEL_X} y={ly + 25}>
              {change.delta > 0 ? "▲" : "▼"} {Math.abs(change.delta)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
