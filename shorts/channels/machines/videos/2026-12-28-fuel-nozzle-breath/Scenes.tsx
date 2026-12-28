import type { CSSProperties, ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

type P = k.Projection;
type XZ = [number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const AIR = "#0A5FBF"; // the palette accent, which cannot be read while modules load
const AIR_PALE = "#BFE0FF";
const FUEL = "#EFA93A";
const FUEL_DEEP = "#D98A1B";
const LATCH = "#C8321F";
const METAL = { front: "#D3DFD9", top: "#F3F7F5", side: "#B9C6C0", back: "#93A39C" };

/* ---------- camera: the cut plane is y = 0, x runs to the right along the handle, z is up ---------- */

const AZIMUTH = 62, ELEVATION = 22;
const E = (ELEVATION * Math.PI) / 180;
type Shot = { x: number; z: number; scale: number };
const camera = ({ x, z, scale }: Shot, screenY = 745): P => {
  const base: P = { origin: [0, 0], scale, azimuth: AZIMUTH, elevation: ELEVATION };
  const [sx, sy] = k.iso([x, 0, z], base);
  return { ...base, origin: [540 - sx, screenY - sy] };
};
const between = (a: Shot, b: Shot, t: number): Shot =>
  ({ x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), scale: a.scale * (b.scale / a.scale) ** t });

/** Outline in the x-z plane at depth y. */
const flat = (p: P, poly: XZ[], y = 0, closed = true) => k.pathOf(poly.map(([x, z]) => k.iso([x, y, z], p)), closed);
const areaOf = (poly: XZ[]) => poly.reduce((sum, [x, z], i) => { const [u, w] = poly[(i + 1) % poly.length]; return sum + x * w - u * z; }, 0);

/** The edges of an outline, swept from y0 to y1, that face the viewer. `inward`: the walls of a hollow. */
const Sides = ({ p, poly, y0, y1, inward = false, top, side, stroke = 0 }: { p: P; poly: XZ[]; y0: number; y1: number; inward?: boolean; top: string; side: string; stroke?: number }) => {
  const [vx] = k.towardViewer(p);
  const turn = Math.sign(areaOf(poly)) * (inward ? -1 : 1);
  return <>{poly.map(([x, z], i) => {
    const [u, w] = poly[(i + 1) % poly.length];
    const l = Math.hypot(u - x, w - z) || 1;
    const nx = ((w - z) / l) * turn, nz = (-(u - x) / l) * turn;
    if (nx * vx * Math.cos(E) + nz * Math.sin(E) <= 0.001) return null;
    const color = nz > 0.5 ? top : side;
    return <path key={i} d={k.pathOf([[x, y0, z], [u, y0, w], [u, y1, w], [x, y1, z]].map((q) => k.iso(q as k.Point3, p)), true)} fill={color} stroke={stroke ? palette.ink : color} strokeWidth={stroke || 1} strokeLinejoin="round" />;
  })}</>;
};

const Plate = ({ p, poly, y0, y1, front, top, side }: { p: P; poly: XZ[]; y0: number; y1: number; front: string; top: string; side: string }) => (
  <g strokeLinejoin="round">
    <Sides p={p} poly={poly} y0={y0} y1={y1} top={top} side={side} stroke={3} />
    <path d={flat(p, poly, y1)} fill={front} stroke={palette.ink} strokeWidth={3} />
  </g>
);

/** A hollow in the cut face, with its back wall, and optionally filled. */
const Hollow = ({ p, id, poly, depth, fill, fillOpacity = 0.86, children }: { p: P; id: string; poly: XZ[]; depth: number; fill?: string; fillOpacity?: number; children?: ReactNode }) => (
  <>
    <clipPath id={id}><path d={flat(p, poly)} /></clipPath>
    <g clipPath={`url(#${id})`}>
      <path d={flat(p, poly)} fill={METAL.back} />
      <Sides p={p} poly={poly} y0={-depth} y1={0} inward top="#CFD9D4" side="#7D8D86" />
      {fill && <path d={flat(p, poly)} fill={fill} opacity={fillOpacity} />}
      {children}
    </g>
    <path d={flat(p, poly)} fill="none" stroke={palette.ink} strokeWidth={3.5} strokeLinejoin="round" />
  </>
);

const Raw = ({ html }: { html: string }) => <g dangerouslySetInnerHTML={{ __html: html }} />;
const Tint = ({ shades, children }: { shades: string[]; children: ReactNode }) => (
  <g style={{
    "--anatomy-shade-0": shades[0], "--anatomy-shade-1": shades[1], "--anatomy-shade-2": shades[2], "--anatomy-shade-3": shades[3],
    "--anatomy-top": shades[4], "--anatomy-paper": shades[2], "--anatomy-hi": palette.ink, "--anatomy-mid": palette.ink, "--anatomy-faint": palette.ink,
  } as CSSProperties}>{children}</g>
);
const STEEL = ["#8E9AA0", "#A2ADB2", "#B7C0C4", "#CCD3D6", "#E4E9EB"];
const post = (x: number, r: number, z: number, h: number, p: P) => k.solidSvg(k.cylinder(x, 0, r, z, h, p, 48));

/* ---------- the nozzle ---------- */

const DEPTH = 26;
const BODY: XZ[] = [[-142, -16], [-142, 62], [-120, 94], [-4, 94], [12, 76], [60, 76], [92, 54], [232, 50], [232, 10], [92, 10], [58, -20], [-76, -20], [-100, -16]];
const PASSAGE: XZ[] = [
  [232, 40], [52, 40], [52, 66], [8, 66], [8, 16], [20, 16], [20, 10], [-78, 10], [-100, 4], [-110, 4], [-134, 10], [-143, 10],
  [-143, -10], [-134, -10], [-110, -4], [-100, -4], [-78, -10], [48, -10], [48, 10], [40, 10], [40, 16], [52, 16], [52, 22], [232, 22],
];
const PIN_X = -55;
const SLEEVE: XZ[] = [[-73, -10], [-73, 10], [-37, 10], [-37, -10]];
const BORE: XZ[] = [[-63, -20.2], [-63, 26], [-68, 26], [-68, 46], [-88, 46], [-88, 86], [-22, 86], [-22, 46], [-42, 46], [-42, 26], [-47, 26], [-47, -20.2]];

const BEND = (38 * Math.PI) / 180, R = 90, STRAIGHT = 130;
const ARC = BEND * R, LONG = ARC + STRAIGHT;
/** Point at distance s along the spout, `off` above its centreline. */
const spoutAt = (s: number, off = 0): XZ => {
  const a = Math.min(Math.max(s, 0) / R, BEND);
  const on: XZ = [-138 - R * Math.sin(a), -R + R * Math.cos(a)];
  const rest = s < 0 ? s : Math.max(0, s - ARC);
  return [on[0] - rest * Math.cos(a) - off * Math.sin(a), on[1] - rest * Math.sin(a) + off * Math.cos(a)];
};
const range = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n));
const band = (from: number, to: number, half: number, n = 30): XZ[] =>
  [...range(from, to, n).map((s) => spoutAt(s, half)), ...range(to, from, n).map((s) => spoutAt(s, -half))];
const SPOUT = band(-3, LONG, 13);
const SPOUT_IN = band(-5, LONG + 0.5, 10);
const HOLE_S = LONG - 13;
const HOLE = spoutAt(HOLE_S, -13);

const PIPE_FROM = ARC + 62, PIPE_TO = LONG + 420;
const PIPE = band(PIPE_FROM, PIPE_TO, 33, 1), PIPE_IN = band(PIPE_FROM - 0.5, PIPE_TO, 27, 1);

/** The part of a polygon below height z. */
const below = (poly: XZ[], z: number): XZ[] => poly.flatMap((a, i) => {
  const b = poly[(i + 1) % poly.length];
  const out: XZ[] = a[1] <= z ? [a] : [];
  if ((a[1] <= z) !== (b[1] <= z)) out.push([mix(a[0], b[0], (z - a[1]) / (b[1] - a[1])), z]);
  return out;
});

/* paths with a speed at each point; fuel runs fast where the passage is narrow */
type Way = { at: (t: number) => { point: XZ; ahead: XZ; speed: number }; total: number };
const way = (stops: [XZ, number][]): Way => {
  const times = [0];
  stops.slice(1).forEach(([q, v], i) => { const [a, u] = stops[i]; times.push(times[i] + Math.hypot(q[0] - a[0], q[1] - a[1]) / ((u + v) / 2)); });
  const total = times[times.length - 1];
  const at = (t: number) => {
    const i = Math.max(0, Math.min(stops.length - 2, times.findIndex((x) => x > t) - 1));
    const f = (t - times[i]) / (times[i + 1] - times[i]);
    const [a, u] = stops[i], [b, v] = stops[i + 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { point: [mix(a[0], b[0], f), mix(a[1], b[1], f)] as XZ, ahead: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as XZ, speed: mix(u, v, f) };
  };
  return { at, total };
};
const fuelWay = (off: number) => way([
  [[232, 31 + off * 0.8], 1], [[60, 31 + off * 0.8], 1], [[48, 24], 1.1], [[36 + off, 13], 1.2], [[20, off], 1], [[-78, off], 1],
  [[-100, off * 0.4], 2.5], [[-110, off * 0.4], 2.5], [[-134, off], 1], ...range(0, LONG, 24).map((s): [XZ, number] => [spoutAt(s, off), 1]),
  [spoutAt(LONG + 24, off - 5), 1.1], [spoutAt(LONG + 60, off * 0.6 - 18), 1.2], [spoutAt(PIPE_TO, off * 0.6 - 20), 1.3],
]);
const FUEL_WAYS = [-5.5, 0, 5.5].map(fuelWay);
const TUBE: XZ[] = [HOLE, spoutAt(HOLE_S - 5, -6), ...range(HOLE_S - 12, 34, 14).map((s) => spoutAt(s, -5.5)), spoutAt(18, -1), [-141, 4], [-129, 12], [-129, 80], [-86, 80]];
const DUCT: XZ[] = [[-86, 64], [-105, 64], [-105, 3]];
const AIR_WAY = way([...TUBE, [-62, 78] as XZ, [-62, 70] as XZ, ...DUCT].map((q): [XZ, number] => [q, 1.5]));

const PIVOT_Z = -44, HAND: XZ = [200, -14], STEM_X = 30;
/** 0 to 1 as the disc rises, 0 to 1 as the balls slip in, 0 to 1 as the plunger falls. */
type State = {
  lift?: number; balls?: number; drop?: number;
  /** Frames of flow so far: it stops growing when the flow stops. */ clock: number; airClock?: number;
  flowing?: number; air?: number; suction?: number; level?: number; cover?: number;
};

const Ball = ({ p, x, z, y = 0 }: { p: P; x: number; z: number; y?: number }) => {
  const [cx, cy] = k.iso([x, y, z], p), r = 3.4 * p.scale;
  return <g><circle cx={cx} cy={cy} r={r} fill={FUEL} stroke={palette.ink} strokeWidth={3} /><circle cx={cx - r * 0.3} cy={cy - r * 0.35} r={r * 0.28} fill="#FFFFFF" /></g>;
};

const Nozzle = ({ p, lift = 0, balls = 0, drop = 0, clock, airClock = clock, flowing = 1, air = 1, suction = 0, level = -400, cover = 0 }: State & { p: P }) => {
  const u = p.scale;
  const line = (points: XZ[], w: number, color: string, extra: object = {}) =>
    <path d={flat(p, points, 0, false)} fill="none" stroke={color} strokeWidth={w * u} strokeLinejoin="round" {...extra} />;
  const pivot = PIVOT_Z - 15 * drop;
  const leverZ = (x: number) => mix(pivot, HAND[1], (x - PIN_X) / (HAND[0] - PIN_X));
  const stem = leverZ(STEM_X);
  const open = Math.max(0, stem - PIVOT_Z);
  const seat = 16 + open;

  const mid = 49 + 14 * lift;
  const disc = range(0, 1, 24).map((t): XZ => [mix(-88, -22, t), 56 + (mid - 56) * Math.min(1, Math.sin(Math.PI * t) * 1.35)]);
  const coil = range(0, 1, 100).map((t) => { const a = t * Math.PI * 9; return k.iso([STEM_X + 9 * Math.sin(a), 9 * Math.cos(a), mix(seat + 6, 65, t)], p); });
  const fuel = (from: number, to: number) => FUEL_WAYS.flatMap((w, lane) => {
    const gap = 17, n = Math.floor(w.total / gap);
    return range(0, n - 1, n - 1).map((i) => {
      const { point, ahead, speed } = w.at((i * gap + lane * 6 + clock * 1.7) % w.total);
      if (point[0] < from || point[0] > to) return null;
      const l = 3.2 * speed;
      return <path key={`${lane}-${i}`} d={flat(p, [[point[0] - ahead[0] * l, point[1] - ahead[1] * l], point], 0, false)} stroke="#FFF6DF" strokeWidth={1.5 * u} strokeLinecap="round" opacity={0.25 + 0.75 * flowing} />;
    });
  });
  const pool = below(PIPE_IN, level);
  const surface = pool.filter(([, z]) => Math.abs(z - level) < 1e-6).map(([x]) => x);
  const stream = range(LONG - 2, PIPE_TO, 30).map((s) => spoutAt(s, interpolate(s, [LONG, LONG + 24, LONG + 60], [0, -5, -18], clamp)));
  const tipX = spoutAt(LONG)[0];
  const [hx, hy] = k.iso([HOLE[0], 0, HOLE[1]], p);

  return (
    <g strokeLinecap="round">
      {/* filler pipe of the car, cut open */}
      <Sides p={p} poly={PIPE} y0={-33} y1={0} top="#D3DDD8" side="#9DADA6" stroke={3} />
      <path d={flat(p, PIPE)} fill="#C5D1CB" stroke={palette.ink} strokeWidth={3} />
      <Hollow p={p} id="pipe" poly={PIPE_IN} depth={27}>
        {flowing > 0.01 && <g opacity={flowing}>{line(stream, 15, FUEL)}{fuel(-1000, tipX)}</g>}
        {pool.length > 2 && <path d={flat(p, pool)} fill={FUEL} stroke={FUEL_DEEP} strokeWidth={4} />}
        {surface.length === 2 && <path d={k.pathOf([[surface[0], 0], [surface[1], 0], [surface[1], -27], [surface[0], -27]].map(([x, y]) => k.iso([x, y, level], p)), true)} fill="#F9CB7E" stroke={FUEL_DEEP} strokeWidth={3} strokeLinejoin="round" />}
      </Hollow>

      {/* spout */}
      <Sides p={p} poly={SPOUT} y0={-13} y1={0} top={METAL.top} side={METAL.side} />
      <path d={flat(p, SPOUT)} fill={METAL.front} stroke={palette.ink} strokeWidth={3.5} />
      <Hollow p={p} id="spout" poly={SPOUT_IN} depth={10} fill={FUEL} />

      {/* hose and lever guard */}
      {([[31, palette.ink], [28, "#3C4A45"]] as const).map(([w, c]) => <g key={w}>{line([[232, 30], [270, 28], [296, 14], [312, -14], [320, -60], [322, -260]], w, c)}</g>)}
      {([[10, palette.ink], [7.6, "#8FA098"]] as const).map(([w, c]) => <g key={w}>{line([[-22, -20], [-20, -66], [-10, -76], [196, -62], [214, -48], [214, 10]], w, c)}</g>)}

      {/* body */}
      <Sides p={p} poly={BODY} y0={-DEPTH} y1={0} top="#EEF4F1" side={METAL.side} stroke={3} />
      <path d={flat(p, BODY)} fill={METAL.front} stroke={palette.ink} strokeWidth={4} />
      <Hollow p={p} id="passage" poly={PASSAGE} depth={DEPTH} fill={FUEL} />
      <path d={flat(p, [[-146, 9.5], [-139, 9.5], [-139, -9.5], [-146, -9.5]])} fill={FUEL} />
      {fuel(tipX, 1000)}
      <path d={flat(p, SLEEVE)} fill={METAL.front} />
      <path d={flat(p, [SLEEVE[0], SLEEVE[1]], 0, false) + flat(p, [SLEEVE[2], SLEEVE[3]], 0, false)} stroke={palette.ink} strokeWidth={3.5} />
      <Hollow p={p} id="bore" poly={BORE} depth={16}>
        <path d={flat(p, [...disc, [-22, 87], [-88, 87]])} fill={AIR_PALE} opacity={0.92} />
        <path d={flat(p, [...disc, [-22, 87], [-88, 87]])} fill={AIR} opacity={0.6 * suction} />
      </Hollow>

      {/* air tube and suction duct */}
      {[TUBE, DUCT].map((d, i) => <g key={i}>{line(d, 6.4, palette.ink, { strokeLinecap: "butt" })}{line(d, 4.6, AIR_PALE, { strokeLinecap: "butt" })}{line(d, 4.6, AIR, { strokeLinecap: "butt", opacity: 0.6 * suction })}</g>)}
      {air > 0 && range(0, 27, 27).map((i) => {
        const { point } = AIR_WAY.at((((i + airClock / 14) / 28) % 1) * AIR_WAY.total);
        const [x, y] = k.iso([point[0], 0, point[1]], p);
        return <circle key={i} cx={x} cy={y} r={1.75 * u} fill={AIR} opacity={air} />;
      })}
      <circle cx={hx} cy={hy} r={3.1 * u} fill={level > HOLE[1] ? FUEL_DEEP : AIR} stroke={palette.ink} strokeWidth={3} />

      {/* latch: hollow plunger, pin, three balls */}
      <Plate p={p} poly={[[-62.6, pivot - 6], [-62.6, 20 - 15 * drop], [-47.4, 20 - 15 * drop], [-47.4, pivot - 6]]} y0={-7} y1={0} front="#E0604F" top="#F09A8D" side="#96200F" />
      <path d={flat(p, [[-59, 20 - 15 * drop], [-59, 37 - 15 * drop], [-51, 37 - 15 * drop], [-51, 20 - 15 * drop]])} fill="#7E1D10" />
      <Ball p={p} x={PIN_X} y={-mix(6.6, 3.95, balls)} z={29.4 - 15 * drop} />
      {[[-62.6, -58.6], [-51.4, -47.4]].flatMap(([a, b]) => [[20, 25.8], [33, 37]].map(([c, d]) => (
        <path key={`${a}${c}`} d={flat(p, [[a, c - 15 * drop], [a, d - 15 * drop], [b, d - 15 * drop], [b, c - 15 * drop]])} fill="#E0604F" stroke={palette.ink} strokeWidth={3} strokeLinejoin="round" />
      )))}
      {balls < 0.5 && <Pin p={p} mid={mid} />}
      {[-1, 1].map((s) => <Ball key={s} p={p} x={PIN_X + s * mix(6.6, 3.45, balls)} z={29.4 - 15 * drop} />)}
      {balls >= 0.5 && <Pin p={p} mid={mid} />}
      {line(disc, 4.4, palette.ink)}{line(disc, 2.9, LATCH)}

      {/* lever */}
      <Plate p={p} poly={[[PIN_X - 9, leverZ(PIN_X - 9)], [HAND[0] + 12, leverZ(HAND[0] + 12)], [HAND[0] + 12, leverZ(HAND[0] + 12) - 9], [PIN_X - 9, leverZ(PIN_X - 9) - 9]]} y0={-8} y1={8} front="#4B5C55" top="#7E9189" side="#2D3A35" />
      {(() => { const [x, y] = k.iso([PIN_X, 8, pivot - 4.5], p); return <circle cx={x} cy={y} r={3.2 * u} fill={LATCH} stroke={palette.ink} strokeWidth={3} />; })()}

      {/* main valve */}
      <Tint shades={STEEL}>
        <Raw html={post(STEM_X, 3, stem, seat - stem, p)} />
        <Raw html={post(STEM_X, 13.5, seat, 5, p)} />
      </Tint>
      <path d={k.pathOf(coil)} fill="none" stroke={palette.ink} strokeWidth={3 * u} strokeLinejoin="round" />
      <path d={k.pathOf(coil)} fill="none" stroke="#DDE4E6" strokeWidth={1.9 * u} strokeLinejoin="round" />

      {/* fuel in front of the tip once it is covered */}
      {level > HOLE[1] - 40 && pool.length > 2 && <g><clipPath id="pool"><path d={flat(p, PIPE_IN)} /></clipPath><path clipPath="url(#pool)" d={flat(p, pool)} fill={FUEL} opacity={0.42} /></g>}

      {/* closed shell, before the cut */}
      {cover > 0 && <g opacity={cover}>
        <path d={flat(p, SPOUT)} fill="#C9D3CF" stroke={palette.ink} strokeWidth={3.5} />
        <path d={flat(p, [...range(2, LONG - 3, 30).map((s) => spoutAt(s, 9)), ...range(LONG - 3, 2, 30).map((s) => spoutAt(s, 4))])} fill="#FFFFFF" />
        <circle cx={hx} cy={hy} r={3.1 * u} fill={palette.ink} />
        <path d={flat(p, BODY)} fill="#2F7D5B" stroke={palette.ink} strokeWidth={4} strokeLinejoin="round" />
        <path d={flat(p, [[-128, 56], [-112, 80], [-10, 80], [4, 62], [52, 62], [84, 42], [84, 24], [48, -6], [-128, -4]])} fill="#3B9470" stroke="#1D5A40" strokeWidth={3} strokeLinejoin="round" />
        {range(104, 216, 8).map((x) => <g key={x}>{line([[x, 18], [x, 42]], 3, "#1D5A40")}</g>)}
      </g>}
    </g>
  );
};

const Pin = ({ p, mid }: { p: P; mid: number }) => (
  <Plate p={p} poly={[[PIN_X - 3.2, mid - 24], [PIN_X - 3.2, mid], [PIN_X + 3.2, mid], [PIN_X + 3.2, mid - 24]]} y0={-3} y1={0} front="#3A66D0" top="#8FACF2" side="#1F3F92" />
);

/* ---------- framing ---------- */

const BOX = { x: 40, y: 210, width: 1000, height: 1070, rx: 44 };
const Frame = ({ children, over }: { children: ReactNode; over?: ReactNode }) => (
  <div className="iso" data-theme="light" style={{ "--anatomy-weight": "3px" } as CSSProperties}>
    <Canvas>
      <clipPath id="window"><rect {...BOX} /></clipPath>
      <g clipPath="url(#window)"><rect {...BOX} fill="#F4F8F6" />{children}</g>
      <rect {...BOX} fill="none" stroke={palette.ink} strokeWidth={6} />
      {over}
    </Canvas>
  </div>
);

/** A name at screen position (x, y) with a line to a world point. */
const Label = ({ p, to, x, y, at, color = palette.ink, anchor = "middle", size = 64, children }: { p: P; to: XZ; x: number; y: number; at: number; color?: string; anchor?: "start" | "middle" | "end"; size?: number; children: string }) => {
  const o = useProgress()(at, 10);
  const [tx, ty] = k.iso([to[0], 0, to[1]], p);
  const below = ty > y;
  return (
    <g opacity={o}>
      <path d={`M${x} ${y + (below ? 18 : -52)} L${tx} ${ty}`} stroke="#F4F8F6" strokeWidth={16} strokeLinecap="round" />
      <path d={`M${x} ${y + (below ? 18 : -52)} L${tx} ${ty}`} stroke={color} strokeWidth={7} strokeLinecap="round" />
      <circle cx={tx} cy={ty} r={12} fill={color} stroke="#FFFFFF" strokeWidth={4} />
      <text x={x} y={y} textAnchor={anchor} fill={color} fontSize={size} fontWeight={800} stroke="#F4F8F6" strokeWidth={16} strokeLinejoin="round" paintOrder="stroke">{children}</text>
    </g>
  );
};

/** Ring that pulses around the hole. */
const Pulse = ({ p, at }: { p: P; at: number }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const [x, y] = k.iso([HOLE[0], 0, HOLE[1]], p);
  const t = ((frame - at) % 24) / 24;
  return <circle cx={x} cy={y} r={3 * p.scale + 14 + 60 * t} fill="none" stroke={AIR} strokeWidth={9} opacity={1 - t} />;
};

const Big = ({ at, until = 1e6, y, children }: { at: number; until?: number; y: number; children: string }) => {
  const p = useProgress();
  return <text x={540} y={y + 30 * (1 - p(at, 6))} textAnchor="middle" fontSize={118} fontWeight={800} letterSpacing="-0.03em" fill={LATCH} opacity={p(at, 5) * (1 - p(until, 8))}>{children}</text>;
};

const WHOLE: Shot = { x: -48, z: -10, scale: 1.55 };
const OPENING_END: Shot = { x: HOLE[0] + 45, z: HOLE[1] + 25, scale: 3.6 };
const TIP: Shot = { x: HOLE[0] + 12, z: HOLE[1] + 8, scale: 6 };
const THROAT: Shot = { x: -103, z: 22, scale: 7 };
const CHAMBER: Shot = { x: -66, z: 46, scale: 7.4 };
const LATCHED: Shot = { x: -55, z: 29, scale: 13 };
const VALVE: Shot = { x: -10, z: 8, scale: 4.6 };
const DRY = -400, FULL = HOLE[1] + 15;

/* ---------- scenes ---------- */

const Click = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const off = cue("clicks");
  const gone = p(off, 4);
  const cam = camera(between(WHOLE, OPENING_END, p(cue("because"), 34)));
  return (
    <Frame>
      <Nozzle p={cam} clock={Math.min(frame, off)} flowing={1 - gone} drop={gone} lift={gone} balls={gone} air={0} suction={gone} cover={1}
        level={interpolate(frame, [0, off], [FULL - 45, FULL], clamp)} />
      <Big at={off} until={cue("because") + 4} y={400}>click</Big>
      <Pulse p={cam} at={cue("nozzle")} />
    </Frame>
  );
};

const Hole = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress(), { frames } = useTiming();
  const up = interpolate(frame, [cue("tube"), frames - 12], [0, 1], { ...clamp, easing: (t) => t * t * (3 - 2 * t) });
  const near = p(4, 34);
  const cam = camera(between(between(OPENING_END, TIP, near), { x: -120, z: 28, scale: 3.6 }, up));
  return (
    <Frame>
      <Nozzle p={cam} clock={frame} air={p(cue("tube"), 12)} level={DRY} cover={1 - p(8, 18)} />
      {up < 0.02 && <Pulse p={cam} at={cue("tiny")} />}
      <g opacity={1 - Math.min(1, up * 12)}><Label p={cam} to={HOLE} x={720} y={1130} at={cue("tiny")} color={AIR}>tiny hole</Label></g>
      <g opacity={p(cue("handle") - 8, 10)}><Label p={cam} to={[-129, 50]} x={300} y={330} at={0} color={AIR}>air tube</Label></g>
    </Frame>
  );
};

const Gap = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const cam = camera(between({ x: -120, z: 28, scale: 3.6 }, THROAT, p(0, 30)));
  const suck = cue("sucks");
  return (
    <Frame>
      <Nozzle p={cam} clock={frame} air={p(suck - 4, 10)} airClock={Math.max(0, frame - suck)} level={DRY} />
      <g opacity={1 - p(cue("pressure") - 6, 6)}><Label p={cam} to={[-105, -2]} x={560} y={1190} at={cue("narrow")}>narrow gap</Label></g>
      <Label p={cam} to={[-105, -2]} x={560} y={1190} at={cue("pressure")} color={AIR}>low pressure</Label>
      <Label p={cam} to={[-129, 42]} x={250} y={320} at={suck} color={AIR}>air</Label>
    </Frame>
  );
};

const Cover = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const start = cue("tank"), shut = cue("covers");
  const cam = camera(between({ ...TIP, scale: 4.2 }, { ...TIP, scale: 5.4 }, p(0, 60)));
  const level = interpolate(frame, [start - 6, shut + 4, shut + 20], [HOLE[1] - 95, HOLE[1] + 4, FULL], clamp);
  const covered = level > HOLE[1];
  return (
    <Frame>
      <Nozzle p={cam} clock={frame} airClock={Math.min(frame, shut + 3)} air={1 - p(shut + 3, 16)} level={frame < start - 6 ? DRY : level} />
      <g opacity={1 - p(shut, 8)}><Label p={cam} to={HOLE} x={730} y={1130} at={cue("air")} color={AIR}>air gets in</Label></g>
      {covered && <Label p={cam} to={HOLE} x={730} y={1130} at={shut + 6} color={LATCH}>blocked</Label>}
    </Frame>
  );
};

const Suction = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const pull = cue("pulls");
  const cam = camera(between({ x: -80, z: 30, scale: 5 }, CHAMBER, p(0, 40)));
  const suction = p(cue("no"), 40);
  const lift = 0.22 * p(pull, 14) + (frame > pull + 14 ? 0.03 * Math.sin(frame / 2.2) : 0);
  const [ax, ay] = k.iso([-55, 0, 68], cam);
  return (
    <Frame>
      <Nozzle p={cam} clock={frame} air={0} suction={suction} lift={lift} level={FULL} />
      {[-120, 120].map((dx) => (
        <path key={dx} d={`M${ax + dx} ${ay + 26} v-72 m-28 28 l28 -28 l28 28`} transform={`translate(0 ${-10 * Math.sin(frame / 5)})`} stroke="#FFFFFF" strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={p(pull, 8)} />
      ))}
      <Label p={cam} to={[-32, 54]} x={868} y={862} size={54} at={cue("disc")} color={LATCH}>diaphragm</Label>
    </Frame>
  );
};

const Release = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const slip = cue("slip"), drops = cue("drops"), slam = cue("slams");
  const cam = camera(between(between(CHAMBER, LATCHED, p(0, 20)), VALVE, p(cue("drops") + 14, 20)));
  const lift = 0.22 + 0.78 * p(cue("lifts"), 14);
  // The plunger is free as it drops; the valve spring then drives stem and lever down.
  const drop = 0.6 * p(drops, 8) + 0.4 * p(slam - 1, 4);
  return (
    <Frame>
      <Nozzle p={cam} clock={Math.min(frame, slam)} flowing={1 - p(slam, 6)} air={0} suction={1} lift={lift} balls={p(slip, 12)} drop={drop} level={FULL} />
      <g opacity={1 - p(drops, 8)}>
        <Label p={cam} to={[-57, 41]} x={190} y={720} at={cue("pin")} color="#2F58BE">pin</Label>
        <Label p={cam} to={[-55 + mix(7, 4, p(slip, 12)), 29]} x={860} y={960} at={cue("balls")} color="#9A5A00">balls</Label>
      </g>
      <Label p={cam} to={[STEM_X + 11, 18]} x={860} y={330} at={cue("valve") - 4}>valve shut</Label>
    </Frame>
  );
};

const Gasp = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const off = cue("gasping"), gone = p(off, 4);
  const cam = camera(between(WHOLE, { x: -165, z: -20, scale: 2.5 }, p(cue("Just"), 50)));
  return (
    <Frame>
      <Nozzle p={cam} clock={Math.min(frame, off)} airClock={Math.min(frame, off)} flowing={1 - gone} air={1 - gone} drop={gone} lift={gone} balls={gone} suction={gone}
        level={frame < 8 ? DRY : interpolate(frame, [8, off, off + 14], [HOLE[1] - 70, HOLE[1] + 1, FULL], clamp)} />
      <Pulse p={cam} at={cue("tiny")} />
      <Big at={cue("electronics")} until={cue("Just")} y={400}>no electronics</Big>
    </Frame>
  );
};

export const scenes = [Click, Hole, Gap, Cover, Suction, Release, Gasp];
