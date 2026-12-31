import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";
import { Bosun, Ila, Sheet } from "../../cast";

const INK = "#160D0A";
const GLOW = "#FFC766";
const PALE = "#FFF0C8";
const LEAF = "#A9DDB4";
const ROPE = "#F2C27A";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const useTremor = (seed: number, size = 4) => {
  const f = useCurrentFrame();
  return size * (Math.sin(f / 11 + seed) * 0.6 + Math.sin(f / 6.3 + seed * 2.7) * 0.4);
};
const swell = (y: number, length: number, height: number, shift: number) => {
  let d = `M${-length * 2 + (((shift % length) + length) % length)} ${y}`;
  for (let i = 0; i < 1500 / length + 3; i++) d += ` q${length / 4} ${-height} ${length / 2} 0 t${length / 2} 0`;
  return `${d} V1920 H-900 Z`;
};
const Maren = ({ raise = 0, held }: { raise?: number; held?: ReactNode }) => (
  <g fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-100 0 Q-86 -190 -44 -282 Q0 -306 46 -280 Q92 -180 104 0 Z" stroke="none" />
    <g transform="translate(-2 -345)">
      <circle r={52} stroke="none" /><circle cx={42} cy={-44} r={25} stroke="none" />
      <path d="M-46 -14 L-74 10 L-44 16 Z" stroke="none" />
      <path d="M-40 32 Q-50 44 -34 50 L-10 48 Z" stroke="none" />
      <path d="M-34 -8 q10 -10 20 0 M-32 26 q10 6 18 0 M6 -40 q34 14 38 -4" fill="none" stroke={GLOW} strokeWidth={4} />
    </g>
    <path d="M-62 -250 L0 -190 L64 -250 M-74 -200 L0 -130 L78 -200" stroke={GLOW} strokeWidth={6} fill="none" />
    <path d="M-88 -34 q22 -22 44 0 q22 -22 44 0 q22 -22 44 0 q22 -22 44 0" stroke={GLOW} strokeWidth={5} fill="none" />
    <g transform={`translate(-34 -246) rotate(${raise})`}>
      <path d="M0 0 L-58 46 L-112 14" strokeWidth={28} fill="none" />
      <g transform={`translate(-128 8) rotate(${-raise})`}>{held}</g>
      <circle cx={-118} cy={12} r={17} stroke="none" />
    </g>
  </g>
);
const FullMoon = ({ r }: { r: number }) => (
  <g>
    <circle r={r * 1.5} fill="url(#lamp)" opacity={0.7} />
    <circle r={r} fill={PALE} stroke="#C98A45" strokeWidth={r * 0.04} />
    <path d={`M${-r * 0.5} ${-r * 0.3} q${r * 0.3} ${-r * 0.3} ${r * 0.5} 0 q${-r * 0.1} ${r * 0.3} ${-r * 0.5} 0 Z M${r * 0.05} ${r * 0.3} q${r * 0.3} ${-r * 0.35} ${r * 0.55} ${-r * 0.1} q${-r * 0.1} ${r * 0.4} ${-r * 0.55} ${r * 0.1} Z M${-r * 0.55} ${r * 0.35} q${r * 0.12} ${-r * 0.16} ${r * 0.28} 0 q${-r * 0.12} ${r * 0.16} ${-r * 0.28} 0 Z`} fill="#F0B766" />
  </g>
);
/** The two sides of the water. Above is amber, below is jade, and the line between them is at y. */
const Halves = ({ y, x = 540, lit = 0 }: { y: number; x?: number; lit?: number }) => (
  <>
    <defs>
      <radialGradient id="dusk" gradientUnits="userSpaceOnUse" cx={x} cy={y - 170} r={900}>
        <stop offset="0" stopColor="#F0AC58" /><stop offset="0.42" stopColor="#A8502A" /><stop offset="0.9" stopColor="#2A100A" />
      </radialGradient>
      <radialGradient id="jade" gradientUnits="userSpaceOnUse" cx={x} cy={y + 190} r={860}>
        <stop offset="0" stopColor="#B4E3B8" /><stop offset="0.42" stopColor="#3F8F79" /><stop offset="0.86" stopColor="#0B2A28" />
      </radialGradient>
      <pattern id="weave" width={9} height={9} patternUnits="userSpaceOnUse">
        <path d="M0 0H9M0 0V9" stroke="#160D0A" strokeWidth={1.4} opacity={0.17} />
      </pattern>
    </defs>
    <rect x={-1800} y={y - 2600} width={4700} height={2600} fill="url(#dusk)" />
    <rect x={-1800} y={y} width={4700} height={2600} fill="url(#jade)" />
    <rect x={-1800} y={y} width={4700} height={2600} fill="#061C1B" opacity={0.3 * (1 - lit)} />
    <rect x={-1800} y={y - 2600} width={4700} height={5200} fill="url(#weave)" />
  </>
);
/** The surface: a bright line, and slivers of light lying on it. `rough` makes it swell. */
const Surface = ({ y, rough = 0 }: { y: number; rough?: number }) => {
  const f = useCurrentFrame();
  return (
    <>
      {rough > 0.01 && <path d={swell(y, 330, 34 * rough, f * 2)} fill="#1D5A50" opacity={0.4 * rough} />}
      <path d={`M-1800 ${y} H2900`} stroke={PALE} strokeWidth={5} opacity={1 - rough} />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${((random(`s${i}`) * 1300 + f * (0.4 + (i % 3) * 0.25)) % 1300) - 130} ${y + 14 + (i % 4) * 13} h${60 + (i % 3) * 50}`} stroke={PALE} strokeWidth={4} strokeLinecap="round" opacity={0.42 - (i % 4) * 0.07} />
      ))}
    </>
  );
};
/** A moon that has been taken: only its outline. */
const NoMoon = ({ x, y, r, on = 1 }: { x: number; y: number; r: number; on?: number }) => {
  const f = useCurrentFrame();
  return <circle r={r} fill="none" stroke={PALE} strokeWidth={6} strokeDasharray="19 17" strokeLinecap="round" opacity={on} transform={`translate(${x} ${y}) rotate(${f * 0.25})`} />;
};
const Jetty = ({ from, to, y }: { from: number; to: number; y: number }) => (
  <g>
    <rect x={from} y={y - 26} width={to - from} height={26} fill={INK} />
    <path d={`M${from + 14} ${y - 13} H${to - 16}`} stroke={GLOW} strokeWidth={4} strokeDasharray="58 16" strokeLinecap="round" />
    {[to - 44, to - 210, to - 376].filter((x) => x > from).map((x) => <rect key={x} x={x} y={y - 60} width={18} height={60} fill={INK} />)}
    <rect x={from} y={y} width={to - from} height={22} fill={INK} opacity={0.55} />
  </g>
);

/** Turns any puppet into a flat shadow of one colour. */
const ShadeDefs = () => (
  <defs>
    {([["shade", "0.33 0.11 0.05", 0.78], ["deep", "0.05 0.27 0.25", 1]] as const).map(([id, rgb, a]) => {
      const [r, g, b] = rgb.split(" ");
      return <filter key={id} id={id} x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB"><feColorMatrix values={`0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 ${a} 0`} /></filter>;
    })}
  </defs>
);

/** What a lamp throws on the floor: the puppet laid down from its feet, leaning away from the light. */
const Cast = ({ x, y, lean, long, children }: { x: number; y: number; lean: number; long: number; children: ReactNode }) =>
  long < 0.02 ? null : <g filter="url(#shade)"><g transform={`translate(${x} ${y}) matrix(1 0 ${-lean * long} ${-long} 0 0)`}>{children}</g></g>;

/** Lit stones, running from y towards us. */
const Quay = ({ y, x = 540, to = 1200 }: { y: number; x?: number; to?: number }) => (
  <g>
    <defs>
      <radialGradient id="stones" gradientUnits="userSpaceOnUse" cx={x} cy={y + 60} r={760}>
        <stop offset="0" stopColor="#FFDD94" /><stop offset="0.45" stopColor="#DE8F42" /><stop offset="1" stopColor="#4A1E14" />
      </radialGradient>
      <clipPath id="quay"><rect x={-100} y={y} width={to + 100} height={1400} /></clipPath>
    </defs>
    <g clipPath="url(#quay)">
      <rect x={-100} y={y} width={1400} height={1400} fill="url(#stones)" />
      {[0, 46, 108, 188, 288, 410, 560].map((d, i) => (
        <g key={i} stroke="#6B2C15" strokeWidth={4} opacity={0.45}>
          <path d={`M-100 ${y + d} H1300`} />
          {Array.from({ length: 12 }, (_, k) => { const a = (k - 5.5 + (i % 2) * 0.5) * (110 + i * 22), e = [46, 62, 80, 100, 122, 150, 300][i]; return <path key={k} d={`M${540 + a} ${y + d} L${540 + a * 1.1} ${y + d + e}`} />; })}
        </g>
      ))}
    </g>
    <linearGradient id="dim" gradientUnits="userSpaceOnUse" x1={0} y1={1180} x2={0} y2={1350}><stop offset="0" stopColor={INK} stopOpacity={0} /><stop offset="1" stopColor={INK} stopOpacity={0.86} /></linearGradient>
    <rect x={-100} y={1180} width={to + 100} height={900} fill="url(#dim)" />
    <path d={`M-100 ${y} H${to}`} stroke={INK} strokeWidth={9} />
    {to < 1100 && <path d={`M${to} ${y} V1920`} stroke={INK} strokeWidth={16} />}
  </g>
);

const ILA_EDGE = "M-46 -302 L-30 -322 H-24 Q-50 -340 -48 -366 Q-44 -414 2 -414 Q52 -412 52 -364 Q50 -336 26 -322 H30 L46 -302 L84 -78 Q0 -56 -84 -78 Z M-28 -66 V0 M28 -66 V0";
const Empty = ({ on, color = palette.accent, width = 7 }: { on: number; color?: string; width?: number }) => (
  <path d={ILA_EDGE} fill="none" stroke={color} strokeWidth={width} strokeDasharray="19 15" strokeLinecap="round" strokeLinejoin="round" opacity={on} />
);

/** The woman under the sea, 440 tall, facing right. Her arms are given as hand positions. */
const Woman = ({ up = 0, hands }: { up?: number; hands: [number, number][] }) => (
  <g fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-16 -90 L-18 0 H8 M14 -90 L16 0 H42" strokeWidth={18} fill="none" />
    <path d="M-30 -300 Q0 -314 28 -300 L24 -214 L58 -80 Q0 -62 -54 -80 L-22 -214 Z" stroke="none" />
    <path d="M-10 -306 L4 -360" strokeWidth={24} />
    <g transform={`rotate(${lerp(8, -20, up)} 4 -350)`}>
      <ellipse cx={14} cy={-394} rx={42} ry={48} stroke="none" />
      <path d="M50 -398 l18 16 l-20 8 Z" stroke="none" />
      <path d="M-20 -420 Q-74 -380 -56 -300 Q-46 -260 -66 -220 Q-20 -270 -14 -350 Z" />
    </g>
    <path d="M-40 -98 q10 -14 20 0 q10 -14 20 0 q10 -14 20 0 q10 -14 20 0 M-20 -212 H22 M0 -196 V-130" fill="none" stroke={LEAF} strokeWidth={4} />
    {hands.map(([hx, hy], i) => {
      const sx = hx < 0 ? -20 : 20, sy = -284;
      return <g key={i}><path d={`M${sx} ${sy} Q${(sx + hx) / 2} ${Math.max(sy, hy) + 34} ${hx} ${hy}`} fill="none" strokeWidth={20} /><circle cx={hx} cy={hy} r={13} stroke="none" /></g>;
    })}
  </g>
);

/** A lamp on a pole stood in the ground. */
const Standing = () => {
  const f = useCurrentFrame();
  return (
    <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <circle cx={-46} cy={-306} r={240 * (1 + 0.04 * Math.sin(f / 2.4))} fill="url(#lamp)" stroke="none" />
      <path d="M0 0 V-380" strokeWidth={11} /><path d="M0 -376 H-46 V-350" strokeWidth={8} />
      <path d="M-66 -350 h40 l8 14 v56 l-8 12 h-40 l-8 -12 v-56 Z" strokeWidth={8} />
      <ellipse cx={-46} cy={-306} rx={12} ry={21} fill="#FFFBE6" stroke="none" />
    </g>
  );
};

/** A rope along any path, with its twist showing. */
const Rope = ({ d, width = 15, slide = 0 }: { d: string; width?: number; slide?: number }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={INK} strokeWidth={width + 9} /><path d={d} stroke={ROPE} strokeWidth={width} />
    <path d={d} stroke="#7A3618" strokeWidth={width * 0.8} strokeDasharray="5 17" strokeLinecap="butt" strokeDashoffset={slide} />
  </g>
);

const Sailor = () => (
  <g fill={INK} stroke={INK} strokeLinecap="round">
    <path d="M-7 0 V-34 M7 0 V-34" strokeWidth={9} />
    <path d="M-20 -20 L-13 -70 Q0 -78 13 -70 L20 -20 Z" stroke="none" />
    <circle cy={-86} r={13} stroke="none" /><path d="M-22 -92 H22 L13 -97 L9 -112 H-9 L-13 -97 Z" stroke="none" />
    <path d="M-11 -66 L-19 -40 M11 -66 L19 -40" strokeWidth={7} />
    <path d="M-7 -56 H7 M-8 -45 H8" stroke={GLOW} strokeWidth={3} />
  </g>
);

const lampAt = (arm: number) => {
  const a = (arm * Math.PI) / 180;
  return { x: 18 + 164 * Math.cos(a) + 134 * Math.sin(a), y: -268 + 164 * Math.sin(a) - 134 * Math.cos(a) };
};

const EveryoneElse = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 800;
  const long = lerp(0.25, 0.95, p(cue("shadow.") - 14, 20)) * (1 + 0.02 * Math.sin(f / 5));
  const none = p(cue("except") - 4, 12), look = p(cue("Ila.") - 4, 14), lamp = p(cue("holding") - 4, 16);
  const arm = lerp(6, -14, lamp) + useTremor(3, 2.4), l = lampAt(arm), lx = 490 + l.x;
  const sway = (l.x - 180) / 500;
  const post = <path d="M-20 0 V-120 Q0 -142 20 -120 V0 Z" fill={INK} />;
  const maren = <g transform="scale(-0.92 0.92)"><Maren raise={-20 + useTremor(1, 3)} /></g>;
  const bosun = <Bosun x={0} y={0} scale={0.95} flip neck={useTremor(6, 3)} turnKey={f * 9} />;
  const cast = [{ x: 215, who: maren, lean: -0.22 }, { x: 905, who: bosun, lean: 0.12 }, { x: 45, who: post, lean: -0.6 }];
  return (
    <Canvas>
      <Sheet /><ShadeDefs />
      <Halves y={620} x={lx} />
      <Surface y={620} />
      <NoMoon x={250} y={330} r={78} on={0.6} />
      <Quay y={y} x={lx} />
      {cast.map(({ x, who, lean }, i) => <Cast key={i} x={x} y={y + 6} lean={lean - sway * 0.5} long={long}>{who}</Cast>)}
      {cast.map(({ x, who }, i) => <g key={i} transform={`translate(${x} ${y + 6})`}>{who}</g>)}
      {/* Where hers should be. */}
      <g transform={`translate(490 ${y + 12}) matrix(1 0 ${0.12 + sway * 0.5} -0.95 0 0)`}><Empty on={none * (0.75 + 0.25 * Math.sin(f / 5))} color={INK} width={9} /></g>
      <circle cx={lx} cy={y + 6 + l.y} r={210 + 130 * lamp + 8 * Math.sin(f / 2.3)} fill="url(#lamp)" />
      <g transform={`rotate(${look * 4} 490 ${y})`}><Ila x={490} y={y + 6} arm={arm} stride={5} /></g>
    </Canvas>
  );
};

const StayBehind = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 840, edge = 860;
  const hit = cue("steals");
  const come = p(hit - 14, 16), back = p(hit + 5, 34);
  const wx = lerp(1330, 640, come) + back * 760;
  const taken = f >= hit + 5;
  const idle = useTremor(2, 1.4);
  const stay = p(cue("shadows") - 4, 12);
  const talk = f < cue("lie.") + 8;
  const px = 690 + (taken ? back * 620 : 0), py = y + 6 + (taken ? back * 150 : 0);
  return (
    <Canvas>
      <Sheet /><ShadeDefs />
      <Halves y={700} x={400} />
      <Surface y={700} />
      <path d={swell(905, 300, 34, f * 2.2)} fill="#1D5A50" />
      <path d={swell(985, 360, 34, -f * 1.6)} fill="#0F3A36" />
      <Quay y={y} x={420} to={edge} />
      <Cast x={690} y={y + 6} lean={-0.16} long={0.92}><g transform={`scale(3.7) rotate(${stay * Math.sin(f / 6) * 2})`}><Sailor /></g></Cast>
      <g transform={`translate(690 ${y + 6}) matrix(3.7 0 0.55 -3.4 0 0)`} opacity={stay}>
        <path d="M-12 0 V-19 H-22 L-24 -40 L-15 -72 L-14 -90 L-24 -92 L-14 -99 L-10 -114 H10 L14 -99 L24 -92 L14 -90 L15 -72 L24 -40 L22 -19 H12 V0 Z" fill="none" stroke={palette.accent} strokeWidth={2.4} strokeDasharray="6 5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g transform={`translate(${px} ${py}) rotate(${taken ? back * 95 : idle}) scale(3.7)`} opacity={1 - p(hit + 18, 18)}><Sailor /></g>
      <g transform={`translate(${wx} ${y - 30})`} strokeLinejoin="round">
        <path d="M900 1300 V-330 Q480 -470 200 -400 Q-50 -330 -130 -130 Q-20 -250 100 -215 Q30 -110 70 60 Q100 160 20 300 L60 1300 Z" fill="#1D5A50" stroke={INK} strokeWidth={9} />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${20 + i * 90} ${-262 - i * 14} Q${190 + i * 80} ${-250 + i * 20} ${150 + i * 90} ${-60} T${190 + i * 100} 280`} fill="none" stroke={LEAF} strokeWidth={8} strokeLinecap="round" strokeDasharray="70 18" strokeDashoffset={-f * 4} opacity={0.75} />)}
      </g>
      <Cast x={270} y={y + 6} lean={-0.2} long={0.8}><Bosun x={0} y={0} scale={1.45} neck={useTremor(6, 2)} turnKey={f * 9} /></Cast>
      <Bosun x={270} y={y + 6} scale={1.45} neck={(talk ? -4 : 6) + useTremor(6, 2)} beak={talk ? 8 + 8 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
    </Canvas>
  );
};

const RopeUp = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const wy = 760, deep = 3000;
  const rise = p(cue("rope") - 8, 26);
  const pan = p(cue("Far") - 14, 44) * 1880;
  const pull = f / 7;
  const top = wy + 90 - rise * 330, rx = 690;
  const sway = Math.sin(f / 13) * 14;
  const h1 = -300 + 42 * Math.sin(pull), h2 = -300 - 42 * Math.sin(pull);
  return (
    <Canvas>
      <Sheet /><ShadeDefs />
      <g transform={`translate(0 ${-pan})`}>
        <Halves y={wy} x={rx} lit={1} />
        <defs><radialGradient id="floor" gradientUnits="userSpaceOnUse" cx={480} cy={deep - 330} r={800}><stop offset="0" stopColor="#C6EBC2" /><stop offset="0.5" stopColor="#3F8F79" /><stop offset="1" stopColor="#0B2A28" stopOpacity={0} /></radialGradient></defs>
        <rect x={-200} y={deep - 1130} width={1500} height={1900} fill="url(#floor)" />
        <NoMoon x={860} y={330} r={80} on={0.6} />
        {/* Things that sank, on the way down. */}
        {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={random(`b${i}`) * 1080} cy={wy + 60 + ((random(`c${i}`) * 2100 - f * (1 + (i % 3)) + 8400) % 2100)} r={6 + (i % 4) * 5} fill="none" stroke={LEAF} strokeWidth={4} opacity={0.7} />)}
        {[0, 1].map((i) => { const x = ((i ? 900 - f * 2.2 : 120 + f * 2.6) + 1200) % 1300 - 100; return <g key={i} transform={`translate(${x} ${wy + 480 + i * 330}) scale(${i ? -1.3 : 1.6} 1.5)`}><path d="M-60 0 Q-10 -44 50 0 Q-10 44 -60 0 Z M-50 0 L-92 -28 V28 Z" fill={INK} /><circle cx={26} cy={-6} r={6} fill={LEAF} /><path d="M-24 -16 V16 M-6 -20 V20" stroke={LEAF} strokeWidth={4} /></g>; })}
        <Rope d={`M${rx - 46} ${top + 20} q0 -66 46 -66 t46 66 t-46 66 t-46 -66 M${rx} ${top + 86} Q${rx + sway} ${(top + deep) / 2} ${rx} ${deep - 700} V${deep - 120} q8 60 60 90 q60 26 110 16`} slide={-f * 4} />
        <Surface y={wy} />
        {[0, 1, 2].map((i) => { const t = ((f + i * 14) % 42) / 42; return <ellipse key={i} cx={rx} cy={wy + 6} rx={30 + 230 * t} ry={5 + 16 * t} fill="none" stroke={PALE} strokeWidth={5} opacity={rise * (1 - t)} />; })}
        <Jetty from={-60} to={450} y={wy} />
        <circle cx={270 + lampAt(12).x * 0.9} cy={wy - 26 + lampAt(12).y * 0.9} r={190} fill="url(#lamp)" />
        <g transform={`rotate(${rise * 5} 270 ${wy})`}><Ila x={270} y={wy - 26} scale={0.9} arm={12 + useTremor(3, 1.6)} stride={5} /></g>
        <path d={`M-100 ${deep + 10} Q200 ${deep - 26} 540 ${deep - 6} T1200 ${deep - 10} V${deep + 900} H-100 Z`} fill={INK} />
        <path d={`M-60 ${deep + 40} Q240 ${deep + 8} 560 ${deep + 26} T1140 ${deep + 24}`} fill="none" stroke={LEAF} strokeWidth={5} strokeDasharray="60 16" strokeLinecap="round" />
        <g transform={`translate(330 ${deep}) scale(1.35)`}><Standing /></g>
        <g transform={`translate(${rx - 135} ${deep - 6}) scale(1.4 ${1.4 + 0.02 * Math.sin(pull)})`}><Woman up={1} hands={[[97, h1 - 40], [97, h2 + 20]]} /></g>
      </g>
    </Canvas>
  );
};

const TieIt = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1190, s = 1.45, x = 390;
  const beg = p(cue("make") - 4, 14) - p(cue("looked") - 4, 14);
  const fade = p(cue("forget") - 4, 12) - p(cue("said") + 2, 16);
  const look = p(cue("looked") - 4, 14);
  const loops = [cue("One."), cue("Two."), cue("Three.")].map((c) => p(c - 3, 10));
  const tied = p(cue("tied") - 3, 8);
  const slack = 1 - tied;
  const arm = -8 + useTremor(3, 1.6), l = lampAt(arm);
  const wx = x, wyy = y - 178 * s;
  return (
    <Canvas>
      <Sheet /><ShadeDefs />
      <Halves y={930} x={540} lit={0.6} />
      <Surface y={930} />
      <NoMoon x={820} y={330} r={92} on={0.6} />
      <Jetty from={-60} to={1140} y={y + 30} />
      <circle cx={x + l.x * s} cy={y + l.y * s} r={330 + 10 * Math.sin(f / 2.4) + 90 * tied * (1 - p(cue("tied") + 6, 20))} fill="url(#lamp)" />
      <g transform={`translate(815 ${y + 4}) rotate(${-beg * 4}) scale(1.4)`}><Maren raise={lerp(-14, 24, beg) + useTremor(1, 3)} /></g>
      <g transform={`translate(${x} ${y + 4}) rotate(${look * 4 + tied * 2 * Math.sin(f / 2) * (1 - p(cue("tied"), 16))})`}>
        <g opacity={1 - 0.82 * fade}><Ila x={0} y={0} scale={s} arm={arm} stride={6} /></g>
        <g transform={`scale(${s})`}><Empty on={fade} /></g>
      </g>
      {/* The rope: from over the edge, up to her waist, then a turn for each count. */}
      <Rope d={`M-30 ${lerp(1010, 960, tied)} Q${lerp(140, 130, tied)} ${wyy + 60 + slack * 190 + useTremor(4, 10)} ${wx - 78} ${wyy + 20}`} width={19} slide={-f * (tied ? 0 : 1.5)} />
      {loops.map((t, i) => t > 0 && (
        <g key={i} transform={`translate(${wx} ${wyy - 22 + i * 26}) scale(${lerp(1.5, 1, t)} 1)`} opacity={t}><Rope d={`M${-82 - i * 4} 0 Q0 ${34} ${82 + i * 4} 0`} width={17} /></g>
      ))}
      {tied > 0 && <g transform={`translate(${wx + 8} ${wyy + 24}) scale(${lerp(1.7, 1, tied)})`}><Rope d="M0 0 q-54 -54 -62 -6 q4 34 62 6 q58 -58 66 -6 q-6 34 -66 6 M0 4 L-26 76 M4 4 L34 70" width={15} /></g>}
    </Canvas>
  );
};

const Forgotten = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const wy = 900;
  const fall = Math.min(1, f / 22), sink = p(12, 60);
  const iy = lerp(560, wy + 300, fall * fall) + sink * 60;
  const low = p(cue("lowered") - 4, 18);
  const wave = (1 - low) * 14 * Math.sin(f / 3.4);
  const ask = p(cue("Who") - 4, 12);
  const gone = p(cue("Nobody") - 4, 40);
  const talk = f > cue("Nobody") - 3 && f < cue("Bosun.") - 8;
  const splash = p(17, 26);
  return (
    <Canvas>
      <Sheet /><ShadeDefs />
      <Halves y={wy} x={700} lit={1 - low} />
      <NoMoon x={250} y={340} r={88} on={0.6} />
      <circle cx={870} cy={iy - 220} r={260 * (1 - 0.6 * low)} fill="url(#lamp)" opacity={1 - low} />
      <g opacity={1 - low}>
        <Ila x={860} y={iy} scale={0.72} arm={-20 + useTremor(3, 4)} stride={16} />
        <Rope d={`M808 ${iy - 128} Q860 ${iy - 106} 910 ${iy - 128}`} width={11} />
        <Rope d={`M808 ${iy - 126} Q${740 + Math.sin(f / 5) * 12} ${iy + 120} 790 1960`} width={11} slide={-f * 6} />
      </g>
      <Surface y={wy} rough={0.6 * (1 - low)} />
      {f > 16 && <g stroke={PALE} strokeWidth={9} strokeLinecap="round" fill="none" opacity={1 - splash}>
        {[-3, -2, -1, 1, 2, 3].map((k) => <path key={k} d={`M${860 + k * (24 + 40 * splash)} ${wy - 200 * splash * (1.2 - Math.abs(k) * 0.25)} l${k * 6} -34`} />)}
      </g>}
      {[0, 1].map((i) => <ellipse key={i} cx={860} cy={wy + 8} rx={(60 + i * 60) + 260 * splash} ry={8 + 18 * splash} fill="none" stroke={PALE} strokeWidth={5} opacity={f > 16 ? 1 - p(20 + i * 8, 50) : 0} />)}
      <Jetty from={-60} to={770} y={wy} />
      <g transform={`translate(690 ${wy - 26})`}><Empty on={(0.35 + 0.65 * ask) * low * (1 - gone)} color={PALE} /></g>
      <g transform={`translate(455 ${wy - 26}) rotate(${low * 2 + ask * -3}) scale(-1.02 1.02)`}><Maren raise={lerp(60, -26, low) + wave} /></g>
      <Bosun x={128} y={wy - 26} scale={0.95} neck={lerp(-2, -10, ask) + useTremor(6, 2)} beak={talk ? 8 + 8 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
    </Canvas>
  );
};

const ROOFS = [[-30, 130, 150], [115, 100, 230], [230, 140, 170], [385, 96, 270], [495, 130, 190], [640, 104, 250], [760, 150, 170], [925, 110, 235], [1040, 120, 160]];

const WhichIla = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1170;
  const land = p(0, 34);
  const town = p(cue("sleeping") - 6, 18), her = p(cue("woman.") - 8, 16);
  const out = p(cue("shadow.") - 6, 18), grow = p(cue("grown") - 4, 24);
  const q = p(cue("which") - 4, 14);
  const sub = [..."Subscribe"].map((_, i) => p(cue("Subscribe,") - 4 + i * 2, 10));
  const breathe = Math.sin(f / 14) * 0.8;
  return (
    <Canvas>
      <Sheet /><ShadeDefs />
      <defs>
        <radialGradient id="under" gradientUnits="userSpaceOnUse" cx={540} cy={900} r={1050}><stop offset="0" stopColor="#D4F0C6" /><stop offset="0.42" stopColor="#5AA88C" /><stop offset="1" stopColor="#0B2A28" /></radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#under)" />
      {[{ x: 480, r: 104, c: "Below" }, { x: 850, r: 78, c: "two" }].map((m, i) => <g key={i} transform={`translate(${m.x} ${340 + useTremor(i, 5)}) scale(${0.6 + 0.4 * p(cue(m.c) - 6, 16)})`}><FullMoon r={m.r} /></g>)}
      <g transform={`translate(0 ${(1 - town) * 60})`} opacity={0.25 + 0.75 * town}>
        {ROOFS.map(([x, w, h], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d={`M0 0 V${-h} H${-w * 0.1} L${w / 2} ${-h - w * 0.55} L${w * 1.1} ${-h} H${w} V0 Z`} fill="#2C7564" />
            {[0.2, 0.58].map((k) => <path key={k} d={`M${w * k} ${-h * 0.72} q${w * 0.11} 12 ${w * 0.22} 0`} fill="none" stroke={LEAF} strokeWidth={5} strokeLinecap="round" />)}
          </g>
        ))}
      </g>
      <rect y={y} width={1080} height={800} fill={INK} />
      <path d={`M20 ${y + 26} H1060`} stroke={LEAF} strokeWidth={5} strokeDasharray="60 16" strokeLinecap="round" />
      {/* It was behind her all along. */}
      <g opacity={out} filter="url(#deep)">
        <Ila x={lerp(690, 905, out)} y={y} scale={lerp(0.8, 1.12, grow)} flip arm={-6 + useTremor(8, 2)} stride={5 + breathe} glow={0} />
      </g>
      <circle cx={lerp(690, 905, out) - 18 * lerp(0.8, 1.12, grow)} cy={y - 372 * lerp(0.8, 1.12, grow)} r={7} fill={PALE} opacity={out} />
      <g transform={`translate(${lerp(640, 600, her)} ${y}) scale(-0.98 0.98)`} opacity={0.35 + 0.65 * her}>
        <Woman up={0.35} hands={[[lerp(60, 104, her), lerp(-200, -262, her) + useTremor(2, 6)], [-lerp(50, 104, out), lerp(-190, -210, out)]]} />
      </g>
      <Ila x={215} y={lerp(700, y, land)} scale={0.8} arm={4 + useTremor(3, 1.8)} stride={6 + 10 * (1 - land)} />
      {/* The rope lets her down, then goes back up. */}
      <g transform={`translate(0 ${-1300 * p(38, 30)})`}><Rope d={`M130 -200 Q${120 + Math.sin(f / 12) * 14} 400 163 ${lerp(700, y, land) - 142}`} width={12} /></g>
      <Rope d={`M157 ${lerp(700, y, land) - 142} Q215 ${lerp(700, y, land) - 118} 272 ${lerp(700, y, land) - 142}`} width={12} />
      {/* Which of them? */}
      {q > 0 && [{ x: 215, s: 0.8 }, { x: 905, s: 1.12 }].map((o, i) => (
        <g key={i} transform={`translate(${o.x} ${y}) scale(${i ? -o.s : o.s} ${o.s})`}><Empty on={q * (0.5 + 0.5 * Math.sin(f / 5 + i * Math.PI))} /></g>
      ))}
      <text x={540} y={592} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={180} letterSpacing="-0.02em" fill={palette.accent} stroke={INK} strokeWidth={16} paintOrder="stroke">
        {[..."Subscribe"].map((c, i) => <tspan key={i} opacity={sub[i]}>{c}</tspan>)}
      </text>
    </Canvas>
  );
};

export const scenes = [EveryoneElse, StayBehind, RopeUp, TieIt, Forgotten, WhichIla];
