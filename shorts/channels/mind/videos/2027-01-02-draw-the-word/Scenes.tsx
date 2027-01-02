import type { ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import script from "./script.json";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const { bg, ink, accent, muted } = script.palette;
const RULE = "#C9D6F2", WHITE = "#FFFFFF", G = 1240;
type P = [number, number];
type Face = "smile" | "flat" | "gasp" | "grit";
const pen = { stroke: ink, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const useRamp = () => {
  const f = useCurrentFrame();
  return (a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};

/** A page from an exercise book. Everything inside `children` has a line that trembles, as if redrawn by hand. */
const Page = ({ children, type }: { children: ReactNode; type?: ReactNode }) => {
  const seed = Math.floor(useCurrentFrame() / 7) % 4;
  return (
    <Canvas>
      <defs><filter id={`hand${seed}`} x="0" y="0" width="1080" height="1920" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves={1} seed={seed + 3} /><feDisplacementMap in="SourceGraphic" scale={9} xChannelSelector="R" yChannelSelector="G" /></filter></defs>
      {Array.from({ length: 24 }, (_, i) => <path key={i} d={`M0 ${100 + i * 76} H1080`} stroke={RULE} strokeWidth={3} />)}
      <g filter={`url(#hand${seed})`}>{children}</g>
      {type}
    </Canvas>
  );
};

const T = ({ x, y, size, p = 1, color = ink, at = "middle", weight = 800, children }: {
  x: number; y: number; size: number; p?: number; color?: string; at?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => <text x={x} y={y + (1 - p) * 20} fontSize={size} fontWeight={weight} fill={color} opacity={p} textAnchor={at} letterSpacing={size > 90 ? -3 : 0}>{children}</text>;
const Note = ({ x = 1005, y = 1282 }: { x?: number; y?: number }) => <T x={x} y={y} size={34} at="end" weight={500} color={muted}>illustration</T>;
const Floor = () => <path d={`M70 ${G} H1010`} {...pen} strokeWidth={7} />;

/** Things the students might draw, each in a 100 x 100 box around (0, 0). */
const ICON = {
  apple: ["M0 -22 C-18 -38 -46 -26 -42 6 C-39 34 -18 48 0 40 C18 48 39 34 42 6 C46 -26 18 -38 0 -22", "M0 -22 C0 -34 4 -42 12 -50", "M10 -36 C20 -52 36 -48 38 -44 C32 -32 20 -30 10 -36"],
  boat: ["M-46 18 H46 L28 42 H-28 Z", "M0 18 V-46", "M4 -42 L38 8 H4", "M-4 -30 L-30 8 H-4"],
  key: ["M-12 0 A18 18 0 1 0 -12 1", "M-12 0 H46", "M30 0 V18", "M44 0 V22"],
  fish: ["M-44 0 C-24 -34 14 -30 28 0 C14 30 -24 34 -44 0", "M28 0 L48 -22 V22 Z", "M-24 -6 h1"],
  house: ["M-36 -4 V42 H36 V-4", "M-46 2 L0 -42 L46 2", "M-10 42 V14 H10 V42"],
  umbrella: ["M-46 2 C-40 -52 40 -52 46 2 Z", "M0 -40 V34 C0 48 20 48 20 34"],
  star: ["M0 -46 L13 -14 L46 -12 L20 10 L29 43 L0 24 L-29 43 L-20 10 L-46 -12 L-13 -14 Z"],
  cup: ["M-34 -26 H24 L18 38 H-28 Z", "M23 -14 C48 -16 46 18 20 18", "M-16 -38 q6 -7 0 -14 M4 -38 q6 -7 0 -14"],
} as const;
type Thing = keyof typeof ICON;
const Sketch = ({ of, x, y, s = 1, p = 1, w = 7, color = accent, dash }: { of: Thing; x: number; y: number; s?: number; p?: number; w?: number; color?: string; dash?: boolean }) => {
  const paths = ICON[of], n = paths.length;
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{paths.map((d, i) => {
    const k = clamp(p * n - i);
    return k > 0 && <path key={i} d={d} {...pen} stroke={color} strokeWidth={w / s} {...(dash ? { strokeDasharray: `${14 / s} ${14 / s}`, opacity: k } : { pathLength: 1, strokeDasharray: "1 2", strokeDashoffset: 1 - k })} />;
  })}</g>;
};
const Card = ({ x, y, w = 150, h = 150, tilt = 0, k = 1, children }: { x: number; y: number; w?: number; h?: number; tilt?: number; k?: number; children?: ReactNode }) => (
  <g opacity={clamp(k * 2)} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${0.5 + 0.5 * k})`}><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} {...pen} strokeWidth={7} style={{ fill: WHITE }} />{children}</g>
);
/** Pencil with its point at (x, y). */
const Pencil = ({ x, y, a = 35, s = 1, color = accent }: { x: number; y: number; a?: number; s?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><path d="M0 0 L-14 -32 V-132 H14 V-32 Z" {...pen} strokeWidth={6 / s} style={{ fill: color }} /><path d="M0 0 L-14 -32 H14 Z" {...pen} strokeWidth={6 / s} style={{ fill: WHITE }} /></g>
);

/** Scribble-haired person; feet at (x, y), hands given on the canvas. */
const Kid = ({ x, y = G, h, l, r, face = "flat", look = [0, 0], lean = 0, hair = 0, phones }: {
  x: number; y?: number; h: number; l?: P; r?: P; face?: Face; look?: P; lean?: number; hair?: number; phones?: boolean;
}) => {
  const f = useCurrentFrame(), breathe = Math.sin(f / 11 + x) * h * 0.006, R = h * 0.15, w = Math.max(5, h * 0.022);
  const hip: P = [x + lean * 0.25, y - h * 0.34], neck: P = [x + lean, y - h * 0.68 + breathe], sh: P = [x + lean * 0.9, y - h * 0.61 + breathe];
  const limb = (to: P, s: number) => `M${sh[0]} ${sh[1]} Q${mix(sh[0], to[0], 0.5) + s * h * 0.06} ${mix(sh[1], to[1], 0.5) + h * 0.09} ${to[0]} ${to[1]}`;
  const mouth = { smile: "M-18 14 Q0 36 18 14", flat: "M-12 20 Q2 17 14 20", gasp: "M0 12 a9 11 0 1 0 .1 0 Z", grit: "M-18 15 H18 V27 H-18 Z M-6 15 V27 M6 15 V27" }[face];
  const wigs = ["M-40 -30 Q-34 -66 -16 -48 Q-10 -76 6 -50 Q22 -74 26 -44 Q46 -56 42 -26", "M-46 -18 C-60 20 -62 34 -66 44 M46 -18 C60 20 62 34 66 44 M-46 -18 C-34 -62 34 -62 46 -18", "M-8 -49 Q-18 -76 -32 -74 M0 -50 Q0 -80 4 -84 M9 -49 Q20 -74 34 -72"];
  const shut = (f + x * 3) % 100 < 4;
  return (
    <g {...pen} strokeWidth={w}>
      {[-1, 1].map((s) => <path key={s} d={`M${hip[0]} ${hip[1]} Q${x + s * h * 0.1} ${y - h * 0.18} ${x + s * h * 0.08} ${y} h${s * h * 0.035}`} />)}
      <path d={`M${hip[0]} ${hip[1]} Q${x + lean * 0.4} ${y - h * 0.5} ${neck[0]} ${neck[1]}`} />
      <path d={limb(l ?? [x - h * 0.15, y - h * 0.34], -1)} /><path d={limb(r ?? [x + h * 0.15, y - h * 0.34], 1)} />
      <g transform={`translate(${neck[0]} ${neck[1] - R * 0.96}) rotate(${lean * 0.12}) scale(${R / 50})`} strokeWidth={(w * 50) / R}>
        <circle r={50} style={{ fill: WHITE }} /><path d={wigs[hair % 3]} strokeWidth={9} />
        <g transform={`translate(${look[0] * 13} ${look[1] * 11})`}>
          {[-15, 14].map((e) => shut ? <path key={e} d={`M${e - 6} -6 h12`} strokeWidth={6} /> : <ellipse key={e} cx={e} cy={-6} rx={5.5} ry={7.5} fill={ink} stroke="none" />)}
          <path d={mouth} strokeWidth={6} style={{ fill: face === "gasp" ? ink : "none" }} />
        </g>
        {phones && <><path d="M-54 2 C-58 -76 58 -76 54 2" strokeWidth={9} />{[-56, 56].map((e) => <rect key={e} x={e - 11} y={-14} width={22} height={36} rx={9} style={{ fill: accent }} />)}</>}
      </g>
    </g>
  );
};

/** What came back: pictures over one head, a few words over the other. */
const Open = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const things: Thing[] = ["apple", "boat", "key", "fish", "house"], words = ["cup", "star"];
  const t = cue("twice") - 4, toss = (i: number) => Math.sin(f / 9 + i * 1.7) * 7;
  return (
    <Page type={<>
      <T x={540} y={330} size={120} p={p(t, 10)} color={accent}>over 2× as many</T>
      <T x={285} y={1290 - 10} size={54} color={accent}>drew</T><T x={805} y={1280} size={54}>wrote</T>
      <T x={540} y={1275} size={34} weight={500} color={muted}>illustration</T>
    </>}>
      <path d="M70 1215 H1010" {...pen} strokeWidth={7} />
      {things.map((o, i) => <Card key={o} x={[205, 365, 128, 285, 442][i]!} y={[690, 690, 530, 530, 530][i]! + toss(i)} w={136} h={136} k={p(i < 2 ? -12 + i * 5 : t + (i - 2) * 5, 12)} tilt={toss(i + 4) * 0.5}><Sketch of={o} x={0} y={0} s={1} p={ramp(i < 2 ? -8 : t + i * 4, i < 2 ? 14 : t + 16 + i * 4)} /></Card>)}
      {words.map((o, i) => <Card key={o} x={805} y={525 + i * 140 + toss(i + 7)} w={220} h={105} k={p(-10 + i * 6, 12)} tilt={toss(i) * 0.5}><T x={0} y={20} size={60}>{o}</T></Card>)}
      <Kid x={285} y={1215} h={400} face={f > t ? "smile" : "flat"} look={[0, -0.7]} hair={0} l={[185, mix(1010, 890, p(t)) + toss(1)]} r={[385, mix(1010, 890, p(t)) + toss(3)]} />
      <Kid x={805} y={1215} h={400} face={f > cue("instead") ? "gasp" : "flat"} look={f > cue("instead") ? [-1, -0.5] : [0, -0.7]} hair={1} r={[880, f > cue("instead") ? 935 + toss(2) * 0.5 : 1075]} />
    </Page>
  );
};

/** Two desks, one clock. */
const Test = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const start = cue("spent"), draw = ramp(cue("drawing") - 8, cue("one") + 8), from = cue("writing") - 8, write = ramp(from, from + 48);
  const lines = 5, n = write * lines, row = Math.min(lines - 1, Math.floor(n)), along = clamp(n - row);
  const a = draw * Math.PI * 2, pa: P = draw > 0 && draw < 1 ? [300 + Math.sin(a * 2) * 95, 640 - Math.cos(a) * 95] : [400, 740];
  const pb: P = write > 0 && write < 1 ? [650 + along * 190, 496 + row * 62] : [760, 775];
  const clock = p(start - 6), sec = ramp(start, from + 48);
  return (
    <Page type={<>
      {f < start - 6 && <T x={540} y={320} size={125} p={p(cue("30") - 4)}>30 students</T>}
      <T x={470} y={335} size={120} at="start" p={clock} color={accent}>40 sec</T>
      <Note y={1278} />
    </>}>
      <g opacity={clock} transform="translate(340 295)"><circle r={88} {...pen} strokeWidth={9} style={{ fill: WHITE }} /><path d="M-18 -104 H18" {...pen} strokeWidth={14} /><path d="M0 0 V-62" {...pen} stroke={accent} strokeWidth={10} transform={`rotate(${sec * 360})`} /></g>
      <path d="M90 415 H510 V845 H90 Z M590 415 H1000 V845 H590 Z" {...pen} strokeWidth={9} style={{ fill: WHITE }} />
      {f < start - 2 ? <g opacity={p(cue("simple") - 4)}><T x={300} y={665} size={100} p={p(cue("apple") - 8)}>apple</T><T x={795} y={665} size={100} p={p(cue("apple") - 8)}>apple</T></g> : <>
        <T x={300} y={478} size={46} color={muted}>apple</T><Sketch of="apple" x={300} y={658} s={2.6} p={draw} w={11} />
        {Array.from({ length: lines }, (_, i) => <g key={i}><clipPath id={`row${i}`}><rect x={600} y={424 + i * 62} width={50 + 250 * clamp(n - i)} height={80} /></clipPath><g clipPath={n > i ? `url(#row${i})` : undefined} opacity={n > i ? 1 : 0}><T x={650} y={488 + i * 62} size={60} at="start">apple</T></g></g>)}
      </>}
      <Floor />
      <Pencil x={pa[0]} y={pa[1]} a={155} s={0.9} /><Pencil x={pb[0]} y={pb[1]} a={155} s={0.9} color={muted} />
      <Kid x={190} h={350} hair={2} look={[0.6, -0.8]} face={draw > 0.9 ? "smile" : "flat"} r={[pa[0] + 50, pa[1] + 95]} />
      <Kid x={925} h={350} hair={1} look={[-0.6, -0.8]} face={write > 0.55 ? "grit" : "flat"} l={[pb[0] + 50, pb[1] + 95]} />
    </Page>
  );
};

/** The dial holds 40 seconds; the red slice is 4 of them. */
const Quick = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const four = ramp(cue("just") - 4, cue("4") + 4), left = mix(40, 4, four * four * (3 - 2 * four)), ang = (left / 40) * Math.PI * 2;
  const go = ramp(cue("seconds") - 4, cue("word") + 8), win = p(cue("still") - 6, 12), R = 205;
  const tip: P = [750 + Math.sin(f * 1.1) * 85, 640 + Math.cos(f * 0.8) * 65], busy = go > 0 && go < 1;
  const jolt = busy ? Math.sin(f * 1.4) * 6 : 0, cy = mix(640, 655, win);
  return (
    <Page type={<>
      <T x={285} y={935} size={150} color={accent}>{Math.round(left)}</T><T x={285} y={1000} size={56}>seconds</T>
      <T x={1005} y={335} size={104} at="end" p={p(cue("still") - 4)} color={accent}>still won</T>
      <Note y={1278} />
    </>}>
      <circle cx={285} cy={600 - 20} r={R} {...pen} strokeWidth={10} style={{ fill: WHITE }} />
      {left > 39.9 ? <circle cx={285} cy={580} r={R - 16} fill={accent} /> : <path d={`M285 580 V${580 - R + 16} A${R - 16} ${R - 16} 0 ${ang > Math.PI ? 1 : 0} 1 ${285 + Math.sin(ang) * (R - 16)} ${580 - Math.cos(ang) * (R - 16)} Z`} fill={accent} />}
      <path d="M262 352 H308 M285 352 V374" {...pen} strokeWidth={14} />
      <Floor />
      <g transform={`rotate(${win * Math.sin(f / 6) * 4} 750 ${cy})`}><rect x={595} y={cy - 155} width={310} height={310} rx={8} {...pen} strokeWidth={9} style={{ fill: WHITE }} /><Sketch of="boat" x={750} y={cy} s={2.5} p={go} w={12} /></g>
      <Kid x={750 + jolt} h={380} hair={0} lean={jolt} face={win > 0.5 ? "smile" : busy ? "grit" : "gasp"} look={[0, -0.8]} l={[mix(640, 610, win), mix(1000, 815, win)]} r={win > 0 ? [mix(840, 890, win), mix(870, 815, win)] : [busy ? tip[0] + 50 : 890, busy ? tip[1] + 100 : 850]} />
      {win < 0.3 && <Pencil x={busy ? tip[0] : 830} y={busy ? tip[1] : 755} a={152} s={0.95} />}
    </Page>
  );
};

/** All set, and then the paper leaves. */
const Ready = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const idea = ramp(-6, cue("helped") + 4), nv = cue("never"), gone = ramp(nv - 4, nv + 12), g2 = gone * gone, after = f > nv + 2;
  const hover = Math.sin(f / 6) * 10;
  return (
    <Page type={<>
      <T x={70} y={1000} size={74} at="start" p={p(cue("helped") - 4)} color={accent}>helped</T>
      <T x={70} y={1075} size={74} at="start" p={p(nv + 4)}>without</T><T x={70} y={1145} size={74} at="start" p={p(nv + 7)}>drawing</T>
      <Note y={1278} />
    </>}>
      <path d="M150 560 C90 420 210 290 340 330 C420 210 640 220 680 330 C820 290 920 430 850 550 C900 700 740 770 640 715 C560 800 380 800 320 715 C190 760 100 680 150 560 Z" {...pen} strokeWidth={10} style={{ fill: WHITE }} />
      <circle cx={615} cy={800} r={24} {...pen} strokeWidth={8} style={{ fill: WHITE }} /><circle cx={600} cy={856} r={13} {...pen} strokeWidth={7} style={{ fill: WHITE }} />
      <g transform={`translate(500 520) rotate(${Math.sin(f / 14) * 4})`}><Sketch of="umbrella" x={0} y={0} s={3.6} p={0.25 + idea * 0.75} w={13} /></g>
      <Floor />
      <g transform={`translate(${g2 * 520} ${-g2 * 130}) rotate(${g2 * 40} 880 1060)`}><path d="M780 1000 H985 V1150 H780 Z" {...pen} strokeWidth={9} style={{ fill: WHITE }} /></g>
      <path d="M760 1160 H1000 M785 1160 V1240 M975 1160 V1240" {...pen} strokeWidth={10} />
      <Pencil x={850} y={(after ? 1040 : 1020) + hover} a={22} s={1} />
      <Kid x={570} h={390} hair={2} face={after ? "gasp" : "smile"} look={after ? [1, 0.2] : [0.2, -1]} r={[885, 950 + hover]} l={[500, 1120]} />
    </Page>
  );
};

/** Busy hand, slippery words. */
const Doodle = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const loop = ramp(-25, cue("listening")), least = p(cue("least") - 8, 12), listen = cue("another");
  const pts = Array.from({ length: 200 }, (_, i) => { const u = i / 199, a = u * Math.PI * 22; return [180 + u * 390 + Math.cos(a) * 62, 560 + Math.sin(u * 9) * 75 + Math.sin(a) * 75] as P; });
  const upto = Math.max(2, Math.floor(loop * 200)), tip = pts[upto - 1]!;
  const words = ["river", "lamp", "horse", "coat", "bread"];
  return (
    <Page type={<>
      <T x={70} y={320} size={104} at="start" p={f < cue("remembered") - 4 ? 1 : 0}>just doodling</T>
      <T x={70} y={320} size={88} at="start" p={p(cue("remembered") - 4)} color={accent}>remembered least</T>
      <Note y={1278} />
    </>}>
      <rect x={80} y={400} width={600} height={340} rx={8} {...pen} strokeWidth={9} style={{ fill: WHITE }} />
      <path d={`M${pts.slice(0, upto).map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" L")}`} {...pen} stroke={muted} strokeWidth={8} />
      <Floor />
      <Kid x={360} h={390} hair={0} phones look={[0.3, -0.9]} face={least > 0.5 ? "gasp" : "smile"} r={[tip[0] + 50, tip[1] + 100]} l={least > 0.5 ? [240, 960] : [295, 1110]} />
      <Pencil x={tip[0]} y={tip[1]} a={152} color={muted} />
      <path d="M800 560 h45 l60 -50 v170 l-60 -50 h-45 Z" {...pen} strokeWidth={9} style={{ fill: accent }} />
      {[0, 1].map((i) => <path key={i} d={`M${930 + i * 32} ${565 - i * 18} q${20 + i * 8} ${30 + i * 18} 0 ${60 + i * 36}`} {...pen} strokeWidth={8} opacity={0.4 + 0.6 * Math.abs(Math.sin(f / 6 + i))} />)}
      {words.map((w, i) => { const u = f - listen + 8 - i * 17; if (u < 0) return null; const y = Math.min(1218 - (i > 2 ? 62 : 0), 795 + 0.55 * u * u), x = [600, 765, 935, 680, 850][i]!; return <T key={w} x={x} y={y} size={52} color={muted}>{w}</T>; })}
    </Page>
  );
};

/** Three pages: the pile, the row of ten, the crowd of 91. */
const Limits = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const b = cue("When") - 5, c = cue("And") - 5, gone = p(cue("vanished") - 6, 12);
  if (f < b) {
    const n = 65 * ramp(-14, cue("papers") + 6), lim = p(cue("limits") - 6);
    return (
      <Page type={<><T x={70} y={340} size={130} at="start">65 papers</T><T x={1005} y={600} size={84} at="end" color={accent} p={p(cue("clear") - 4)}>clear boost</T><T x={1005} y={695} size={84} at="end" p={lim}>with limits</T></>}>
        <Floor />
        {Array.from({ length: Math.floor(n) }, (_, i) => <path key={i} d={`M${100 + ((i * 37) % 23)} ${G - 8 - i * 11.5} h330`} {...pen} stroke={i % 9 === 4 ? accent : ink} strokeWidth={6} />)}
        <Kid x={760} h={430} hair={1} face={lim > 0.5 ? "flat" : "smile"} look={[-1, -0.3]} l={[600, 1000 + Math.sin(f / 6) * 12]} r={[850, lim > 0.5 ? 930 : 1090]} />
      </Page>
    );
  }
  if (f < c) {
    const things: (Thing | null)[] = ["apple", "boat", "key", null, "fish", "house", "umbrella", "star", null, "cup"];
    return (
      <Page type={<><T x={70} y={335} size={120} at="start" color={accent}>80% drawn</T><T x={700} y={1120} size={92} p={gone}>edge gone</T></>}>
        {things.map((o, i) => { const x = 158 + (i % 5) * 191, y = 500 + Math.floor(i / 5) * 200; return <Card key={i} x={x} y={y + Math.sin(f / 9 + i) * 4} w={168} h={168} k={p(b - 8 + i * 2, 10)}>{o ? <Sketch of={o} x={0} y={0} s={1.15} p={ramp(b + i * 3, b + 18 + i * 3)} color={gone > 0.5 ? muted : accent} /> : <T x={0} y={18} size={56}>{i === 3 ? "tree" : "sock"}</T>}</Card>; })}
        <Floor />
        <Kid x={270} h={390} hair={2} look={[0.3, -1]} face={gone > 0.5 ? "gasp" : "smile"} l={[gone > 0.5 ? 165 : 205, gone > 0.5 ? 960 : 1100]} r={[gone > 0.5 ? 375 : 335, gone > 0.5 ? 960 : 1100]} />
      </Page>
    );
  }
  const no = p(cue("no") - 5, 12);
  return (
    <Page type={<><T x={70} y={335} size={130} at="start">91 people</T><T x={1005} y={430} size={84} at="end" color={accent} p={no}>no boost</T></>}>
      {Array.from({ length: 91 }, (_, i) => {
        const col = i % 13, row = Math.floor(i / 13), k = p(c - 6 + row * 2, 9), x = 108 + col * 72, y = 585 + row * 107 - (1 - k) * 16, sh = no * Math.sin(f / 4 + col) * 2;
        return <g key={i} opacity={k} {...pen} strokeWidth={5} transform={`translate(${x + sh} ${y})`}><circle cy={-60} r={15} style={{ fill: WHITE }} /><path d={`M0 -45 V-20 M0 -20 L-10 0 M0 -20 L10 0 M-19 ${mix(-24, -42, no)} Q-10 ${mix(-34, -28, no)} 0 -38 Q10 ${mix(-34, -28, no)} 19 ${mix(-24, -42, no)}`} /></g>;
      })}
    </Page>
  );
};

/** One picture in a page of words, then a name signed across it. */
const Finale = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const s = cue("Subscribe,") - 6, odd = p(cue("odd") - 6, 12), sign = ramp(s, s + 24), signed = f >= s;
  const list = ["lamp", "coat", "river", "bread", "", "horse", "sock", "tree", "spoon"];
  const tip: P = [90 + sign * 885, 545 + Math.sin(sign * 40) * 45], ul = ramp(s + 24, s + 36), done = ul >= 1;
  const end: P = signed ? (sign < 1 ? tip : [mix(980, 120, 1 - ul), 625 + Math.sin(ul * 9) * 8]) : [930, 960];
  return (
    <Page type={signed && <><clipPath id="sign"><rect x={0} y={380} width={tip[0] + 15} height={300} /></clipPath><g clipPath="url(#sign)"><T x={540} y={575} size={184} color={accent}>Subscribe</T></g></>}>
      <g opacity={signed ? 0 : 1}>{list.map((w, i) => {
        const x = 220 + (i % 3) * 320, y = 340 + Math.floor(i / 3) * 190, mid = i === 4;
        return <Card key={i} x={x} y={y} w={mid ? 250 + odd * 14 : 250} h={mid ? 150 + odd * 14 : 150} tilt={mid ? odd * Math.sin(f / 5) * 3 : 0}>{mid ? <Sketch of="apple" x={0} y={4} s={1.15 + odd * 0.25} p={ramp(-10, cue("works"))} w={10} /> : <T x={0} y={18} size={56} color={muted}>{w}</T>}</Card>;
      })}</g>
      {signed && <path d="M110 632 Q300 612 520 632 T975 626" {...pen} strokeWidth={12} pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - ul} />}
      <Floor />
      <Kid x={200} h={330} hair={1} face={odd > 0.5 ? "smile" : "flat"} look={[0.7, -0.8]} l={[108, 1085 - (done ? 110 : 0) + Math.sin(f / 5) * 8]} r={[300, 1085 - (done ? 110 : 0) - Math.sin(f / 5) * 8]} />
      <Kid x={475} h={300} hair={0} face="smile" look={[0.3, -0.9]} l={[405, done ? 990 + Math.sin(f / 4) * 10 : 1120]} r={[545, done ? 990 - Math.sin(f / 4) * 10 : 1120]} />
      {(() => { const hx = done ? 950 : end[0] + 60, px = signed ? mix(780, Math.max(160, Math.min(900, end[0] - 20)), signed && !done ? 1 : 0) : 780; return <>
        {!signed || done ? <Kid x={780} h={400} hair={2} face="smile" look={done ? [-0.2, 0] : [-0.5, -0.9]} l={[690, done ? 985 : 1090]} r={[930, 920 + Math.sin(f / 5) * 10]} /> : null}
        <Pencil x={done || !signed ? hx - (signed ? 20 : 60) : end[0]} y={done || !signed ? 815 + Math.sin(f / 5) * 10 : end[1]} a={done || !signed ? 190 : 150} s={signed && !done ? 1.5 : 1} />
        {signed && !done && <Kid x={780} h={400} hair={2} face="gasp" look={[(px - 780) / 400, -1]} l={[690, 920]} r={[875, 920]} />}
      </>; })()}
    </Page>
  );
};

export const scenes = [Open, Test, Quick, Ready, Doodle, Limits, Finale];
