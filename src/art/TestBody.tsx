// The test body: an anatomical plate with the organs on view. It stands in
// for a human without being one. The zones below are drawn over the plate and
// only show while a system is changing.
// Art: CC BY-NC-SA 4.0 (see LICENSE-ART and body/SOURCES.md).

import type { BodyChange } from "../engine/game";
import type { BodySystem } from "../engine/types";
import plate from "./body/test-body.webp";

interface Props {
  changes: BodyChange[];
  /** Systems hit by an adverse effect get the denser hatch. */
  adverseSystems: BodySystem[];
  shutDown: boolean;
  label: (system: BodySystem) => string;
  title: string;
}

/** The plate is drawn at this size, in viewBox units. */
const PLATE = { width: 200, height: 420 };

/** An ellipse over one organ: centre, radii and an optional tilt in degrees. */
type Zone = [cx: number, cy: number, rx: number, ry: number, tilt?: number];

/** Where each system sits on the plate. */
const ZONES: Record<BodySystem, Zone[]> = {
  nervous: [[100.5, 18, 17, 12]], // brain
  metabolic: [[100, 67, 6, 3.5]], // thyroid, at the base of the neck
  respiratory: [
    [82, 105, 14, 25],
    [122, 105, 13, 25],
  ], // lungs
  cardiovascular: [[105, 108, 12, 16]], // heart
  immune: [[127.5, 141.5, 4, 7]], // spleen
  hepatic_renal: [
    [89, 141, 19, 14],
    [84, 162, 6, 9],
    [120, 162, 6, 9],
  ], // liver and both kidneys
  digestive: [
    [113, 142, 14, 10],
    [100, 181, 28, 22],
  ], // stomach and intestines
  reproductive: [[100, 222, 14, 8]], // lower pelvis
  skin: [[166, 181, 6, 26, -20]], // the plain forearm
  joints: [
    [80, 298, 9, 9],
    [120.5, 298, 9, 9],
    [47.5, 155, 7, 7],
  ], // knees and elbow
};

/** Where each system's leader line starts. */
const ANCHOR: Record<BodySystem, [number, number]> = {
  nervous: [112, 16],
  metabolic: [105, 67],
  respiratory: [128, 96],
  cardiovascular: [110, 108],
  immune: [129, 141],
  hepatic_renal: [122, 160],
  digestive: [118, 184],
  reproductive: [110, 222],
  skin: [169, 178],
  joints: [126, 298],
};

const LABEL_X = 218;

export function TestBody({ changes, adverseSystems, shutDown, label, title }: Props) {
  // One callout per system: when several variables change, show the largest.
  const active = new Map<BodySystem, BodyChange>();
  for (const change of changes) {
    const current = active.get(change.system);
    if (!current || Math.abs(change.delta) > Math.abs(current.delta)) {
      active.set(change.system, change);
    }
  }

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
      viewBox={`0 0 360 ${PLATE.height}`}
      role="img"
      aria-label={title}
    >
      <defs>
        <pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="3" className="hatch-line" />
        </pattern>
        <pattern id="cross-hatch" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <line x1="0" y1="0" x2="0" y2="2.6" className="hatch-line" />
          <line x1="0" y1="0" x2="2.6" y2="0" className="hatch-line" />
        </pattern>
      </defs>

      <g className="figure">
        <image href={plate} width={PLATE.width} height={PLATE.height} />
        {labelled.map((system) => (
          <g
            key={system}
            className={`zone${adverseSystems.includes(system) ? " is-adverse" : ""}`}
          >
            {ZONES[system].map(([cx, cy, rx, ry, tilt], index) => (
              <ellipse
                key={index}
                cx={cx}
                cy={cy}
                rx={rx}
                ry={ry}
                transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined}
              />
            ))}
          </g>
        ))}
      </g>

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
