import type { ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Canvas, Line, useCue, useProgress } from "../../../../src/kit";
import { AFRICA, GREENLAND, LAND as COASTS, type Ring } from "./geo";

// The palette of script.json, written out: the scenes load before it does.
const bg = "#F6B3C1", ink = "#211A4D", accent = "#C4260C", muted = "#DE8CA0";
const SEA = "#FFF1E3", SEA_LINE = "#F3D3C6", OTHER = "#EDAFB9", AFR = "#2F6B5E", AFR2 = "#44897A", GOLD = "#F2B134";

const D = Math.PI / 180;
/** Coasts that cross the date line are drawn once on each side of the map. */
const LAND: Ring[] = COASTS.flatMap((r) => {
  let add = 0;
  const open = r.map(([lon, lat], i): [number, number] => {
    const jump = i ? lon - r[i - 1][0] : 0;
    add += jump > 180 ? -360 : jump < -180 ? 360 : 0;
    return [lon + add, lat];
  });
  const lons = open.map((q) => q[0]);
  const copy = (by: number) => open.map(([lon, lat]): [number, number] => [lon + by, lat]);
  return Math.max(...lons) > 180 ? [open, copy(-360)] : Math.min(...lons) < -180 ? [open, copy(360)] : [open];
});

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = (t: number) => t * t * (3 - 2 * t);
type P = [number, number];
type Proj = (p: P) => P;

const draw = (rings: Ring[], f: Proj) =>
  rings.map((r) => "M" + r.map((p) => f(p).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z").join("");

/** The real Mercator formula. R is the radius of the globe in pixels. */
const mercY = (lat: number) => Math.log(Math.tan((45 + Math.max(-84, Math.min(84, lat)) / 2) * D));
const mercator = (R: number, lon0: number, x0: number, yEq: number): Proj => ([lon, lat]) =>
  [x0 + (lon - lon0) * D * R, yEq - mercY(lat) * R];

/** Lambert equal-area around a centre: areas on screen are true areas. */
const equalArea = (k: number, lon0: number, lat0: number): Proj => ([lon, lat]) => {
  const a = lat * D, b = lat0 * D, l = (lon - lon0) * D;
  const q = Math.sqrt(2 / (1 + Math.sin(b) * Math.sin(a) + Math.cos(b) * Math.cos(a) * Math.cos(l)));
  return [k * 6371 * q * Math.cos(a) * Math.sin(l), -k * 6371 * q * (Math.cos(b) * Math.sin(a) - Math.sin(b) * Math.cos(a) * Math.cos(l))];
};

/** Greenland carried across the globe without changing its shape: centre from 42 W, 72 N to lon, lat. */
const GL: P = [-41.5, 72];
const carried = (lon: number, lat: number): Ring => {
  const t = (GL[1] - lat) * D;
  return GREENLAND.map(([o, a]) => {
    const l = (o - GL[0]) * D, f = a * D;
    const x = Math.cos(f) * Math.cos(l), y = Math.cos(f) * Math.sin(l), z = Math.sin(f);
    const x2 = x * Math.cos(t) + z * Math.sin(t), z2 = z * Math.cos(t) - x * Math.sin(t);
    return [lon + Math.atan2(y, x2) / D, Math.asin(z2) / D];
  });
};

const Txt = ({ x, y, size, color = ink, o = 1, children }: { x: number; y: number; size: number; color?: string; o?: number; children: ReactNode }) => (
  <text x={x} y={y} fontSize={size} fill={color} opacity={o} fontWeight={800} textAnchor="middle">{children}</text>
);

const MAP = mercator(235, -8, 540, 1085);
const LAND_D = draw(LAND, MAP), AFR_D = draw(AFRICA, MAP), GL_D = draw([GREENLAND], MAP);
const Sheet = ({ children, id }: { children: ReactNode; id: string }) => (
  <>
    <defs><clipPath id={id}><rect x={70} y={395} width={940} height={885} rx={26} /></clipPath></defs>
    <rect x={82} y={409} width={940} height={885} rx={26} fill={muted} />
    <rect x={70} y={395} width={940} height={885} rx={26} fill={SEA} />
    <g clipPath={`url(#${id})`}>{children}</g>
  </>
);
const Grid = () => (
  <g stroke={SEA_LINE} strokeWidth={4} fill="none">
    {[80, 70, 60, 45, 30, 15, 0, -15, -30].map((a) => <path key={a} d={`M0 ${MAP([0, a])[1]}H1080`} strokeWidth={a ? 4 : 8} />)}
    {[-120, -90, -60, -30, 0, 30, 60, 90].map((l) => <path key={l} d={`M${MAP([l, 0])[0]} 380V1300`} />)}
  </g>
);

const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const g = p(cue("Greenland") - 3, 14), a = p(cue("Africa") - 3, 14);
  const big = p(cue("14") - 3, 12);
  const pulse = 1 + 0.02 * Math.sin(frame / 5) * (1 - big);
  const [gx, gy] = MAP([-41.5, 75]), [ax, ay] = MAP([18, 3]);
  return (
    <>
      <Canvas>
        <Sheet id="a">
          <Grid />
          <path d={LAND_D} fill={OTHER} />
          <g transform={`translate(${ax} ${ay}) scale(${1 + 0.06 * Math.sin(a * Math.PI) + 0.1 * Math.sin(big * Math.PI)}) translate(${-ax} ${-ay})`}>
            <path d={AFR_D} fill={AFR} />
          </g>
          <g transform={`translate(${gx} ${gy}) scale(${pulse + 0.02 * Math.sin(g * Math.PI)}) translate(${-gx} ${-gy})`}>
            <path d={GL_D} fill={accent} />
          </g>
          <Txt x={gx - 4} y={gy - 44} size={33} color={SEA}>Greenland</Txt>
          <Txt x={ax - 6} y={ay - 42} size={big > 0.1 ? 82 : 50} color={SEA}>{big > 0.1 ? "14x" : "Africa"}</Txt>
        </Sheet>
      </Canvas>
      <div style={{ opacity: 1 - p(cue("14") - 10, 7) }}><Line at={-14} y={290} size={124}>Same size?</Line></div>
      <Line at={cue("14") - 3} y={290} size={118} color={AFR}>14 times bigger</Line>
    </>
  );
};

const Slide = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const t = smooth(interpolate(frame, [cue("slides") - 4, cue("Same") - 4], [0, 1], clamp));
  const lat = 72 * (1 - t), lon = GL[0] + (21 - GL[0]) * t;
  const z = 1 + 0.55 * smooth(interpolate(frame, [cue("equator") - 6, cue("island") + 6], [0, 1], clamp));
  const [cx, cy] = MAP([12, 0]);
  const ring = carried(lon, lat);
  const hop = Math.sin(frame / 6) * 4 * (1 - t) + (z > 1.5 ? Math.sin(frame / 8) * 2 : 0);
  return (
    <>
      <Canvas>
        <Sheet id="b">
          <g transform={`translate(${cx} ${cy}) scale(${z}) translate(${-cx} ${-cy})`}>
            <Grid />
            <path d={LAND_D} fill={OTHER} />
            <path d={AFR_D} fill={AFR} />
            <path d={GL_D} fill="none" stroke={accent} strokeWidth={5} strokeDasharray="14 12" opacity={0.75} />
            <g transform={`translate(0 ${hop})`}><path d={draw([ring], MAP)} fill={accent} stroke={SEA} strokeWidth={3} strokeLinejoin="round" /></g>
          </g>
        </Sheet>
      </Canvas>
      <Line at={-14} y={235} size={92} color={accent}>{lat > 2 ? `${Math.round(lat)}° north` : "At the equator"}</Line>
      <Line at={-14} y={335} size={54}>Same map, same island</Line>
    </>
  );
};

/** Africa cut into 14 bands of equal area, next to Greenland at the same scale. */
const K = 0.07;
const afrPts = AFRICA.map((r) => r.map(equalArea(K, 18, 2)) as Ring);
const afrPath = draw(afrPts, (q) => q);
const top = Math.min(...afrPts.flat().map((q) => q[1])), bottom = Math.max(...afrPts.flat().map((q) => q[1]));
const cuts = (() => {
  const width = (y: number) => afrPts.reduce((sum, r) => {
    const xs: number[] = [];
    r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (a[1] > y !== b[1] > y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); });
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) sum += xs[i + 1] - xs[i];
    return sum;
  }, 0);
  const ys: number[] = [], acc: number[] = [];
  let s = 0;
  for (let y = top + 0.25; y < bottom; y += 0.5) { s += width(y); ys.push(y); acc.push(s); }
  return [top - 1, ...Array.from({ length: 13 }, (_, i) => ys[acc.findIndex((v) => v >= (s * (i + 1)) / 14)]), bottom + 1];
})();
const glPath = draw([GREENLAND], equalArea(K, GL[0], GL[1]));

const Count = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const start = cue("count") - 2, end = cue("14") + 4;
  const n = interpolate(frame, [start, end], [1, 14], clamp);
  const shown = Math.floor(n + 0.001);
  const AX = 540, AY = 595;
  const done = interpolate(frame, [end, end + 10], [0, 1], clamp);
  return (
    <>
      <Canvas>
        <defs><clipPath id="af"><path d={afrPath} /></clipPath></defs>
        <g transform={`translate(${AX} ${AY})`}>
          <path d={afrPath} fill={muted} />
          <g clipPath="url(#af)">
            {cuts.slice(0, 14).map((y, i) => i < shown && <rect key={i} x={-420} width={840} y={y} height={cuts[i + 1] - y} fill={i % 2 ? AFR2 : AFR} />)}
          </g>
        </g>
        {Array.from({ length: 14 }, (_, i) => {
          const pop = interpolate(n, [i, i + 1], [0, 1], clamp);
          const x = 129 + (i % 7) * 137, y = 993 + Math.floor(i / 7) * 190;
          const bob = done * Math.sin(frame / 7 - i * 0.5) * 5;
          return <path key={i} d={glPath} fill={accent} opacity={pop} transform={`translate(${x} ${y + bob - (1 - pop) * 90})`} />;
        })}
      </Canvas>
      <Line at={-14} y={232} size={104} color={accent}>{shown} {shown === 1 ? "Greenland" : "Greenlands"}</Line>
      <div style={{ position: "absolute", left: 90, top: 690, width: 340, fontSize: 40, fontWeight: 800, lineHeight: 1.1 }}>One band has the area of one Greenland</div>
    </>
  );
};

/** A circle of `r` degrees drawn on the ground around a place. */
const spot = (lon: number, lat: number, r: number): Ring => Array.from({ length: 48 }, (_, i) => {
  const b = (i / 48) * 2 * Math.PI, a = lat * D, d = r * D;
  const la = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(b));
  return [lon + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(la)) / D, la / D];
});
const LON0 = 0;
const SPOTS = [70, 35, 0, -35, -70].flatMap((lat) => [-155, -102, 15, 70, 125].map((l) => ({ lat, l, ring: spot(LON0 + l, lat, 7.5) })));

/** A globe that opens into a full Mercator rectangle. Every dot is the same size on the ground. */
const Unroll = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const t = smooth(interpolate(frame, [cue("map") - 6, cue("rectangle") + 12], [0, 1], clamp));
  const s = p(cue("stretched") - 8, 16);
  const spin = -14 * (1 - t) * Math.cos(Math.min(frame, 60) / 24);
  const CY = 835, RG = 390, RM = 149, edge = 90 + 90 * t;
  const f: Proj = ([lon, lat]) => {
    const l = Math.max(-edge, Math.min(edge, lon - LON0 + spin)) * D, a = Math.max(-84, Math.min(84, lat)) * D;
    const gl = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, l));
    const gx = 540 + RG * Math.cos(a) * Math.sin(gl), gy = CY - RG * Math.sin(a);
    return [gx + (540 + RM * l - gx) * t, gy + (CY - RM * mercY(lat) - gy) * t];
  };
  const side = (e: number): P[] => Array.from({ length: 57 }, (_, i) => f([LON0 - spin + e, -84 + i * 3]));
  const rim = "M" + [...side(-edge), ...side(edge).reverse()].map((q) => q.join(" ")).join("L") + "Z";
  const line = (pts: P[]) => "M" + pts.map((q) => f(q).join(" ")).join("L");
  return (
    <>
      <Canvas>
        <defs><clipPath id="rim"><path d={rim} /></clipPath></defs>
        <path d={rim} fill={SEA} stroke={ink} strokeWidth={10} strokeLinejoin="round" />
        <g clipPath="url(#rim)">
          <g stroke={SEA_LINE} strokeWidth={4} fill="none">
            {[-60, -30, 0, 30, 60].map((a) => <path key={a} d={line(Array.from({ length: 73 }, (_, i) => [LON0 - 180 + i * 5, a] as P))} />)}
            {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((o) => <path key={o} d={line(Array.from({ length: 57 }, (_, i) => [LON0 + o, -84 + i * 3] as P))} />)}
          </g>
          <path d={draw(LAND, f)} fill={OTHER} />
          <path d={draw(AFRICA, f)} fill={AFR} />
          <path d={draw([GREENLAND], f)} fill={accent} />
          {SPOTS.map(({ lat, l, ring }) => (
            <path key={`${lat} ${l}`} d={draw([ring], f)} fill={GOLD} stroke={ink} strokeWidth={Math.abs(lat) === 70 ? 4 + 5 * s : 4} opacity={0.92} />
          ))}
        </g>
      </Canvas>
      <Line at={-14} y={235} size={84}>{t < 0.5 ? "Earth is a ball" : "The map is a rectangle"}</Line>
      <Line at={cue("stretched") - 6} y={335} size={56} color={accent}>Equal dots, stretched at the poles</Line>
    </>
  );
};

const CHART = mercator(620, -38, 540, 1180);
const CHART_LAND = draw([...LAND, ...AFRICA], CHART);
const FROM = CHART([-10.5, 38]), TO = CHART([-59, 14.5]);
const TURN = Math.atan2(TO[1] - FROM[1], TO[0] - FROM[0]) / D;

const Ship = ({ x, y, tilt }: { x: number; y: number; tilt: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(1.15)`} strokeLinejoin="round">
    <path d="M-62 -6 L-48 32 H42 L62 -22 H34 V-6 Z" fill={ink} />
    <path d="M-28 -6V-92M14 -6V-118M46 -20V-76" stroke={ink} strokeWidth={6} />
    <path d="M-10 -84 Q-62 -52 -10 -18 Q-26 -50 -10 -84Z M34 -108 Q-34 -66 34 -18 Q14 -62 34 -108Z M62 -70 Q26 -50 62 -30 Q50 -50 62 -70Z" fill={SEA} stroke={ink} strokeWidth={5} />
    <path d="M14 -118 h-26 l8 8 l-8 8 h26 Z" fill={accent} />
  </g>
);

const Sailors = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sail = interpolate(frame, [cue("drew") - 6, cue("direction") + 14], [0, 1], clamp);
  const course = p(cue("straight") - 4, 22);
  const at = (k: number): P => [FROM[0] + (TO[0] - FROM[0]) * k, FROM[1] + (TO[1] - FROM[1]) * k];
  const [sx, sy] = at(0.14 + 0.74 * sail);
  const needle = p(cue("steady") - 4, 20);
  return (
    <>
      <Canvas>
        <Sheet id="c">
          <g stroke={SEA_LINE} strokeWidth={5}>
            {[-80, -70, -60, -50, -40, -30, -20, -10, 0].map((l) => <path key={l} d={`M${CHART([l, 0])[0]} 380V1300`} />)}
            {[0, 10, 20, 30, 40, 50].map((a) => <path key={a} d={`M0 ${CHART([0, a])[1]}H1080`} />)}
          </g>
          <path d={CHART_LAND} fill={OTHER} stroke={muted} strokeWidth={4} />
          <path d={`M${FROM.join(" ")}L${at(course).join(" ")}`} stroke={accent} strokeWidth={11} strokeLinecap="round" opacity={course > 0 ? 1 : 0} />
          {[-20, -30, -40, -50].map((l, i) => {
            const k = (CHART([l, 0])[0] - FROM[0]) / (TO[0] - FROM[0]);
            const [x, y] = at(k), o = p(cue("one") - 2 + i * 4, 8), r = 52, e = TURN * D;
            return <path key={l} opacity={o} d={`M${x} ${y - r}V${y}M${x} ${y - r}A${r} ${r} 0 0 0 ${x + r * Math.cos(e)} ${y + r * Math.sin(e)}`} stroke={ink} strokeWidth={7} fill="none" />;
          })}
          <circle cx={FROM[0]} cy={FROM[1]} r={15} fill={ink} />
          <Ship x={sx} y={sy - 30 + Math.sin(frame / 9) * 4} tilt={Math.sin(frame / 11) * 4} />
          <g transform="translate(735 1120)">
            <circle r={104} fill={SEA} stroke={ink} strokeWidth={8} />
            {[0, 90, 180, 270].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 -92L18 0H-18Z" fill={a ? muted : ink} />)}
            <g transform={`rotate(${TURN + 90 + (1 - needle) * 130 + Math.sin(frame / 7) * 3 * (1 - needle)})`}><path d="M0 -98L17 -58H7V40H-7V-58H-17Z" fill={accent} /></g>
            <circle r={13} fill={GOLD} stroke={ink} strokeWidth={5} />
          </g>
        </Sheet>
      </Canvas>
      <div style={{ opacity: 1 - p(cue("Any") - 8, 8) }}><Line at={-14} y={235} size={92}>A brilliant idea</Line><Line at={cue("Gerardus") - 2} y={335} size={60}>Gerardus Mercator, 1569</Line></div>
      <Line at={cue("straight") - 4} y={235} size={84} color={accent}>One straight line</Line>
      <Line at={cue("one") - 2} y={335} size={64}>one compass direction</Line>
      <div style={{ position: "absolute", left: 100, top: 1215, fontSize: 36, fontWeight: 800 }}>illustration</div>
    </>
  );
};

const HOME = MAP(GL);
const SMALL = draw([carried(GL[0], 0)], ([lon, lat]) => { const [x, y] = MAP([lon, lat]); return [x - HOME[0], y - 1085]; });
const BIG = draw([GREENLAND], (q) => { const [x, y] = MAP(q); return [x - HOME[0], y - HOME[1]]; });

const Ruler = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sub = p(cue("Subscribe") - 3, 14);
  const giant = p(cue("giant") - 3, 12);
  const measure = p(cue("ruler") - 12, 20);
  const s = 1 + 0.14 * giant * (1 - sub) + 0.015 * Math.sin(frame / 6);
  return (
    <>
      <Canvas>
        <Sheet id="d">
          <Grid />
          <path d={LAND_D} fill={OTHER} />
          <path d={AFR_D} fill={AFR} />
          <g transform={`translate(${HOME[0]} ${HOME[1]})`}>
            <path d={BIG} fill={accent} opacity={1 - sub} transform={`translate(0 ${40 * giant * (1 - sub)}) scale(${s * (1 - 0.68 * sub)})`} />
            <path d={BIG} fill="none" stroke={accent} strokeWidth={5} strokeDasharray="14 12" opacity={sub * 0.7} />
            <path d={SMALL} fill={accent} opacity={sub} transform={`scale(${1 + 0.03 * Math.sin(frame / 8)})`} />
          </g>
        </Sheet>
        <g transform={`translate(${(1 - measure) * 1100} ${Math.sin(frame / 10) * 4}) rotate(-4 540 750)`}>
          <rect x={150} y={HOME[1] + 62} width={800} height={104} rx={10} fill={GOLD} stroke={ink} strokeWidth={8} />
          {Array.from({ length: 39 }, (_, i) => <path key={i} d={`M${170 + i * 20} ${HOME[1] + 66}v${i % 5 ? 26 : 50}`} stroke={ink} strokeWidth={5} />)}
        </g>
      </Canvas>
      <div style={{ opacity: 1 - p(cue("Subscribe") - 11, 8) }}>
        <div style={{ opacity: 1 - p(cue("The") - 6, 8) }}><Line at={-14} y={290} size={80}>A straight line for them</Line></div>
        <Line at={cue("The") - 1} y={290} size={92} color={accent}>A giant for us</Line>
      </div>
      <Line at={cue("Subscribe") - 3} y={285} size={180} color={accent}>Subscribe</Line>
    </>
  );
};

export const scenes = [Opening, Slide, Count, Unroll, Sailors, Ruler];
