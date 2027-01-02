import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";
import { Bosun, Sheet } from "../../cast";

const INK = "#160D0A";
const GLOW = "#FFC766";
const PALE = "#FFF0C8";
const LEAF = "#A9DDB4";
const TEAL = "#0E4A45";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const useTremor = (seed: number, size = 4) => {
  const f = useCurrentFrame();
  return size * (Math.sin(f / 11 + seed) * 0.6 + Math.sin(f / 6.3 + seed * 2.7) * 0.4);
};

const Defs = () => (
  <defs>
    <pattern id="weave" width={9} height={9} patternUnits="userSpaceOnUse">
      <path d="M0 0H9M0 0V9" stroke={INK} strokeWidth={1.4} opacity={0.15} />
    </pattern>
  </defs>
);
/** Ila without her coat. Same head, plait and boots as in the cast, in any colour. 414 tall. */
const Girl = ({ color = INK, hands, eye, stride = 5, sway = 0 }: { color?: string; hands: [number, number][]; eye?: string; stride?: number; sway?: number }) => (
  <g fill={color} stroke={color} strokeLinecap="round" strokeLinejoin="round">
    {[stride, -stride].map((a, i) => (
      <g key={i} transform={`translate(${i ? 14 : -14} -110) rotate(${a})`}><path d="M-12 -20 H12 L10 95 H34 Q38 110 26 110 H-12 Z" stroke="none" /></g>
    ))}
    <path d="M-28 -302 Q0 -316 28 -302 L24 -220 L52 -104 Q0 -88 -52 -104 L-24 -220 Z" stroke="none" />
    <path d="M0 -300 V-330" strokeWidth={24} />
    <circle cx={2} cy={-364} r={50} stroke="none" />
    <path d="M44 -376 l20 16 l-18 8 Z" stroke="none" />
    <g transform={`rotate(${sway} -40 -385)`}><path d="M-40 -385 Q-78 -368 -84 -318" fill="none" strokeWidth={20} /><path d="M-94 -314 l20 2 l-12 28 Z" stroke="none" /></g>
    {hands.map(([hx, hy], i) => {
      const sx = i ? -20 : 20;
      return <g key={i}><path d={`M${sx} -288 Q${(sx + hx) / 2} ${Math.max(-288, hy) + 26} ${hx} ${hy}`} fill="none" strokeWidth={19} /><circle cx={hx} cy={hy} r={13} stroke="none" /></g>;
    })}
    {eye && <circle cx={22} cy={-372} r={6} fill={eye} stroke="none" />}
  </g>
);

/** The woman under the sea, 440 tall, facing right. */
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
/** Ila in her coat with both hands free: the cast's figure, without the lamp. 414 tall. */
const Coated = ({ hands, stride = 5, sway = 0 }: { hands: [number, number][]; stride?: number; sway?: number }) => (
  <g fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    {[stride, -stride].map((a, i) => (
      <g key={i} transform={`translate(${i ? 16 : -16} -95) rotate(${a})`}><path d="M-12 0 H12 L10 80 H34 Q38 95 26 95 H-12 Z" stroke="none" /></g>
    ))}
    <path d="M-34 -292 Q0 -314 34 -292 L84 -78 Q0 -56 -84 -78 Z M-46 -302 L0 -270 L46 -302 L30 -322 H-30 Z" stroke="none" />
    <circle cx={2} cy={-364} r={50} stroke="none" />
    <path d="M44 -376 l20 16 l-18 8 Z" stroke="none" />
    <g transform={`rotate(${sway} -40 -385)`}><path d="M-40 -385 Q-78 -368 -84 -318" fill="none" strokeWidth={20} /><path d="M-94 -314 l20 2 l-12 28 Z" stroke="none" /></g>
    {hands.map(([hx, hy], i) => <path key={i} d={`M${i ? -18 : 18} -268 L${hx} ${hy}`} fill="none" strokeWidth={32} />)}
    <path d="M-68 -98 Q0 -78 68 -98" stroke={GLOW} strokeWidth={5} fill="none" strokeDasharray="15 9" />
    {[-240, -195, -150].map((y) => <circle key={y} cx={10} cy={y} r={5} fill={GLOW} stroke="none" />)}
  </g>
);

/** Things worth remembering, cut out of a pale disc about 110 across. */
const PICTURES = [
  <path d="M-30 30 V-4 L0 -34 L30 -4 V30 H10 V8 H-10 V30 Z" />,
  <path d="M-14 24 a13 10 0 1 1 -1 -6 V-34 L26 -42 V12 a13 10 0 1 1 -8 -6 V-24 L-6 -18 V24 Z" />,
  <path d="M-36 12 H36 L22 32 H-22 Z M-3 6 V-38 L-30 4 Z M5 6 V-32 L28 4 Z" />,
  <path d="M10 -34 A34 34 0 1 0 34 14 A28 28 0 0 1 10 -34 Z" />,
  <path d="M0 -38 Q24 -34 24 -4 Q24 14 34 22 H-34 Q-24 14 -24 -4 Q-24 -34 0 -38 Z M-9 27 a9 9 0 0 0 18 0 Z" />,
  <path d="M-10 36 V4 H10 V36 Z M0 -40 L32 8 H-32 Z" />,
];
const Picture = ({ k, x, y, scale = 1, turn = 0, opacity = 1 }: { k: number; x: number; y: number; scale?: number; turn?: number; opacity?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`} opacity={opacity}>
    <circle r={56} fill={PALE} stroke={INK} strokeWidth={6} /><g fill={INK}>{PICTURES[k % PICTURES.length]}</g>
  </g>
);

const wave = (x: number, y: number, h: number) => `M${x} ${y} ${Array.from({ length: 8 }, () => `q75 ${-h} 150 0 t150 0`).join(" ")} V1920 H${x} Z`;
const drift = (f: number, speed: number) => -400 + ((((f * speed) % 300) + 300) % 300);

const Moon = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 100})`}>
    <circle r={100} fill={PALE} stroke={INK} strokeWidth={2} />
    <path d="M-58 -34 q18 -26 44 -10 q-8 28 -44 10 Z M12 -62 q30 -14 48 14 q-26 20 -48 -14 Z M-40 30 q24 -18 40 8 q-20 22 -40 -8 Z M30 16 q26 -14 38 10 q-20 18 -38 -10 Z" fill="#EFC98C" />
  </g>
);

/** A lit sky that is dark until something lights it. */
const Night = ({ dark }: { dark: number }) => <rect width={1080} height={1920} fill="#0A1B26" opacity={dark} />;

/** The part of Ila that remembers: her own outline, made of light. `left` is how much of her there is, from the head down. */
const Memory = ({ id, left = 1, hands, stride = 5, sway = 0 }: { id: string; left?: number; hands: [number, number][]; stride?: number; sway?: number }) => (
  <g>
    <defs>
      <filter id={`edge${id}`} x="-40%" y="-20%" width="180%" height="140%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius={5} result="fat" /><feFlood floodColor={INK} /><feComposite in2="fat" operator="in" result="rim" />
        <feMerge><feMergeNode in="rim" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <linearGradient id={`left${id}`} gradientUnits="userSpaceOnUse" x1={0} y1={-430} x2={0} y2={10}>
        <stop offset={Math.max(0, left - 0.08)} stopColor="#fff" /><stop offset={Math.min(1, left + 0.02)} stopColor="#fff" stopOpacity={left >= 1 ? 1 : 0.13} />
      </linearGradient>
      <mask id={`m${id}`} maskUnits="userSpaceOnUse" x={-300} y={-600} width={600} height={700}><rect x={-300} y={-600} width={600} height={700} fill={`url(#left${id})`} /></mask>
    </defs>
    <g mask={`url(#m${id})`}><g filter={`url(#edge${id})`}><Girl color="#FFF0C8" eye={INK} hands={hands} stride={stride} sway={sway} /></g></g>
  </g>
);

/** A thin line of light round ink figures, so that two of them can touch and still be told apart. */
const Rim = ({ id, color = GLOW, size = 4, children }: { id: string; color?: string; size?: number; children: ReactNode }) => (
  <>
    <defs>
      <filter id={`rim${id}`} x="-30%" y="-20%" width="160%" height="140%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius={size} result="fat" /><feFlood floodColor={color} /><feComposite in2="fat" operator="in" result="rim" />
        <feMerge><feMergeNode in="rim" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
    <g filter={`url(#rim${id})`}>{children}</g>
  </>
);
const Stars = ({ n = 24, opacity = 1 }: { n?: number; opacity?: number }) => {
  const f = useCurrentFrame();
  return <>{Array.from({ length: n }, (_, i) => <circle key={i} cx={random(`sx${i}`) * 1080} cy={205 + random(`sy${i}`) * 520} r={3 + (i % 3) * 1.6} fill={PALE} opacity={opacity * (0.5 + 0.4 * Math.sin(f / 7 + i))} />)}</>;
};
const Jetty = ({ y }: { y: number }) => (
  <>
    <rect y={y} width={1080} height={1920 - y} fill={INK} /><path d={`M16 ${y + 18} H1070`} stroke={GLOW} strokeWidth={5} strokeDasharray="58 16" strokeLinecap="round" />
  </>
);

/** The sea as a hand: shut round the moon like a thief, then open, like somebody keeping a promise. */
const Hand = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const open = p(cue("did") - 3, 26), ask = p(cue("child") - 6, 16), sea = 1060;
  const mx = 640, my = 600 + 8 * Math.sin(f / 12), t = useTremor(1, 7);
  const fingers: [number, number, number, number, number][] = [[-120, -300, -62, -390, -330], [-62, -150, -30, -190, -165], [0, 20, 8, 20, 12], [62, 180, 44, 220, 190], [120, 320, 76, 400, 345]];
  const water = "#1D5A50";
  const hand = (stroke: string, grow: number) => (
    <g stroke={stroke} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${mx + 40} 1300 Q${mx + 60 + t} 1080 ${mx} 890`} strokeWidth={210 + grow} />
      <path d={`M${mx - 90} 870 Q${mx} 920 ${mx + 90} 870`} strokeWidth={120 + grow} />
      {fingers.map(([b, c, tip, c2, tip2], i) => (
        <path key={i} d={`M${mx + b} 865 Q${mx + lerp(c, c2, open)} ${lerp(690, 800, open)} ${mx + lerp(tip, tip2, open) + t * 0.6} ${lerp(530 + Math.abs(i - 2) * 22, i === 2 ? 800 : 610 + (2 - Math.abs(i - 2)) * 60, open)}`} strokeWidth={66 + grow} />
      ))}
    </g>
  );
  return (
    <Canvas>
      <Sheet x={mx} y={my} /><Defs />
      <Night dark={lerp(0.5, 0.28, open)} />
      <circle cx={mx} cy={my} r={lerp(300, 520, open) + 8 * Math.sin(f / 9)} fill="url(#lamp)" opacity={0.8} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      <path d={wave(drift(f, -1.3), sea - 30, 24)} fill="#2C7564" />
      <Moon x={mx} y={my} r={178} />
      {hand(INK, 14)}{hand(water, 0)}
      {/* ripples inside the hand, and foam at its fingertips */}
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${mx - 70 + i * 8} ${930 + ((f * -2 + i * 46) % 184 + 184) % 184} q40 -24 75 0 t75 0`} stroke={LEAF} strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.8} />)}
      {fingers.map(([, , tip, , tip2], i) => <circle key={i} cx={mx + lerp(tip, tip2, open) + t * 0.6} cy={lerp(530 + Math.abs(i - 2) * 22, i === 2 ? 800 : 610 + (2 - Math.abs(i - 2)) * 60, open)} r={20} fill="none" stroke={LEAF} strokeWidth={6} strokeDasharray="88 40" />)}
      {/* the child who asked */}
      {[0, 1, 2].map((i) => { const k = ((f * 1.6 + i * 32) % 96) / 96; return <path key={i} d={`M${262 + k * 190} ${800 - 70 * (0.5 + k)} q${34 + 30 * k} ${70 * (0.5 + k)} 0 ${140 * (0.5 + k)}`} fill="none" stroke={PALE} strokeWidth={8} strokeLinecap="round" opacity={ask * (1 - k)} />; })}
      <path d="M-20 1300 L10 1100 Q60 1050 170 1060 Q290 1060 330 1130 L380 1300 Z" fill={INK} />
      <g transform="translate(165 1068) scale(0.82)"><Coated hands={[[lerp(70, 104, ask), lerp(-190, -330, ask) + t * 0.6], [-66, -190]]} sway={t} /></g>
      <path d={wave(drift(f, 2), sea + 70, 26)} fill="#14534C" /><path d={wave(drift(f, -2.2), sea + 150, 24)} fill={INK} />
    </Canvas>
  );
};

const Begged = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sea = 800, off = Math.min(1, f / (cue("waves.") + 8));
  const beg = p(cue("begged") - 8, 20), ask = p(cue("Make") - 4, 50), swell = p(cue("waves.") - 2, 24);
  const bx = lerp(690, 850, off), by = sea + lerp(-10, -14, off), bs = lerp(1.25, 0.72, off), t1 = useTremor(2, 4);
  const hx = 600, hy = 1120;
  return (
    <Canvas>
      <Sheet x={780} y={560} /><Defs />
      <Night dark={lerp(0.1, 0.5, swell)} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      {[[140, 330, 1], [620, 260, 0.8], [900, 400, 1.1]].map(([x, y, k], i) => <path key={i} transform={`translate(${x + f * 0.5 * k} ${y}) scale(${k})`} d="M-120 30 Q-110 -14 -60 -6 Q-30 -54 20 -28 Q70 -44 84 0 Q128 0 130 30 Z" fill={INK} opacity={0.75} />)}
      <path d={wave(drift(f, -1.2), sea - 20, 24)} fill="#5AA88C" />
      {/* her mother's boat, going away */}
      <g transform={`translate(${bx} ${by + 190 * swell}) rotate(${5 * Math.sin(f / 9)}) scale(${bs})`} fill={INK}>
        <g transform="translate(-10 20) scale(0.8)"><Woman up={0.6} hands={[[lerp(-96, -96, off), -400 + 26 * Math.sin(f / 4)], [50, -190]]} /></g>
        <path d="M-190 -50 Q0 -10 190 -60 L140 60 H-130 Z" /><path d="M-160 -26 Q0 10 160 -34" stroke={GLOW} strokeWidth={6} fill="none" />
      </g>
      <path d={`M1300 1920 H300 Q560 ${sea + 50} ${700 + 20 * Math.sin(f / 20)} ${sea + lerp(90, -60, swell)} Q${840} ${sea + lerp(60, -240, swell)} 960 ${sea + lerp(70, -130, swell)} Q880 ${sea - 60 * swell + 60} 1300 ${sea + 120} Z`} fill="#1D5A50" />
      <path d={`M${740} ${sea + lerp(100, -40, swell)} Q850 ${sea + lerp(90, -170, swell)} 930 ${sea + lerp(90, -100, swell)}`} stroke={LEAF} strokeWidth={9} fill="none" strokeLinecap="round" opacity={swell} />
      <path d={wave(drift(f, 1.8), sea + 110, 30)} fill="#14534C" />
      {/* what she asks goes out across the water */}
      {[0, 1, 2, 3].map((i) => { const k = Math.max(0, ask * 1.5 - i * 0.2); return <ellipse key={i} cx={hx + 20 + k * 90} cy={hy - k * 120} rx={60 + 420 * k} ry={14 + 84 * k} fill="none" stroke={PALE} strokeWidth={8} opacity={k > 0 ? Math.max(0, 1 - k * 0.75) : 0} />; })}
      <path d="M-20 1300 V1150 Q160 1110 380 1150 Q470 1170 540 1300 Z" fill={INK} />
      <path d={wave(drift(f, -2.2), 1235, 20)} fill={INK} />
      <g transform={`translate(${lerp(260, 290, beg)} ${1160 + 28 * beg}) rotate(${26 * beg}) scale(${1.45})`}><Coated hands={[[lerp(100, 128, beg), lerp(-300, -170, beg) + t1], [lerp(-66, 96, beg), lerp(-190, -150, beg)]]} sway={t1 * 2} /></g>
    </Canvas>
  );
};

const blot = (cx: number, cy: number, rx: number, ry: number, seed: string) =>
  `M${Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, k = 0.9 + 0.2 * random(seed + i); return `${cx + rx * k * Math.cos(a)} ${cy + ry * k * Math.sin(a)}`; }).join(" L")} Z`;
const NOTE = "M-14 24 a13 10 0 1 1 -1 -6 V-34 L26 -42 V12 a13 10 0 1 1 -8 -6 V-24 L-6 -18 V24 Z";

/** Meant for one thing, the hole in the picture keeps growing. */
const Spreading = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const t = useTremor(3, 6), sea = 1010;
  const g = [p(cue("forget") - 6, 26), p(cue("song.") - 8, 22), p(cue("island.") - 8, 22), p(cue("moon.") - 8, 22)];
  const notes: [number, number, number][] = [[300, 650, 1.9], [215, 470, 1.4], [760, 690, 1.6]];
  const holes = [
    g[0] > 0 && blot(520, 950, 200 * g[0], 350 * g[0], "m"),
    ...notes.map(([x, y, k], i) => g[1] > 0 && blot(x, y, 85 * k * g[1], 85 * k * g[1], `n${i}`)),
    g[2] > 0 && blot(870, 960, 290 * g[2], 250 * g[2], "i"),
    g[3] > 0 && blot(720, 360, 250 * g[3], 215 * g[3], "o"),
  ].filter(Boolean).join(" ");
  const isle = <path d={`M640 ${sea + 60} Q720 ${sea - 70} 800 ${sea - 90} L812 ${sea - 250} H868 L880 ${sea - 92} Q960 ${sea - 110} 1010 ${sea - 30} L1130 ${sea + 60} Z M800 ${sea - 262} H880 L840 ${sea - 310} Z`} />;
  const scene = (
    <>
      <Moon x={720} y={360} r={140} />
      {notes.map(([x, y, k], i) => <path key={i} transform={`translate(${x} ${y + 12 * Math.sin(f / 8 + i)}) scale(${k * 1.15})`} d={NOTE} fill={INK} stroke={INK} strokeWidth={3} />)}
      <g fill={INK}>{isle}</g><rect x={826} y={sea - 215} width={28} height={36} fill={GLOW} />
      <path d={wave(drift(f, 1.5), sea + 20, 24)} fill="#2C7564" />
      <path d={`M300 ${sea + 190} q220 -60 440 0 Z`} fill={INK} />
      <g transform={`translate(520 ${sea + 180}) scale(1.28)`}><Woman up={0.8} hands={[[86, -300 + t], [-84, -290 - t]]} /></g>
      <path d={wave(drift(f, -2), sea + 165, 20)} fill="#14534C" />
    </>
  );
  return (
    <Canvas>
      <Sheet x={640} y={620} /><Defs />
      <mask id="kept" maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}><rect width={1080} height={1920} fill="#fff" /><path d={holes || "M0 0"} fill="#000" /></mask>
      <clipPath id="lost"><path d={holes || "M0 0"} /></clipPath>
      <g mask="url(#kept)">{scene}</g>
      <path d={holes || "M0 0"} stroke="#7A3618" strokeWidth={10} /><path d={holes || "M0 0"} fill={PALE} />
      {/* only the outlines are left */}
      <g clipPath="url(#lost)" fill="none" stroke="#7A3618" strokeWidth={6} strokeDasharray="17 14" strokeLinecap="round" strokeDashoffset={f * 0.5}>
        <circle cx={720} cy={360} r={140} />{isle}
        {notes.map(([x, y, k], i) => <path key={i} transform={`translate(${x} ${y}) scale(${k * 1.15})`} d={NOTE} strokeWidth={4} strokeDasharray="9 7" />)}
        <g transform={`translate(520 ${sea + 180}) scale(1.28)`} strokeWidth={5}><path d="M-22 -214 L-54 -80 Q0 -62 58 -80 L24 -214 L28 -300 Q0 -314 -30 -300 Z M28 -288 L86 -300 M-30 -288 L-84 -290" /><ellipse cx={-6} cy={-392} rx={42} ry={48} /></g>
      </g>
      <rect width={1080} height={1920} fill="url(#weave)" />
      <rect y={1262} width={1080} height={660} fill={INK} /><path d="M16 1282 H1070" stroke={GLOW} strokeWidth={5} strokeDasharray="58 16" strokeLinecap="round" />
    </Canvas>
  );
};

const Offer = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1200, s = 1.6, hold = p(cue("held") - 10, 26), give = p(cue("Take") - 5, 18), hurt = p(cue("hurt.") - 6, 14), yes = p(cue("True,") - 5, 12);
  const t1 = useTremor(1, 4), t2 = useTremor(5, 4), talk = f > cue("True,") - 3;
  const cx = lerp(680, 535, give), cy = 480, spikes = (n: number, a: number, b: number) => `M${Array.from({ length: n * 2 }, (_, i) => { const q = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? a : b; return `${r * Math.cos(q)} ${r * Math.sin(q)}`; }).join(" L")} Z`;
  return (
    <Canvas>
      <Sheet x={720} y={720} /><Defs />
      <Night dark={lerp(0.5, 0.62, hurt)} /><Stars />
      <circle cx={850} cy={820} r={520 + 10 * Math.sin(f / 7)} fill="url(#lamp)" opacity={0.75} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      <path d={wave(drift(f, 1.2), 1080, 18)} fill="#1D5A50" />
      <Jetty y={y} />
      {/* every memory; they have thorns */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2 + f / 50, x = cx + 190 * Math.cos(a) * hold, yy = cy + 180 * Math.sin(a) * hold;
        return <g key={i} opacity={Math.min(1, hold * 2)}><path transform={`translate(${x} ${yy}) rotate(${f * 1.5})`} d={spikes(12, 54, lerp(50, 84 + 6 * Math.sin(f / 2 + i), hurt))} fill="#C93A1E" stroke={INK} strokeWidth={5} opacity={hurt > 0 ? 1 : 0} /><Picture k={i} x={x} y={yy} scale={0.95 * (0.3 + 0.7 * hold)} /></g>;
      })}
      <g transform={`translate(215 ${y}) scale(${s})`}><Coated hands={[[lerp(70, 92, give), lerp(-190, -236, give) + t1], [-66, -190]]} sway={t1 * 2 - 10 * hurt} /></g>
      <Bosun x={585} y={y} scale={1.1} flip neck={(talk ? -4 : 6) + t2 * 0.5 + 6 * yes} beak={talk && f < cue("clockwork") + 20 ? 9 + 8 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
      <g transform={`translate(885 ${y}) scale(${-s} ${s})`}><Memory id="o" hands={[[lerp(60, 92, give), lerp(-240, -300, hold) + t2], [lerp(50, 62, give), lerp(-200, -250, hold) + t2]]} sway={t2 * 2} /></g>
    </Canvas>
  );
};

/** Ila from the front. The coat opens, and there is somebody else's worth of space in it. */
const RoomForTwo = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const undone = [cue("One."), cue("Two."), cue("Three.")].map((c) => p(c - 2, 12));
  const swing = p(cue("opened") - 5, 22), come = p(cue("always") - 4, 42), wrap = p(cue("right") - 8, 24), two = p(cue("just") + 8, 16);
  const o = swing * lerp(1, 0.56, wrap), s = 2.3, x = 540, y = 1212, t = useTremor(2, 3);
  const panel = (d: 1 | -1) => {
    const front = d * lerp(2, 112, o), hem = d * lerp(86, 205, o), top = -lerp(78, 112, o);
    return (
      <g key={d}>
        <path d={`M${d * 36} -294 L0 -302 Q${d * lerp(1, 78, o)} -200 ${front} -64 L${hem} ${top} Q${d * lerp(56, 120, o)} -210 ${d * 36} -294 Z`} fill={INK} stroke="none" />
        <path d={`M${front + d * 8} -76 L${hem - d * 8} ${top - 8}`} stroke={GLOW} strokeWidth={4} strokeDasharray="12 8" fill="none" />
        <path d={`M${d * 30} -280 L${d * lerp(78, 142, o)} ${lerp(-215, -250, o) + t} L${d * lerp(30, 104, o)} ${-165 + t}`} stroke={GLOW} strokeWidth={33} fill="none" />
        <path d={`M${d * 30} -280 L${d * lerp(78, 142, o)} ${lerp(-215, -250, o) + t} L${d * lerp(30, 104, o)} ${-165 + t}`} stroke={INK} strokeWidth={28} fill="none" />
      </g>
    );
  };
  return (
    <Canvas>
      <Sheet x={540} y={760} /><Defs />
      <Night dark={lerp(0.34, 0.2, two)} /><Stars n={18} />
      {/* light, once there are two of them */}
      {Array.from({ length: 14 }, (_, i) => <path key={i} transform={`translate(540 800) rotate(${i * (360 / 14) + f * 0.5})`} d={`M-22 -240 L-70 -1100 H70 L22 -240 Z`} fill={PALE} opacity={0.3 * two} />)}
      <circle cx={lerp(880, 540, come)} cy={800} r={440 + 90 * two + 8 * Math.sin(f / 6)} fill="url(#lamp)" opacity={0.25 + 0.7 * come} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      <Jetty y={y} />
      <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round" strokeLinejoin="round">
        {/* lining */}
        <path d={`M-34 -292 Q0 -312 34 -292 L${lerp(80, 198, o)} -${lerp(80, 112, o)} Q0 -50 ${-lerp(80, 198, o)} -${lerp(80, 112, o)} Z`} fill="#A8481F" />
        {[-3, -2, -1, 0, 1, 2, 3].map((i) => <path key={i} d={`M${i * 8} -285 L${i * lerp(20, 50, o)} -84`} stroke={GLOW} strokeWidth={2.5} opacity={0.7 * swing} />)}
        <g fill={INK} stroke={INK}>
          <path d="M-24 0 V-120 M24 0 V-120" strokeWidth={22} /><path d="M-52 0 Q-52 -16 -24 -16 V0 Z M52 0 Q52 -16 24 -16 V0 Z" stroke="none" />
          <path d={`M-24 -298 H24 L${lerp(44, 34, o)} -100 H${-lerp(44, 34, o)} Z`} stroke="none" />
          <circle cy={-358} r={50} stroke="none" /><path d="M0 -300 V-325" strokeWidth={26} />
          <g transform={`rotate(${t * 2} -44 -376)`}><path d="M-38 -385 Q-76 -368 -82 -318" fill="none" strokeWidth={20} /><path d="M-92 -314 l20 2 l-12 28 Z" stroke="none" /></g>
        </g>
        {/* her face: eyes down to the girl, then shut */}
        <g stroke={GLOW} strokeWidth={4.5} fill="none"><path d={`M-26 ${-360} q9 ${lerp(-9, 9, wrap)} 18 0 M10 -360 q9 ${lerp(-9, 9, wrap)} 18 0`} /><path d={`M-10 -334 q11 ${lerp(0, 11, wrap)} 22 0`} /></g>
        {/* the girl made of light */}
        <g transform={`translate(${lerp(290, 8, come)} ${-5 * Math.abs(Math.sin(f / 4)) * (come > 0.02 && come < 0.98 ? 1 : 0)}) scale(-0.56 0.56)`} opacity={Math.min(1, p(cue("opened"), 12))}>
          <Memory id="r" hands={[[lerp(66, 40, wrap), -210 + t], [-44, -190]]} stride={come > 0.02 && come < 0.98 ? 18 * Math.sin(f / 4) : 4} sway={t * 2} />
        </g>
        {panel(-1)}{panel(1)}
        <path d="M-46 -302 L0 -272 L46 -302 L30 -320 H-30 Z" fill={INK} stroke={GLOW} strokeWidth={3} />
        {/* three buttons, one for each count */}
        {undone.map((u, i) => { const d = Math.max(0, u), by = -244 + i * 50; return <circle key={i} cx={d * (i % 2 ? -120 : 120)} cy={by - 90 * Math.sin(Math.PI * d) + 60 * d * d} r={10} fill={palette.accent} stroke={INK} strokeWidth={3} opacity={1 - d * d} />; })}
      </g>
    </Canvas>
  );
};

const TwoMoons = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1195, sea = 960, hug = p(cue("mother") - 14, 24), a = p(cue("Up") - 4, 40), b = p(cue("Then") - 2, 36), calm = p(cue("hold") - 6, 24);
  const shake = (1 - calm) * 7 * Math.sin(f * 1.9), t = useTremor(4, 4), cx = 440, cy = 860;
  return (
    <Canvas>
      <Sheet x={540} y={700} /><Defs />
      <Night dark={0.72 - 0.2 * a - 0.2 * b} /><Stars />
      <circle cx={250} cy={lerp(1250, 440, a)} r={400} fill="url(#lamp)" opacity={0.7 * a} /><circle cx={840} cy={lerp(1250, 400, b)} r={380} fill="url(#lamp)" opacity={0.7 * b} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      <Moon x={250} y={lerp(1250, 440, a)} r={185} /><Moon x={840} y={lerp(1250, 400, b)} r={150} />
      <path d={wave(drift(f, 1.6), sea, 24)} fill="#2C7564" />
      {[[250, a, 150], [840, b, 120]].map(([x, k, w], j) => [0, 1, 2, 3].map((i) => <path key={`${j}${i}`} d={`M${x - w * (1 - i * 0.16) + 10 * Math.sin(f / 6 + i)} ${sea + 46 + i * 38} h${2 * w * (1 - i * 0.16)}`} stroke={PALE} strokeWidth={11} strokeLinecap="round" opacity={0.8 * k} />))}
      <path d={wave(drift(f, -2), sea + 175, 18)} fill="#14534C" />
      <Jetty y={y} />
      <circle cx={cx} cy={cy} r={330 + 10 * Math.sin(f / 5)} fill="url(#lamp)" opacity={0.85 * (1 - 0.5 * b)} />
      {/* it all comes back at once */}
      <clipPath id="air"><rect width={1080} height={y} /></clipPath><g clipPath="url(#air)">
      {Array.from({ length: 18 }, (_, i) => {
        const k = Math.min(1, Math.max(0, (f + 14 - i * 2.6) / 22)), q = i * 2.4, r = 760 * (1 - k * k);
        return k > 0 && k < 1 && <g key={i}><path d={`M${cx + r * Math.cos(q)} ${cy + r * Math.sin(q)} L${cx + (r + 150) * Math.cos(q)} ${cy + (r + 150) * Math.sin(q)}`} stroke="#FF7A4A" strokeWidth={14} strokeLinecap="round" opacity={0.85} /><Picture k={i} x={cx + r * Math.cos(q)} y={cy + r * Math.sin(q)} scale={1.1 - 0.6 * k} /></g>;
      })}</g>
      <Rim id="i"><g transform={`translate(${cx + shake} ${y}) rotate(${lerp(-5, 7, hug)}) scale(1.5)`}><Coated hands={[[lerp(34, 92, hug), lerp(-240, -236, hug)], [lerp(-20, 70, hug), lerp(-236, -200, hug)]]} sway={t * 2 + shake} /></g></Rim>
      <Rim id="w"><g transform={`translate(${lerp(1350, 640, hug)} ${y}) rotate(${-4 * hug}) scale(-1.72 1.72)`}><Woman up={0} hands={[[lerp(60, 152, hug), lerp(-190, -222, hug) + t * 0.5], [lerp(50, 140, hug), lerp(-190, -168, hug) + t * 0.5]]} /></g></Rim>
      {/* the light that is part of her now */}
      <path transform={`translate(${cx + 6 + shake} ${900}) scale(${1.1 + 0.12 * Math.sin(f / 5)})`} d="M0 26 C-46 -6 -28 -40 0 -18 C28 -40 46 -6 0 26 Z" fill={palette.accent} opacity={1 - hug} />
    </Canvas>
  );
};

/** Somebody the sea still has: a person-shaped gap, 360 tall at scale 1, one hand out to the right. */
const MISSING = "M-58 0 L-66 -210 Q-66 -262 -24 -268 V-280 A42 42 0 0 1 -44 -326 L-60 -330 Q-50 -372 0 -374 Q46 -372 50 -336 L72 -326 L44 -324 A42 42 0 0 1 20 -280 V-268 Q56 -262 62 -236 L128 -282 L138 -256 L56 -190 L54 0 H10 L4 -110 L-10 0 Z";

const WhoWound = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const cut = cue("No,") - 4, t1 = useTremor(1, 4), t2 = useTremor(5, 4);
  if (f < cut) {
    const y = 1190, push = 1 + 0.05 * p(0, 50);
    return (
      <Canvas>
        <Sheet x={540} y={560} /><Defs />
        <Night dark={0.25} /><Stars />
        <circle cx={300} cy={440} r={380} fill="url(#lamp)" opacity={0.7} /><circle cx={790} cy={400} r={340} fill="url(#lamp)" opacity={0.7} />
        <rect width={1080} height={1920} fill="url(#weave)" />
        <Moon x={300} y={440} r={185} /><Moon x={790} y={400} r={150} />
        {/* the town, lit again */}
        <g fill={INK}>{[40, 190, 330, 470, 620, 760, 900, 1040].map((x, i) => { const h = 90 + 60 * random(`h${i}`); return <g key={x}><path d={`M${x - 66} 960 V${940 - h} L${x} ${880 - h} L${x + 66} ${940 - h} V960 Z`} /><rect x={x - 16} y={955 - h} width={32} height={38} fill={palette.accent} opacity={0.8 + 0.2 * Math.sin(f / 5 + i * 2)} /></g>; })}</g>
        <path d={wave(drift(f, 1.4), 950, 20)} fill="#2C7564" /><path d={wave(drift(f, -1.8), 1060, 20)} fill="#14534C" />
        <Jetty y={y} />
        <g transform={`translate(540 ${y}) scale(${push})`}><Rim id="h" size={3}>
          <g transform="translate(-385 0) scale(-0.95 0.95)"><Maren raise={t1} /></g>
          <g transform="translate(-175 0) scale(1.05)"><Woman up={0.4} hands={[[82, -240 + t1], [-50, -190]]} /></g>
          <g transform="translate(5 0) scale(1)"><Coated hands={[[104, -330 + t2 * 2], [-70, -200]]} sway={t2 * 3} /></g>
          <g transform="translate(210 0) scale(-1.05 1.05)"><Girl color={TEAL} eye={PALE} hands={[[70, -230 + t1], [-50, -186]]} sway={t1 * 2} /></g>
        </Rim></g>
        <circle cx={545} cy={y - 215} r={90} fill="url(#lamp)" opacity={0.9} />
        <Bosun x={960} y={y} scale={0.85} flip neck={t2} turnKey={f * 9} />
      </Canvas>
    );
  }
  const y = 1212, s = 2.15, bx = 545, who = p(cue("Somebody") - 5, 22), stop = cue("key."), sub = cue("Subscribe,");
  const talk = f < cue("key.") + 8;
  // the key runs down, and comes to rest facing us
  const turned = stop * 9, rest = Math.ceil((turned + 200) / 180) * 180, k = Math.min(1, Math.max(0, (f - stop) / 60));
  const turn = f < stop ? f * 9 : lerp(turned, rest, 1 - (1 - k) ** 2);
  const keyX = bx - 34 * s, keyY = y - 224 * s, gs = 1.84, gone = who * (0.88 + 0.12 * Math.sin(f / 8));
  const string = (x: number) => 212 + 46 * (1 - ((x - 540) / 470) ** 2);
  return (
    <Canvas>
      <Sheet x={480} y={760} /><Defs />
      <Night dark={0.42} /><Stars n={14} />
      <circle cx={keyX} cy={keyY} r={430 + 8 * Math.sin(f / 9)} fill="url(#lamp)" opacity={0.75} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      <path d={wave(drift(f, 1.3), 1040, 20)} fill="#1D5A50" />
      <Jetty y={y} />
      <g transform={`translate(${keyX - 40 - 134 * gs} ${y}) scale(${gs})`} opacity={gone}>
        <path d={MISSING} fill={PALE} fillOpacity={0.85} stroke="#7A3618" strokeWidth={4} strokeDasharray="13 9" strokeLinecap="round" strokeDashoffset={f * 0.5} />
      </g>
      <Bosun x={bx} y={y} scale={s} neck={(talk ? -5 : 3) + 0.4 * t2 + 9 * p(sub, 30)} beak={talk ? 9 + 8 * Math.sin(f / 1.9) : 0} turnKey={turn} />
      {/* nine lanterns, lit one at a time */}
      <path d={`M-10 ${string(-10)} ${Array.from({ length: 23 }, (_, i) => `L${i * 50 - 10} ${string(i * 50 - 10)}`).join(" ")}`} stroke={INK} strokeWidth={7} fill="none" opacity={p(sub - 16, 12)} />
      {[..."Subscribe"].map((c, i) => {
        const x = 92 + i * 112, down = p(sub - 16 + i, 14), on = p(sub - 3 + i * 3, 8);
        return (
          <g key={i} transform={`translate(${x} ${string(x) - 520 * (1 - down)}) rotate(${3 * Math.sin(f / 11 + i * 0.8)})`}>
            <circle cy={86} r={125} fill="url(#lamp)" opacity={0.6 * on} />
            <path d="M0 0 V22 M-22 22 H22" stroke={INK} strokeWidth={8} strokeLinecap="round" />
            <path d="M-34 24 H34 L52 46 V140 L34 162 H-34 L-52 140 V46 Z" fill={on > 0.5 ? palette.accent : "#7A3618"} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
            <text y={126} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={112} fill={INK}>{c}</text>
          </g>
        );
      })}
    </Canvas>
  );
};

export const scenes = [Hand, Begged, Spreading, Offer, RoomForTwo, TwoMoons, WhoWound];
