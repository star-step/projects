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

const Tag = ({ x, y, w, size, p = 1, wash = false, children }: { x: number; y: number; w: number; size: number; p?: number; wash?: boolean; children: string }) => {
  const h = size * 1.62, d = `M${-w / 2} ${-h / 2}H${w / 2}L${w / 2 - h * 0.22} 0L${w / 2} ${h / 2}H${-w / 2}L${-w / 2 + h * 0.22} 0Z`;
  return p <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${clamp(p * 1.15)} 1)`}>
      <path d={d} transform="translate(5 7)" fill={INK} /><path d={d} fill={wash ? SPOT : PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <Letters x={size * 0.035} y={size * 0.34} size={size} color={wash ? PAPER : INK}>{children}</Letters>
    </g>
  );
};

const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- the instrument, the sign, the car, the road ---------- */

const MAX = 85;
const turnOf = (v: number) => -125 + (250 * v) / MAX;
const polar = (deg: number, r: number): [number, number] => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];

const Bezel = memo(({ r }: { r: number }) => (
  <g>
    <Ball x={0} y={0} r={r * 1.16} gap={r / 34} w={r / 44} cross={0.55} line={r / 50} />
    <circle r={r} fill={PAPER} stroke={INK} strokeWidth={r / 50} />
    <circle r={r * 0.965} fill="none" stroke={INK} strokeWidth={r / 180} />
  </g>
));

/** A dial at the origin that ends at 85. `hi` marks the 55. */
const Dial = ({ r, v, hi = 0, big = 0 }: { r: number; v: number; hi?: number; big?: number }) => {
  const [ax, ay] = polar(turnOf(55), r * 0.68);
  return (
    <g>
      <Bezel r={r} />
      {hi > 0 && <circle cx={ax} cy={ay} r={r * 0.155 * hi} fill={SPOT} />}
      {Array.from({ length: 18 }, (_, i) => {
        const s = i * 5, major = s % 10 === 5, a = turnOf(s), [x1, y1] = polar(a, r * 0.93), [x2, y2] = polar(a, r * (major ? 0.82 : 0.86)), [tx, ty] = polar(a, r * 0.68);
        const on = s === 55 && hi > 0.5, end = s === 85;
        return (
          <g key={s}>
            <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={end ? SPOT : INK} strokeWidth={r * (major ? 0.026 : 0.012)} />
            {major && <text x={tx} y={ty + r * 0.05} textAnchor="middle" fontFamily={ROMAN} fontWeight={700} fontSize={r * (end ? 0.15 + 0.05 * big : 0.15)} fill={on ? PAPER : end ? SPOT : INK}>{s}</text>}
          </g>
        );
      })}
      <text y={r * 0.5} textAnchor="middle" fontFamily={ROMAN} fontWeight={700} fontSize={r * 0.11} letterSpacing={r * 0.012} fill={INK}>MPH</text>
      <g transform={`rotate(${turnOf(v)})`}>
        <path d={`M${-r * 0.032} ${r * 0.17}L0 ${-r * 0.57}L${r * 0.032} ${r * 0.17}Z`} fill={SPOT} stroke={INK} strokeWidth={r * 0.008} strokeLinejoin="round" />
      </g>
      <Ball x={0} y={0} r={r * 0.095} gap={r / 50} w={r / 70} cross={0.6} line={r / 90} />
    </g>
  );
};

/** A plain white road sign with its foot at the origin. */
const Sign = ({ n, s = 1, color = INK, words = true, post = 300 }: { n: string; s?: number; color?: string; words?: boolean; post?: number }) => (
  <g transform={`scale(${s})`}>
    <Block at={[-11, -post, 22, post]} tone={column(-11, 22)} angle={90} gap={6} w={4} line={4} />
    <g transform={`translate(0 ${-post - 130})`}>
      <path d="M-108 -150H120V162H-108Z" fill={INK} />
      <path d="M-116 -158H116V158H-116Z" fill={PAPER} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d="M-102 -144H102V144H-102Z" fill="none" stroke={INK} strokeWidth={3} />
      {words && <><Letters x={2} y={-92} size={38}>SPEED</Letters><Letters x={2} y={-48} size={38}>LIMIT</Letters></>}
      <text x={0} y={words ? 108 : 62} textAnchor="middle" fontFamily={ROMAN} fontWeight={700} fontSize={178} letterSpacing={-4} fill={color}>{n}</text>
    </g>
  </g>
);

const CAR = "M0 -44Q2 -72 34 -78L104 -84L150 -126Q156 -132 168 -132H262Q274 -132 282 -124L322 -86L384 -76Q400 -72 400 -52V-30Q400 -24 392 -24H8Q0 -24 0 -32Z";
/** A long saloon seen from the side, facing left, wheels on y = 0. */
const Car = ({ x, y, s = 1, roll = 0, wash = false }: { x: number; y: number; s?: number; roll?: number; wash?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Cut d={CAR} box={[0, -134, 400, 112]} tone={(_, b) => 0.1 + 0.9 * clamp((b + 100) / 80)} angle={0} gap={7} w={5} line={5} />
    {wash && <Wash d={CAR} p={1} />}
    <path d="M122 -86L160 -120H204V-86ZM216 -86V-120H260Q268 -120 274 -114L302 -86Z" fill={PAPER} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M134 -90L158 -112M150 -90L172 -112M232 -90L254 -112M248 -90L268 -110M0 -54H400" stroke={INK} strokeWidth={3} />
    {[82, 318].map((c) => (
      <g key={c} transform={`translate(${c} -32) rotate(${roll})`}><circle r={33} fill={INK} /><circle r={18} fill={PAPER} /><path d="M-16 0H16M0 -16V16" stroke={INK} strokeWidth={5} /></g>
    ))}
  </g>
);

/** A straight road running to the horizon, with a centre line that streams towards the viewer. */
const Road = ({ cx, top, bottom, wTop, wBot, t, dash = true }: { cx: number; top: number; bottom: number; wTop: number; wBot: number; t: number; dash?: boolean }) => {
  const at = (u: number) => mix(top, bottom, u), half = (u: number) => mix(wTop, wBot, u) / 2;
  const marks = Array.from({ length: 7 }, (_, i) => {
    const z = (i + (t % 1)) / 7, a = z ** 2.4, b = clamp((z + 0.07) ** 2.4), q = 0.035;
    return `M${cx - half(a) * q} ${at(a)}H${cx + half(a) * q}L${cx + half(b) * q} ${at(b)}H${cx - half(b) * q}Z`;
  }).join("");
  const d = `M${cx - wTop / 2} ${top}H${cx + wTop / 2}L${cx + wBot / 2} ${bottom}H${cx - wBot / 2}Z`;
  return (
    <g>
      <Cut d={d} box={[cx - wBot / 2, top, wBot, bottom - top]} tone={(_, y) => 0.45 + 0.35 * ((y - top) / (bottom - top))} angle={0} gap={10} w={7} line={6} />
      {dash && <path d={marks} fill={PAPER} stroke={PAPER} strokeWidth={3} />}
    </g>
  );
};

const PLATE: Box = [70, 200, 940, 1070];
const Frame = ({ children, box: [x, y, w, h] = PLATE }: { children: ReactNode; box?: Box }) => (
  <g><Clip d={rect(x, y, w, h)}>{children}</Clip><path d={rect(x, y, w, h)} fill="none" stroke={INK} strokeWidth={9} /><path d={rect(x + 13, y + 13, w - 26, h - 26)} fill="none" stroke={INK} strokeWidth={2.5} /></g>
);
const Sky = memo(({ box }: { box: Box }) => <path d={hatch(box, (x, y) => 0.5 - 0.5 * ((y - box[1]) / box[3]) + 0.12 * Math.sin(x / 120 + y / 60), 0, 15, 7, 1)} fill={INK} opacity={0.75} />);

/* ---------- scenes ---------- */

/** The needle runs up to 85 and is held there, while the road keeps going faster. */
const Stop = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const hit = cue("85"), v = 20 + 65 * clamp((frame + 2) / (hit + 2)) ** 1.5, after = clamp((frame - hit) / 6), shake = after * 1.1 * Math.sin(frame * 2.1);
  const go = cue("cars"), run = frame * 9 + Math.max(0, frame - go) ** 2 * 0.9;
  return (
    <Sheet>
      <g transform={`translate(${540 + shake * 3} 645)`}><Dial r={370} v={v - 0.5 * Math.abs(shake)} big={p(hit, 10)} /></g>
      {after > 0 && <circle cx={540} cy={645} r={mix(429, 520, p(hit, 16))} fill="none" stroke={SPOT} strokeWidth={10} opacity={1 - p(hit + 2, 16)} />}
      <path d="M70 1262H1010" stroke={INK} strokeWidth={9} />
      <path d="M70 1278H1010" stroke={INK} strokeWidth={9} strokeDasharray="90 60" strokeDashoffset={-run} />
      {[0, 1, 2, 3].map((i) => { const L = 60 + 210 * p(go, 24); return <path key={i} d={`M${790 + i * 14} ${1160 + i * 24}l${Math.min(L, 210 - i * 14)} 3l${-Math.min(L, 210 - i * 14)} 3Z`} fill={INK} opacity={p(go - 4, 10)} />; })}
      <Car x={360 - 60 * p(go, 30)} y={1260 + Math.sin(frame * 1.3)} s={1.08} roll={-run * 1.3} wash />
    </Sheet>
  );
};

/** A dry pump and a queue; then a sign is driven into the ground. */
const Shortage = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const sign = p(cue("slow") - 6, 16), date = p(cue("January") - 6, 14), creep = frame * 0.7, land = sign > 0.98 ? 0 : (1 - sign) * -900;
  return (
    <Sheet>
      <Frame>
        <Sky box={[70, 200, 940, 560]} />
        <path d="M70 1180H1010V1280H70Z" fill={PAPER} /><path d={hatch([70, 1180, 940, 90], flat(0.5), 0, 12, 6, 1)} fill={INK} /><path d="M70 1180H1010" stroke={INK} strokeWidth={8} />
        {/* the pump */}
        <g transform="translate(250 1180)">
          <path d="M104 -360Q190 -350 178 -200Q168 -80 214 -96Q246 -110 226 -300L176 -350" fill="none" stroke={INK} strokeWidth={15} />
          <Block at={[-110, -470, 220, 470]} tone={column(-110, 220)} angle={90} gap={11} w={8} line={8} />
          <Block at={[-130, -24, 260, 24]} tone={flat(0.8)} gap={7} w={6} line={6} />
          <path d={rect(-82, -438, 164, 120)} fill={PAPER} stroke={INK} strokeWidth={6} />
          <Letters x={4} y={-392} size={23}>GALLONS</Letters><Letters x={4} y={-340} size={50}>000</Letters>
          <Ball x={0} y={-545} r={74} gap={9} w={6} line={8} /><circle cy={-545} r={50} fill={PAPER} stroke={INK} strokeWidth={4} /><Letters x={3} y={-531} size={42}>GAS</Letters>
          <g transform={`rotate(${4 * Math.sin(frame / 11)} 0 -296)`}>
            <path d="M-50 -250L0 -300L50 -250" fill="none" stroke={INK} strokeWidth={6} />
            <path d={rect(-100, -250, 200, 150)} fill={SPOT} stroke={INK} strokeWidth={6} /><Letters x={4} y={-184} size={58} color={PAPER}>NO</Letters><Letters x={4} y={-122} size={58} color={PAPER}>GAS</Letters>
          </g>
        </g>
        {sign > 0 && <g transform={`translate(720 ${1182 + land})`}><Sign n="55" s={1.05} color={SPOT} post={220} /></g>}
        {/* the queue */}
        <Car x={530 - creep * 0.12} y={1218} s={0.68} roll={-creep} /><Car x={822 - creep * 0.12} y={1218} s={0.68} roll={-creep} />
      </Frame>
      <Tag x={540} y={300} w={820} size={66} p={date}>JANUARY 2, 1974</Tag>
    </Sheet>
  );
};

/** Two states, two roads. The one that goes above 55 loses the rest of its road. */
const Lever = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const warn = p(cue("warned") - 6, 14), up = p(cue("above") - 6, 12), cut = p(cue("new") - 6, 20);
  const panel = (x: number, bad: boolean) => {
    const b: Box = [x, 380, 452, 760], cx = x + 226, edge = mix(700, 960, bad ? cut : 0);
    return (
      <Frame box={b}>
        <Sky box={[x, 380, 452, 320]} />
        <path d={`M${x} 700L${x + 90} 640L${x + 170} 690L${x + 300} 620L${x + 452} 700Z`} fill={PAPER} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d={rect(x, 700, 452, 440)} fill={PAPER} /><path d={`M${x} 700H${x + 452}`} stroke={INK} strokeWidth={6} />
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${x + 20 + rnd(i + 3) * 400} ${740 + rnd(i + 31) * 380}l14 -24l5 24l13 -18l2 18Z`} fill={INK} />)}
        <Clip d={rect(x, edge, 452, 1140 - edge)}><Road cx={cx} top={700} bottom={1150} wTop={34} wBot={350} t={bad && cut > 0 ? 0.3 : frame / 26} /></Clip>
        {bad && cut > 0 && <g>
          <path d={`M${cx - 142} 964L${cx - 96} 940L${cx - 50} 972L${cx} 944L${cx + 46} 974L${cx + 98} 942L${cx + 142} 964L${cx + 142} 920H${cx - 142}Z`} fill={PAPER} opacity={cut} />
          <g opacity={p(cue("new"), 10)} transform={`translate(${cx} 1010)`}><path d="M-120 70V-20M120 70V-20" stroke={INK} strokeWidth={14} /><Block at={[-160, -50, 320, 56]} tone={flat(0)} line={7} />{[-130, -50, 30, 110].map((q) => <path key={q} d={`M${q} -47h34l-30 50h-34Z`} fill={SPOT} />)}</g>
        </g>}
        <g transform={`translate(${x + 102} 905)`}>{bad ? <g><Sign n={up > 0.5 ? "60" : "55"} s={0.72} post={140} color={up > 0.5 ? SPOT : INK} /></g> : <Sign n="55" s={0.72} post={140} />}</g>
      </Frame>
    );
  };
  return (
    <Sheet>
      {panel(70, false)}{panel(558, true)}
      {warn <= 0 && <Tag x={540} y={290} w={760} size={62}>NO ORDER TO DRIVERS</Tag>}
      <Tag x={540} y={290} w={900} size={62} p={warn} wash>A WARNING TO STATES</Tag>
      <Tag x={296} y={1215} w={452} size={42} p={p(cue("highway") - 8, 12)}>NEW PROJECTS</Tag>
      <Tag x={784} y={1215} w={452} size={42} p={p(cue("new") - 4, 12)} wash>NO NEW MONEY</Tag>
    </Sheet>
  );
};

/** Fifty blank signs fill in; then the dial returns with its 55 marked. */
const Fifty = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const swap = p(cue("In") - 4, 18), n = Math.round(50 * clamp((frame + 3) / (cue("state") + 3)));
  const hi = p(cue("highlight") - 2, 12), endAt = cue("stop"), v = mix(0, 55, p(cue("speedometers") - 4, 24)) + 30 * p(endAt - 2, 18);
  return (
    <Sheet>
      {swap < 1 && <g transform={`translate(${-1100 * swap} 0)`}>
        <Letters x={540} y={360} size={170} color={SPOT}>{String(n)}</Letters>
        <Letters x={540} y={440} size={54}>STATES AT 55</Letters>
        {Array.from({ length: 50 }, (_, i) => {
          const x = 124 + (i % 10) * 92.5, y = 545 + Math.floor(i / 10) * 148, on = i < n, pop = i === n - 1 ? 1.12 : 1;
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${pop})`}>
              <path d="M0 50V82" stroke={INK} strokeWidth={6} /><path d={rect(-35, -46, 74, 100)} fill={INK} /><path d={rect(-39, -50, 76, 100)} fill={PAPER} stroke={INK} strokeWidth={4} />
              {on ? <Letters x={0} y={18} size={50} color={SPOT}>55</Letters> : <path d="M-26 -30H24M-26 -12H24M-26 6H24M-26 24H24" stroke={INK} strokeWidth={2} />}
            </g>
          );
        })}
      </g>}
      {swap > 0 && <g transform={`translate(${1100 * (1 - swap)} 0)`}>
        <g transform="translate(540 790)"><Dial r={390} v={v} hi={hi * (1 + 0.06 * Math.sin(frame / 5))} big={p(endAt, 10)} /></g>
        <Tag x={540} y={270} w={760} size={58}>SEPTEMBER 1979</Tag>
      </g>}
    </Sheet>
  );
};

/** Two bars drawn to one scale from zero. */
const Deaths = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const unit = 620 / 54052, h1 = 54052 * unit, h2 = mix(h1, 45196 * unit, p(cue("fell") - 4, 26)), base = 1110, less = p(cue("People") - 2, 14), study = p(cue("study") - 6, 14);
  const bar = (x: number, h: number, wash: boolean) => <g><Block at={[x, base - h, 250, h]} tone={column(x, 250)} angle={wash ? 0 : 90} gap={12} w={7} line={8} />{wash && <Wash d={rect(x, base - h, 250, h)} p={1} />}</g>;
  return (
    <Sheet>
      <Letters x={540} y={262} size={60}>US ROAD DEATHS</Letters>
      <path d={`M90 ${base}H990`} stroke={INK} strokeWidth={9} />
      {bar(170, h1, false)}{bar(640, h2, true)}
      <Letters x={295} y={base - h1 - 24} size={62}>54,052</Letters>
      <g opacity={p(cue("fell") + 14, 10)}><Letters x={765} y={base - 45196 * unit + 72 - 96} size={62}>45,196</Letters></g>
      <path d={`M420 ${base - h1}H900`} stroke={INK} strokeWidth={4} strokeDasharray="14 12" />
      <g opacity={p(cue("16") - 4, 10)}><Letters x={765} y={base - h1 - 24} size={72} color={SPOT}>−16%</Letters></g>
      <Letters x={295} y={1170} size={54}>1973</Letters><Letters x={765} y={1170} size={54}>1974</Letters>
      {less > 0 && <g opacity={1 - study}><Tag x={540} y={800} w={720} size={54} p={less}>PEOPLE DROVE LESS</Tag></g>}
      {study > 0 && <Tag x={540} y={800} w={900} size={50} p={study} wash>3,000 TO 5,000 LIVES</Tag>}
      {study > 0 && <Tag x={540} y={892} w={790} size={34} p={study}>CREDITED TO THE LIMIT, 1974</Tag>}
      <g>
        <path d="M70 1262H1010" stroke={INK} strokeWidth={5} strokeDasharray="36 24" strokeDashoffset={frame * 6 - 3 * less * Math.max(0, frame - cue("People"))} />
      </g>
      <Car x={470} y={1254} s={0.42} roll={-frame * 9} wash />
    </Sheet>
  );
};

/** A straight Texas road, its sign, and the old dial set beside it. */
const Texas = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const drop = p(cue("ended") - 2, 18), sign = p(cue("Texas") - 8, 18), dial = p(cue("Right") - 6, 16);
  return (
    <Sheet>
      <Frame>
        <Sky box={[70, 200, 940, 480]} />
        <path d={rect(70, 690, 940, 590)} fill={PAPER} /><path d="M70 690Q300 668 540 686T1010 684" fill="none" stroke={INK} strokeWidth={7} />
        {Array.from({ length: 26 }, (_, i) => { const u = ((rnd(i) + frame * 0.008) % 1) ** 2, side = i % 2 ? 1 : -1, x = 540 + side * mix(40 + 300 * rnd(i + 9), 560 + 500 * rnd(i + 9), u), y = mix(695, 1290, u), s = 0.3 + 1.5 * u; return <path key={i} d={`M0 0l10 -30l6 28l12 -22l2 24Z`} transform={`translate(${x} ${y}) scale(${s})`} fill={INK} />; })}
        <Road cx={540} top={688} bottom={1280} wTop={24} wBot={620} t={frame / 14} />
        {drop < 1 && <g transform={`translate(${850 + 200 * drop} ${1180 + 700 * drop}) rotate(${50 * drop})`}><Sign n="55" s={1.2} post={290} /></g>}
        {sign > 0 && <g transform={`translate(${mix(580, 850, sign)} ${mix(700, 1180, sign)}) scale(${mix(0.08, 1, sign)})`}><Sign n="85" s={1.2} post={290} color={SPOT} /></g>}
        {dial > 0 && <g transform={`translate(${mix(-260, 325, dial)} 800)`}><circle r={242} fill={PAPER} /><Dial r={200} v={85 - 0.6 * Math.abs(Math.sin(frame * 1.7))} big={1} /></g>}
      </Frame>
      <g opacity={1 - p(cue("Now") - 4, 8)}><Tag x={540} y={290} w={330} size={80} p={p(cue("1995") - 6, 10)} wash>1995</Tag></g>
      <Tag x={540} y={290} w={860} size={54} p={p(cue("Texas") - 4, 12)}>STATE HIGHWAY 130</Tag>
    </Sheet>
  );
};

/** The same signpost: 55 turns over to 21, a glass beside it; then the sign widens into the invitation. */
const Trick = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const flip = p(cue("1984") - 4, 20), glass = p(cue("alcohol") - 10, 20), age = p(cue("21") - 6, 12), sub = p(cue("Subscribe") - 8, 16), w = Math.abs(Math.cos(flip * Math.PI)), back = flip > 0.5;
  const fill = clamp((frame - cue("alcohol")) / 40), top = 1085 - 330 * fill;
  const GL = "M600 700H900L868 1110H632Z";
  return (
    <Sheet>
      {sub < 1 && <g transform={`translate(${-1100 * sub} 0)`}>
        <path d="M70 1180H1010" stroke={INK} strokeWidth={9} /><path d={hatch([70, 1184, 940, 80], flat(0.45), 0, 13, 6, 1)} fill={INK} />
        {/* stacked banknotes at the foot of the post */}
        <Block at={[mix(530, 290, glass), 560, 22, 620]} tone={column(mix(530, 290, glass), 22)} angle={90} gap={6} w={4} line={5} />
        {[0, 1, 2, 3, 4, 5].map((i) => <g key={i} transform={`translate(${mix(541, 301, glass) - 130 + (i % 2) * 12} ${1142 - i * 34})`}><Block at={[0, 0, 250, 36]} tone={flat(0.3)} angle={0} gap={8} w={4} line={5} /><circle cx={125} cy={18} r={13} fill={SPOT} /></g>)}
        <g transform={`translate(${mix(541, 301, glass)} 560) scale(${Math.max(0.03, w)} 1) rotate(${1.2 * Math.sin(frame / 14)})`}>
          <path d="M-196 -236H212V250H-196Z" fill={INK} /><path d="M-206 -246H206V240H-206Z" fill={PAPER} stroke={INK} strokeWidth={10} /><path d="M-186 -226H186V220H-186Z" fill="none" stroke={INK} strokeWidth={4} />
          {back
            ? <><Letters x={3} y={-136} size={66}>AGE</Letters><text y={150} textAnchor="middle" fontFamily={ROMAN} fontWeight={700} fontSize={320} fill={SPOT} opacity={age}>21</text>{age < 1 && <text y={130} textAnchor="middle" fontFamily={ROMAN} fontWeight={700} fontSize={280} fill={INK} opacity={1 - age}>?</text>}</>
            : <><Letters x={3} y={-150} size={44}>SPEED LIMIT</Letters><text y={150} textAnchor="middle" fontFamily={ROMAN} fontWeight={700} fontSize={320} fill={INK}>55</text></>}
        </g>
        {glass > 0 && <g transform={`translate(${700 * (1 - glass)} 70)`}>
          <path d="M890 780Q1000 770 984 900Q970 1010 872 1010" fill="none" stroke={INK} strokeWidth={34} /><path d="M890 780Q1000 770 984 900Q970 1010 872 1010" fill="none" stroke={PAPER} strokeWidth={20} />
          <Cut d={GL} box={[600, 700, 300, 410]} tone={column(600, 300)} angle={90} gap={16} w={6} line={9} />
          <Clip d={GL}><path d={rect(590, top, 320, 1120 - top)} fill={SPOT} opacity={0.5} style={{ mixBlendMode: "multiply" }} />
            {Array.from({ length: 12 }, (_, i) => { const y = 1100 - ((frame * 2.2 + i * 47) % 340); return y > top + 14 ? <circle key={i} cx={650 + rnd(i) * 200} cy={y} r={5 + 5 * rnd(i + 5)} fill={PAPER} stroke={INK} strokeWidth={2.5} /> : null; })}
            {fill > 0 && <path d={`M590 ${top + 12}Q640 ${top + 34} 690 ${top + 12}T790 ${top + 12}T910 ${top + 12}V${top - 42}Q860 ${top - 66} 810 ${top - 42}T700 ${top - 42}T590 ${top - 42}Z`} fill={PAPER} stroke={INK} strokeWidth={5} />}
          </Clip>
          <path d={GL} fill="none" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
        </g>}
      </g>}
      {sub > 0 && <g transform={`translate(${1100 * (1 - sub)} 0)`}>
        <Road cx={540} top={830} bottom={1280} wTop={40} wBot={900} t={frame / 20} />
        <path d="M70 830H1010" stroke={INK} strokeWidth={7} />
        {[250, 808].map((x) => <Block key={x} at={[x, 640, 24, 330]} tone={column(x, 24)} angle={90} gap={6} w={4} line={5} />)}
        <path d="M96 346H1004V700H96Z" fill={INK} /><path d="M82 330H990V684H82Z" fill={SPOT} stroke={INK} strokeWidth={9} /><path d="M104 352H968V662H104Z" fill="none" stroke={PAPER} strokeWidth={6} />
        <Letters x={540} y={540} size={154} color={PAPER}>Subscribe</Letters>
        <Letters x={540} y={622} size={44} color={PAPER} p={p(cue("rules") - 12, 20)}>WHO WROTE THE RULES?</Letters>
      </g>}
    </Sheet>
  );
};

export const scenes = [Stop, Shortage, Lever, Fifty, Deaths, Texas, Trick];
