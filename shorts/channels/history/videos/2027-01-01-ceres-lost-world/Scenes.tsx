import { memo, useId, type ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";
import { palette } from "./script.json"; // src/current imports this file, so its palette is not ready yet here

const { bg: PAPER, ink: INK, accent: SPOT } = palette;
const ROMAN = '"Liberation Serif", serif';
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- the burin: every tone is a family of lines that swell and taper ---------- */

type Box = [number, number, number, number];
type Tone = (x: number, y: number) => number;

/** One family of cut lines over a box, as filled slivers. `p` is how much of it has been cut. */
const hatch = ([x, y, w, h]: Box, tone: Tone, angle: number, gap: number, max: number, p: number) => {
  const a = (angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const cx = x + w / 2, cy = y + h / 2, reach = Math.hypot(w, h) / 2;
  const rows = Math.floor(reach / gap), step = Math.max(5, Math.min(22, reach / 16));
  let d = "";
  for (let k = -rows; k <= rows; k++) {
    const cut = clamp(p * 1.6 - ((k + rows) / (2 * rows + 1)) * 0.6);
    if (cut <= 0) continue;
    const up: string[] = [], down: string[] = [];
    const flush = () => {
      if (up.length > 1) d += `M${up.join("L")}L${down.reverse().join("L")}Z`;
      up.length = 0; down.length = 0;
    };
    for (let t = -reach; t <= mix(-reach, reach, cut); t += step) {
      const px = cx + c * t - s * k * gap, py = cy + s * t + c * k * gap;
      const inside = px > x - step && px < x + w + step && py > y - step && py < y + h + step;
      const v = inside ? clamp(tone(px, py)) : 0;
      const half = v < 0.04 ? 0 : (max * (0.12 + 0.88 * v)) / 2;
      if (half === 0) { flush(); continue; }
      up.push(`${(px - s * half).toFixed(1)} ${(py + c * half).toFixed(1)}`);
      down.push(`${(px + s * half).toFixed(1)} ${(py - c * half).toFixed(1)}`);
    }
    flush();
  }
  return d;
};

const flat = (v: number): Tone => () => v;
/** Lit from the upper left. */
const ball = (cx: number, cy: number, r: number): Tone => (x, y) => 0.38 + 0.36 * ((x - cx) / r) + 0.42 * ((y - cy) / r);
const pipe = (y: number, h: number): Tone => (_, py) => { const u = (py - y) / h; return 0.15 + 1.2 * Math.abs(u - 0.3) ** 1.3; };
const column = (x: number, w: number): Tone => (px) => { const u = (px - x) / w; return 0.1 + 1.25 * Math.abs(u - 0.28) ** 1.3; };

/** A closed shape: paper, hatching inside it, and an outline that is heavier away from the light. */
const Cut = ({ d, box, tone = flat(0.4), angle = -45, gap = 9, w = 4.5, cross = 0, p = 1, line = 3, ink = INK, fill = PAPER }: {
  d: string; box: Box; tone?: Tone; angle?: number; gap?: number; w?: number; cross?: number; p?: number; line?: number; ink?: string; fill?: string;
}) => {
  const id = useId().replace(/\W/g, "");
  if (p <= 0) return null;
  return (
    <g>
      <clipPath id={id}><path d={d} /></clipPath>
      {p > 0.55 && <path d={d} transform={`translate(${line * 0.7} ${line * 0.9})`} fill={ink} stroke={ink} strokeWidth={line * 0.6} opacity={clamp((p - 0.55) * 4)} />}
      <path d={d} fill={fill} opacity={clamp(p * 5)} />
      <g clipPath={`url(#${id})`} fill={ink}>
        <path d={hatch(box, tone, angle, gap, w, p)} />
        {cross > 0 && <path d={hatch(box, (x, y) => tone(x, y) - 1 + cross, angle + 72, gap * 1.1, w * 0.85, p)} />}
      </g>
      <path d={d} fill="none" stroke={ink} strokeWidth={line} strokeLinejoin="round" pathLength={1} strokeDasharray={p < 1 ? `${clamp(p * 1.5)} 2` : undefined} />
    </g>
  );
};

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const Block = ({ at: [x, y, w, h], ...rest }: { at: Box } & Omit<Parameters<typeof Cut>[0], "d" | "box">) => <Cut d={rect(x, y, w, h)} box={[x, y, w, h]} {...rest} />;
const Ball = ({ x, y, r, ...rest }: { x: number; y: number; r: number } & Omit<Parameters<typeof Cut>[0], "d" | "box">) =>
  <Cut d={disc(x, y, r)} box={[x - r, y - r, 2 * r, 2 * r]} tone={ball(x, y, r)} {...rest} />;

/** A watercolour laid over the finished print. */
const Wash = ({ d, p, color = SPOT, strength = 0.42 }: { d: string; p: number; color?: string; strength?: number }) => p <= 0 ? null :
  <path d={d} fill={color} opacity={strength * p} stroke={color} strokeWidth={5} strokeOpacity={0.5} strokeLinejoin="round" style={{ mixBlendMode: "multiply" }} />;

const Letters = ({ x = 540, y, size, p = 1, color = INK, anchor = "middle", children }: {
  x?: number; y: number; size: number; p?: number; color?: string; anchor?: "middle" | "start"; children: string;
}) => {
  const shown = Math.round(p * children.length);
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily={ROMAN} fontWeight={700} fontSize={size} letterSpacing={size * 0.07} fill={color}>
      {children.slice(0, shown)}<tspan opacity={0}>{children.slice(shown)}</tspan>
    </text>
  );
};

/** Laid paper with a pressed plate edge. */
const Sheet = ({ children }: { children: ReactNode }) => {
  const id = useId().replace(/\W/g, "");
  return (
    <Canvas>
      <pattern id={id} width={90} height={7} patternUnits="userSpaceOnUse"><path d="M0 1H90" stroke={INK} strokeWidth={1} opacity={0.055} /><path d="M1 0V7" stroke={INK} opacity={0.06} /></pattern>
      <rect width={1080} height={1920} fill={`url(#${id})`} />
      {children}
    </Canvas>
  );
};
const Clip = ({ d, children }: { d: string; children: ReactNode }) => {
  const id = useId().replace(/\W/g, "");
  return <><clipPath id={id}><path d={d} /></clipPath><g clipPath={`url(#${id})`}>{children}</g></>;
};

const Person = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <g transform={`translate(${x} ${y}) scale(${h / 100})`} fill={PAPER}>
    <circle cy={-90} r={8} /><path d="M-12 -93Q-10 -103 0 -103T12 -93Z" /><path d="M-13 -78Q0 -84 13 -78L15 -44H9L10 0H2L0 -38L-2 0H-10L-9 -44H-15Z" />
  </g>
);
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- the night: a ruled dark, with each star left as bare paper ---------- */

const star = (x: number, y: number, r: number) => {
  let d = "";
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 - Math.PI / 2, q = i % 2 ? r * 0.34 : i % 4 ? r * 0.62 : r; d += `${i ? "L" : "M"}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }
  return `${d}Z`;
};
const field = (seed: number, n: number, [x, y, w, h]: Box) => Array.from({ length: n }, (_, i) => star(x + rnd(seed + i * 3.1) * w, y + rnd(seed + i * 5.7 + 40) * h, 8 + 15 * rnd(seed + i * 7.3 + 90) ** 2)).join("");

const Night = memo(({ box, seed, n, tone = 0.85, gap = 9 }: { box: Box; seed: number; n: number; tone?: number; gap?: number }) => (
  <g>
    <path d={hatch(box, (x, y) => tone + 0.12 * Math.sin(x / 130 + y / 90), 0, gap, gap * 0.92, 1)} fill={INK} />
    <path d={hatch(box, (x, y) => tone - 0.35 + 0.25 * Math.sin(x / 210 - y / 150), 62, gap * 1.5, gap * 0.7, 1)} fill={INK} />
    <path d={field(seed, n, box)} fill={PAPER} />
  </g>
));

/** The dot itself: always the spot colour inside a paper ring, so it is never taken for a star. */
const Dot = ({ x, y, r = 17, o = 1 }: { x: number; y: number; r?: number; o?: number }) => (
  <g opacity={o}><circle cx={x} cy={y} r={r + 9} fill={PAPER} stroke={INK} strokeWidth={4} /><circle cx={x} cy={y} r={r} fill={SPOT} /></g>
);

/** A strip of paper pasted on the plate, with a folded end. */
const Tag = ({ x, y, w, size, p = 1, wash = false, children }: { x: number; y: number; w: number; size: number; p?: number; wash?: boolean; children: string }) => {
  const h = size * 1.62, d = `M${-w / 2} ${-h / 2}H${w / 2}L${w / 2 - h * 0.22} 0L${w / 2} ${h / 2}H${-w / 2}L${-w / 2 + h * 0.22} 0Z`;
  return p <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${clamp(p * 1.15)} 1)`}>
      <path d={d} transform="translate(5 7)" fill={INK} /><path d={d} fill={wash ? SPOT : PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <Letters x={size * 0.035} y={size * 0.34} size={size} color={wash ? PAPER : INK}>{children}</Letters>
    </g>
  );
};

const CRATERS = [[-0.35, -0.3, 0.17], [0.28, -0.42, 0.12], [0.1, 0.12, 0.22], [-0.48, 0.3, 0.13], [0.52, 0.2, 0.14], [-0.08, 0.6, 0.15], [-0.1, -0.68, 0.09], [0.42, 0.6, 0.09], [-0.7, -0.05, 0.08]];
/** Ceres as a cratered ball at the origin. */
const Ceres = memo(({ r }: { r: number }) => (
  <g>
    <Ball x={0} y={0} r={r} gap={r / 24} w={r / 32} cross={0.6} line={r / 42} />
    {CRATERS.map(([x, y, q], i) => (
      <g key={i} transform={`translate(${x * r} ${y * r}) rotate(${(Math.atan2(y, x) * 180) / Math.PI}) scale(${1 - 0.5 * Math.hypot(x, y) ** 2} 1)`}>
        <circle r={q * r} fill={PAPER} stroke={INK} strokeWidth={r / 75} />
        <path d={`M${-q * r * 0.7} ${-q * r * 0.7}A${q * r} ${q * r} 0 0 0 ${-q * r * 0.7} ${q * r * 0.7}A${q * r * 1.5} ${q * r * 1.5} 0 0 1 ${-q * r * 0.7} ${-q * r * 0.7}Z`} fill={INK} />
        {[0.15, 0.4, 0.65].map((u) => <path key={u} d={`M${q * r * u} ${-q * r * Math.sqrt(1 - u * u) * 0.8}V${q * r * Math.sqrt(1 - u * u) * 0.8}`} stroke={INK} strokeWidth={r / 110} />)}
      </g>
    ))}
  </g>
));

/** An engraved sun: a bare disc and rays that swell and taper. */
const Sun = ({ x, y, r, reach, frame }: { x: number; y: number; r: number; reach: number; frame: number }) => {
  let d = "";
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 2 * Math.PI + frame * 0.002, long = i % 2 ? 0.62 : 1, L = r + 18 + reach * long * (1 + 0.05 * Math.sin(frame / 6 + i * 2)), m = r + 18 + (L - r) * 0.35, half = i % 2 ? 0.018 : 0.03;
    const at = (q: number, b: number) => `${(x + Math.cos(b) * q).toFixed(1)} ${(y + Math.sin(b) * q).toFixed(1)}`;
    d += `M${at(r + 18, a)}L${at(m, a - half)}L${at(L, a)}L${at(m, a + half)}Z`;
  }
  return <g><path d={d} fill={INK} /><circle cx={x} cy={y} r={r} fill={PAPER} stroke={INK} strokeWidth={8} /><circle cx={x} cy={y} r={r - 14} fill="none" stroke={INK} strokeWidth={2.5} /></g>;
};

/* ---------- scenes ---------- */

const PLATE: Box = [70, 200, 940, 1070];
const Frame = ({ children, box: [x, y, w, h] = PLATE }: { children: ReactNode; box?: Box }) => (
  <g><Clip d={rect(x, y, w, h)}>{children}</Clip><path d={rect(x, y, w, h)} fill="none" stroke={INK} strokeWidth={9} /><path d={rect(x - 13, y - 13, w + 26, h + 26)} fill="none" stroke={INK} strokeWidth={2.5} /></g>
);

/** A world hangs in the night; on "lost" it is burnished off the plate and only its outline is left. */
const Lost = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const gone = p(cue("lost") - 2, 26), x = 540 + 8 * Math.sin(frame / 30), y = 800 - frame * 0.15, R = 330;
  return (
    <Sheet>
      <Frame>
        <Night box={PLATE} seed={3} n={46} />
        <circle cx={x} cy={y} r={R + 16} fill={PAPER} />
        <Clip d={rect(x - 400, y - 400 + 800 * gone, 800, 800)}><g transform={`translate(${x} ${y}) rotate(${frame * 0.12})`}><Ceres r={R} /></g></Clip>
        {gone > 0 && <g>
          <circle cx={x} cy={y} r={R} fill="none" stroke={SPOT} strokeWidth={9} strokeDasharray="30 24" strokeDashoffset={-frame * 1.2} opacity={gone} />
          <g transform={`translate(${x} ${y + 112})`} opacity={p(cue("entire"), 12)}><Letters x={0} y={0} size={330} color={SPOT}>?</Letters></g>
          {Math.abs(800 * gone - 400) < R && <path d={`M${x - Math.sqrt(R * R - (800 * gone - 400) ** 2)} ${y - 400 + 800 * gone}H${x + Math.sqrt(R * R - (800 * gone - 400) ** 2)}`} stroke={SPOT} strokeWidth={12} />}
        </g>}
      </Frame>
      <Tag x={540} y={330} w={430} size={110}>1801</Tag>
    </Sheet>
  );
};

const PATH: [number, number][] = [[340, 720], [455, 655], [575, 605], [700, 570]];
/** Roofs of Palermo, a dome, an observer, and one point that is somewhere else each night. */
const Palermo = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const seen = p(cue("faint") - 6, 14), t0 = cue("Night") - 4, hop = [0, 1, 2].map((i) => p(t0 + i * 15, 10)), u = hop[0] + hop[1] + hop[2], k = Math.min(2, Math.floor(u));
  const x = mix(PATH[k][0], PATH[k + 1][0], u - k), y = mix(PATH[k][1], PATH[k + 1][1], u - k);
  const look = (Math.atan2(y - 1058, x - 470) * 180) / Math.PI;
  return (
    <Sheet>
      <Frame>
        <Night box={[70, 200, 940, 960]} seed={17} n={34} />
        {/* the eyepiece line to the dot */}
        {seen > 0 && <path d={`M470 1058L${mix(470, x, seen)} ${mix(1058, y, seen)}`} stroke={PAPER} strokeWidth={5} strokeDasharray="16 12" />}
        {PATH.slice(0, 3).map(([a, b], i) => <circle key={i} cx={a} cy={b} r={17} fill={PAPER} stroke={SPOT} strokeWidth={7} opacity={hop[i]} />)}
        <Dot x={x} y={y} r={17 + 3 * Math.sin(frame / 5)} o={seen} />
        {/* the observatory */}
        <Cut d="M600 1130Q600 950 770 940Q940 950 940 1130Z" box={[600, 940, 340, 190]} tone={(a) => 0.1 + 0.8 * ((a - 600) / 340)} angle={90} gap={9} w={6} line={7} />
        <path d="M735 944L705 1130H765L775 940Z" fill={INK} />
        <Block at={[70, 1130, 940, 150]} tone={(a, b) => 0.3 + 0.2 * Math.sin(a / 60) + (b - 1130) / 500} angle={0} gap={12} w={6} line={7} />
        {[130, 270, 410, 620, 770, 920].map((a) => <path key={a} d={`M${a - 24} 1270V1206Q${a} 1172 ${a + 24} 1206V1270Z`} fill={INK} />)}
        {/* telescope on its stand, with the observer */}
        <path d="M470 1066L420 1130M470 1066L520 1130M470 1066V1130" stroke={PAPER} strokeWidth={17} /><path d="M470 1066L420 1130M470 1066L520 1130M470 1066V1130" stroke={INK} strokeWidth={8} />
        <g transform={`translate(470 1058) rotate(${look})`}><Block at={[-80, -17, 190, 34]} tone={pipe(-17, 34)} angle={0} gap={6} w={5} line={6} /><Block at={[110, -23, 26, 46]} tone={flat(0.4)} gap={6} w={4} line={6} /></g>
        <Person x={352} y={1130} h={128} />
      </Frame>
      <Tag x={540} y={292} w={840} size={66}>JANUARY 1, 1801</Tag>
      <g opacity={p(cue("Palermo") - 6, 8)}><Tag x={540} y={425} w={480} size={56} wash>PALERMO</Tag></g>
      <g opacity={p(cue("astronomer") - 4, 8)}><Tag x={540} y={1224} w={640} size={50}>GIUSEPPE PIAZZI</Tag></g>
    </Sheet>
  );
};

/** Forty-one cuts in the margin, then the dot goes under the rays. */
const Glare = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const made = Math.round(41 * clamp((frame + 4) / (cue("days") + 4))), slip = clamp((frame - cue("ill")) / (cue("Sun") - cue("ill"))), near = p(cue("slipped") - 8, 34);
  const x = mix(mix(150, 400, clamp(frame / cue("ill"))), 800, slip * slip), y = 1010 - 0.18 * (x - 150);
  const sx = mix(1000, 860, near), hidden = clamp((x - 560) / 110);
  return (
    <Sheet>
      <Letters x={300} y={430} size={250} p={1} color={SPOT}>{String(Math.max(1, made))}</Letters>
      <Letters x={300} y={520} size={74}>{made === 1 ? "DAY" : "DAYS"}</Letters>
      {Array.from({ length: made }, (_, i) => {
        const g = Math.floor(i / 5), j = i % 5, gx = 560 + (g % 3) * 155, gy = 245 + Math.floor(g / 3) * 110;
        return <path key={i} d={j < 4 ? `M${gx + j * 27 - 2} ${gy}L${gx + j * 27 + 5} ${gy + 40}L${gx + j * 27 + 1} ${gy + 82}L${gx + j * 27 - 5} ${gy + 40}Z` : `M${gx - 18} ${gy + 66}L${gx + 44} ${gy + 35}L${gx + 102} ${gy + 14}L${gx + 46} ${gy + 47}Z`} fill={INK} />;
      })}
      <Frame box={[70, 600, 940, 670]}>
        <Night box={[70, 600, 940, 670]} seed={51} n={26} />
        <circle cx={sx} cy={890} r={mix(200, 395, near)} fill={PAPER} />
        <Sun x={sx} y={890} r={mix(90, 130, near)} reach={mix(100, 250, near)} frame={frame} />
        <path d={`M150 1010L${x} ${y}`} stroke={PAPER} strokeWidth={5} strokeDasharray="4 15" strokeLinecap="round" opacity={1 - hidden} />
        <Dot x={x} y={y} o={1 - hidden} />
        {hidden > 0 && <circle cx={640} cy={922} r={34 + 50 * p(cue("glare"), 24)} fill="none" stroke={SPOT} strokeWidth={8} strokeDasharray="16 12" opacity={hidden * (1 - p(cue("glare") + 6, 24))} />}
      </Frame>
      <Tag x={250} y={1222} w={320} size={30}>ILLUSTRATION</Tag>
    </Sheet>
  );
};

/** Empty search rings; then a path worked out from a sliver of orbit, and a ring set down elsewhere. */
const Path = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const turn = p(cue("Then") - 4, 16), draw = clamp((frame - cue("calculated") + 6) / 46), point = p(cue("different") - 8, 18);
  const X = 540, Y = 830, R = 335, a0 = 200, rad = Math.PI / 180;
  const at = (deg: number): [number, number] => [X + R * Math.cos(deg * rad), Y + R * Math.sin(deg * rad)];
  const arc = (from: number, sweep: number) => { const [a, b] = at(from), [c, d] = at(from + sweep); return `M${a} ${b}A${R} ${R} 0 ${sweep > 180 ? 1 : 0} 1 ${c} ${d}`; };
  const sweep = 9 + 131 * draw, [gx, gy] = at(a0 + sweep);
  const ring = (i: number) => { const t = frame + i * 40; return [300 + i * 240 + 90 * Math.sin(t / 15 + i), 640 + (i % 2) * 300 + 80 * Math.cos(t / 12 + i * 2)]; };
  return (
    <Sheet>
      {turn < 1 && <g transform={`translate(${-1100 * turn} 0)`}>
        <Frame><Night box={PLATE} seed={77} n={48} />
          {[0, 1, 2].map((i) => { const [x, y] = ring(i); return <g key={i}><circle cx={x} cy={y} r={118} fill={PAPER} /><circle cx={x} cy={y} r={118} fill="none" stroke={INK} strokeWidth={8} /><circle cx={x} cy={y} r={104} fill="none" stroke={INK} strokeWidth={2.5} /><path d={`M${x - 36} ${y - 36}l72 72m0 -72l-72 72`} stroke={SPOT} strokeWidth={15} strokeLinecap="round" /></g>; })}
        </Frame>
        <Tag x={540} y={320} w={660} size={76}>NOT FOUND</Tag>
      </g>}
      {turn > 0 && <g transform={`translate(${1100 * (1 - turn)} 0)`}>
        <path d={disc(X, Y, R)} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="3 14" strokeLinecap="round" />
        <Sun x={X} y={Y} r={62} reach={80} frame={frame} />
        {draw > 0 && <path d={arc(a0 + 9, 131 * draw)} fill="none" stroke={INK} strokeWidth={9} strokeDasharray="26 12" />}
        <path d={arc(a0, 9)} fill="none" stroke={SPOT} strokeWidth={26} />
        <path d={`M${at(a0 + 4)[0] - 8} ${at(a0 + 4)[1] - 20}L205 560`} stroke={INK} strokeWidth={4} />
        <Letters x={215} y={530} size={42} color={SPOT}>41 DAYS</Letters>
        {draw > 0 && <circle cx={gx} cy={gy} r={17} fill={INK} />}
        {point > 0 && <g opacity={point}><circle cx={at(a0 + 140)[0]} cy={at(a0 + 140)[1]} r={mix(260, 84, point)} fill="none" stroke={SPOT} strokeWidth={13} /><path d={`M${at(a0 + 140)[0]} ${at(a0 + 140)[1] - 120}v-44m0 328v-44m-120 -120h-44m328 0h-44`} stroke={SPOT} strokeWidth={9} /></g>}
        <Tag x={540} y={292} w={880} size={55}>CARL FRIEDRICH GAUSS</Tag>
        <Tag x={540} y={400} w={300} size={50} p={p(cue("24") - 4, 12)} wash>AGED 24</Tag>
        <g opacity={point}><Tag x={700} y={1232} w={470} size={54} p={point}>LOOK HERE</Tag></g>
        <text x={250} y={1244} textAnchor="middle" fontFamily={ROMAN} fontStyle="italic" fontWeight={700} fontSize={38} fill={INK}>illustration</text>
      </g>}
    </Sheet>
  );
};

/** The view down the telescope: the dot comes to rest beside the cross that Gauss set. */
const Found = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const pan = p(cue("there") - 8, 40), hit = p(cue("exactly") - 3, 20), X = 540, Y = 800, R = 440, dx = mix(-330, 0, pan), dy = mix(250, 0, pan), name = p(cue("Ceres") - 4, 14);
  return (
    <Sheet>
      <circle cx={X + 9} cy={Y + 13} r={R + 24} fill={INK} /><circle cx={X} cy={Y} r={R + 24} fill={PAPER} stroke={INK} strokeWidth={8} />
      <Clip d={disc(X, Y, R)}>
        <g transform={`translate(${dx} ${dy})`}><Night box={[-260, 60, 1700, 1300]} seed={131} n={70} gap={11} />
          <circle cx={X} cy={Y} r={96 + 120 * hit} fill={SPOT} opacity={hit > 0 ? 0.55 * (1 - hit) : 0} />
          <Dot x={X + 30} y={Y - 24} r={24 + 7 * hit + 2 * Math.sin(frame / 5)} />
        </g>
        <path d={`M${X} ${Y - R}V${Y - 96}M${X} ${Y + 96}V${Y + R}M${X - R} ${Y}H${X - 96}M${X + 96} ${Y}H${X + R}`} stroke={PAPER} strokeWidth={7} />
        <circle cx={X} cy={Y} r={96} fill="none" stroke={PAPER} strokeWidth={9} />
      </Clip>
      <circle cx={X} cy={Y} r={R} fill="none" stroke={INK} strokeWidth={7} />
      {Array.from({ length: 72 }, (_, i) => <path key={i} d={`M${X + Math.cos(i * 0.08727) * (R + 4)} ${Y + Math.sin(i * 0.08727) * (R + 4)}L${X + Math.cos(i * 0.08727) * (R + 20)} ${Y + Math.sin(i * 0.08727) * (R + 20)}`} stroke={INK} strokeWidth={i % 6 ? 2.5 : 7} />)}
      <Tag x={540} y={280} w={800} size={66}>DECEMBER 1801</Tag>
      <Tag x={540} y={980} w={570} size={40} p={p(cue("where") - 6, 12) * (1 - name)}>GAUSS SAID HERE</Tag>
      <Tag x={540} y={1060} w={620} size={132} p={name} wash>CERES</Tag>
    </Sheet>
  );
};

/** One ball, three labels: two are struck out. */
const Labels = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const words: [string, number, number][] = [["PLANET", cue("planet") - 5, cue("asteroid") - 10], ["ASTEROID", cue("asteroid") - 5, cue("dwarf") - 12], ["DWARF PLANET", cue("dwarf") - 5, 1e6]];
  return (
    <Sheet>
      <g transform={`translate(540 ${500 + 7 * Math.sin(frame / 16)}) rotate(${-14 + frame * 0.16})`}><Ceres r={270} /></g>
      <path d="M540 782V856" stroke={INK} strokeWidth={6} />
      {words.map(([w, on, off], i) => {
        const y = 910 + i * 142, s = p(on, 12), cut = p(off, 10), last = i === 2;
        return <g key={w}>
          <path d={`M150 ${y + 58}H930`} stroke={INK} strokeWidth={2.5} strokeDasharray="4 12" strokeLinecap="round" />
          <Tag x={540} y={y} w={last ? 840 : 640} size={last ? 82 : 72} p={s} wash={last}>{w}</Tag>
          {cut > 0 && <path d={`M${540 - 350} ${y + 12}L${mix(190, 540, cut)} ${y - 7}L${mix(190, 890, cut)} ${y - 14}L${mix(190, 540, cut)} ${y + 8}Z`} fill={SPOT} stroke={SPOT} strokeWidth={6} />}
        </g>;
      })}
    </Sheet>
  );
};

const BULB = "M-46 0H46V34Q50 74 92 124Q150 190 150 262A150 150 0 0 1 -150 262Q-150 190 -92 124Q-50 74 -46 34Z";
/** The metal's tile, then a lamp, then the lamp comes on over somebody's room. */
const Lamp = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const swap = p(cue("Most") - 6, 18), on = p(cue("lighting") - 2, 8), clear = p(cue("Subscribe") - 14, 9), sub = p(cue("Subscribe") - 5, 14), swing = 2.2 * Math.sin(frame / 22);
  const tile = p(cue("metal") - 6, 16), LX = 540, LY = 210, glow = on * (1 + 0.012 * Math.sin(frame / 4));
  const cone = `M${LX - 130} 560L70 1262H1010L${LX + 130} 560Z`;
  return (
    <Sheet>
      {swap < 1 && <g transform={`translate(${-1100 * swap} 0)`}>
        <g transform={`translate(${mix(540, 290, tile)} ${mix(700, 480, tile)}) rotate(${frame * 0.2})`}><Ceres r={200} /></g>
        {tile > 0 && <g opacity={clamp(tile * 2)}>
          <path d="M512 420Q690 430 712 640M684 604L713 646L736 600" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          <g transform={`translate(${mix(900, 690, tile)} 950)`}>
            <Block at={[-260, -270, 520, 540]} tone={(x, y) => 0.25 + (x + y + 530) / 1900} gap={13} w={6} line={10} />
            <path d={rect(-226, -236, 452, 472)} fill={PAPER} stroke={INK} strokeWidth={4} />
            <Letters x={-200} y={-165} size={62} anchor="start">58</Letters><Letters x={6} y={96} size={250} color={SPOT}>Ce</Letters>
            <Letters x={2} y={196} size={60} p={clamp((frame - cue("cerium") + 8) / 10)}>CERIUM</Letters>
          </g>
        </g>}
      </g>}
      {swap > 0 && <g transform={`translate(${1100 * (1 - swap)} 0)`}>
        {/* the room goes from hatched dark to bare paper inside the light */}
        <g opacity={1 - 0.55 * on}><RoomDark /></g>
        {on > 0 && <g opacity={glow}><path d={cone} fill={PAPER} /><circle cx={LX} cy={470} r={235} fill={PAPER} /><path d={cone} fill={SPOT} opacity={0.1} /></g>}
        <path d="M70 1262H1010" stroke={INK} strokeWidth={9} />
        <g opacity={1 - clear}>
          {/* somebody reading in an armchair, seen from afar */}
          <Cut d="M660 1260V1010Q664 960 720 960Q776 960 780 1010V1120H850V1260Z" box={[660, 960, 190, 300]} tone={(x) => 0.3 + (x - 660) / 400} angle={60} gap={11} w={6} line={7} />
          <g stroke={PAPER} strokeWidth={5} paintOrder="stroke" fill={INK}><circle cx={660} cy={1000} r={27} /><path d="M632 1036Q660 1018 690 1036L706 1140H618V1160H596V1118Q600 1112 640 1112Z" /><path d="M596 1120H628L612 1256H566V1240H588Z" /><path d="M636 1054L584 1096L574 1084L628 1040Z" /></g>
          <path d="M530 1060L566 1096L606 1066L570 1032Z" fill={PAPER} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <Cut d="M190 1120H430V1142H190ZM212 1142H232V1260H212ZM388 1142H408V1260H388Z" box={[190, 1120, 240, 140]} tone={flat(0.6)} gap={8} w={5} line={6} />
          <Cut d="M270 1120L262 1060H344L336 1120Z" box={[262, 1060, 82, 60]} tone={column(262, 82)} angle={90} gap={8} w={5} line={5} />
          <path d="M303 1060Q300 1000 262 980M303 1060Q306 990 348 966M303 1060V962" stroke={INK} strokeWidth={6} fill="none" /><path d="M262 980q-26 -4 -30 -30q30 4 30 30M348 966q26 -6 28 -32q-30 6 -28 32M303 962q-16 -18 0 -42q16 24 0 42" fill={INK} />
        </g>
        <g transform={`rotate(${swing * (1 - 0.6 * sub)} ${LX} -200)`}>
          <path d={`M${LX} -200V${LY + 10}`} stroke={INK} strokeWidth={10} />
          <g transform={`translate(${LX} ${LY + 60})`}>
            {on > 0 && Array.from({ length: 15 }, (_, i) => { const a = ((-18 + i * 15.4) * Math.PI) / 180, q = 200 + 10 * Math.sin(frame / 5 + i), L = q + (i % 2 ? 46 : 84) * on; const c = Math.cos(a), s = Math.sin(a); return <path key={i} d={`M${c * q} ${262 + s * q}L${c * (q + 26) - s * 6} ${262 + s * (q + 26) + c * 6}L${c * L} ${262 + s * L}L${c * (q + 26) + s * 6} ${262 + s * (q + 26) - c * 6}Z`} fill={SPOT} />; })}
            <Cut d={BULB} box={[-150, 0, 300, 412]} tone={(x, y) => (on > 0.5 ? 0 : 0.3 + x / 420 + (y - 200) / 700)} gap={12} w={6} line={8} />
            <Block at={[-52, -62, 104, 64]} tone={column(-52, 104)} angle={90} gap={8} w={6} line={7} /><path d="M-52 -42L52 -32M-52 -22L52 -12" stroke={INK} strokeWidth={6} />
            {/* the LED chip under its cerium coating */}
            <path d="M-8 34V190M8 34V190" stroke={INK} strokeWidth={5} /><path d="M-72 236Q-72 176 0 176Q72 176 72 236Z" fill={SPOT} stroke={INK} strokeWidth={6} opacity={0.9} /><Block at={[-82, 236, 164, 24]} tone={flat(0.7)} gap={7} w={5} line={6} />
          </g>
        </g>
        <g opacity={1 - on}><Tag x={540} y={760} w={720} size={50} p={p(cue("LED") - 2, 12)}>WHITE LED + CERIUM</Tag></g>
        {sub > 0 && <g>
          <g transform={`translate(540 ${mix(1180, 1000, sub)}) scale(${mix(0.6, 1, sub)})`} opacity={sub}>
            <Letters x={6} y={50} size={158}>Subscribe</Letters>
            <path d={`M-440 92Q-150 ${80 + 5 * Math.sin(frame / 9)} ${mix(-440, 440, p(cue("trace") - 6, 40))} 92Q-150 104 -440 92Z`} fill={SPOT} />
          </g>
          {[0, 1, 2, 3, 4].map((i) => { const x = 190 + i * 175, y = 1195 + 8 * Math.sin(frame / 10 + i); return <path key={i} d={star(x, y, (20 + 5 * Math.sin(frame / 7 + i * 1.7)) * sub)} fill={i === 2 ? SPOT : INK} />; })}
        </g>}
      </g>}
    </Sheet>
  );
};
const RoomDark = memo(() => <path d={hatch([70, 200, 940, 1060], (x, y) => 0.5 + 0.12 * Math.sin(y / 160) + 0.1 * Math.abs(x - 540) / 470, -45, 16, 9, 1)} fill={INK} opacity={0.6} />);

export const scenes = [Lost, Palermo, Glare, Path, Found, Labels, Lamp];
