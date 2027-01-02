import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";
import { Bosun, Ila, Sheet } from "../../cast";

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
/** The sheet when it is lit from under the sea. */
const Under = ({ x = 540, y = 800, r = 1050, children }: { x?: number; y?: number; r?: number; children?: ReactNode }) => (
  <>
    <Sheet /><Defs />
    <defs>
      <radialGradient id="under" gradientUnits="userSpaceOnUse" cx={x} cy={y} r={r}>
        <stop offset="0" stopColor="#D4F0C6" /><stop offset="0.45" stopColor="#5AA88C" /><stop offset="1" stopColor="#0B2A28" />
      </radialGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#under)" />
    {children}
    <rect width={1080} height={1920} fill="url(#weave)" />
  </>
);
const Bubbles = ({ n = 16, color = LEAF, speed = 2 }: { n?: number; color?: string; speed?: number }) => {
  const f = useCurrentFrame();
  return <>{Array.from({ length: n }, (_, i) => (
    <circle key={i} cx={random(`x${i}`) * 1080 + 10 * Math.sin(f / 15 + i)} cy={1200 - ((random(`y${i}`) * 1100 + f * speed * (0.6 + (i % 3) * 0.4)) % 1100)} r={6 + (i % 4) * 5} fill="none" stroke={color} strokeWidth={4} opacity={0.7} />
  ))}</>;
};
const Ground = ({ y, line = LEAF }: { y: number; line?: string }) => (
  <>
    <rect y={y} width={1080} height={1920 - y} fill={INK} />
    <path d={`M20 ${y + 26} H1060`} stroke={line} strokeWidth={5} strokeDasharray="60 16" strokeLinecap="round" />
  </>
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

/** The lamp on its pole, from the hand that holds it. Its flame is at 72, -166. `lit` is 0 to 1. */
const Lamp = ({ lit = 0 }: { lit?: number }) => (
  <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-14 116 L30 -230 h42 v20" strokeWidth={9} />
    <path d="M52 -210 h40 l8 14 v56 l-8 12 h-40 l-8 -12 v-56 Z" fill={lit > 0 ? "#FFF3C4" : "#2C7564"} strokeWidth={8} />
    {lit > 0 && <ellipse cx={72} cy={-166} rx={11} ry={20} fill={palette.accent} stroke="none" opacity={lit} />}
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

const GiveBack = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sea = 905, deck = 1185;
  const moon = p(cue("gave") - 8, 44), isle = p(cue("island.") - 8, 26), light = p(cue("lighthouse,") - 8, 26), lit = p(cue("still") - 2, 10);
  const wrong = p(cue("problem.") - 8, 24);
  const my = lerp(930, 500, moon), sweep = 7 * Math.sin(f / 16);
  const wet = (x: number, w: number, k: number, on: number) => on > 0 && on < 1 && Array.from({ length: 9 }, (_, i) => <path key={`${k}${i}`} d={`M${x + (i / 8 - 0.5) * w} ${sea - 10 - 160 * (1 - on) * random(`w${k}${i}`)} v${20 + 46 * (1 - on)}`} stroke={PALE} strokeWidth={8} strokeLinecap="round" opacity={1 - on} />);
  const shade = useTremor(1, 3), nod = useTremor(6, 3);
  return (
    <Canvas>
      <Sheet x={540} y={my} /><Defs />
      <Night dark={lerp(0.66, 0.34, moon)} />
      <circle cx={540} cy={my} r={430 + 8 * Math.sin(f / 9)} fill="url(#lamp)" opacity={0.75 * moon} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      <Moon x={540} y={my} r={215} />
      {[0, 1, 2, 3, 4].map((i) => { const t = ((f + i * 9) % 42) / 42; return <circle key={i} cx={400 + i * 70} cy={lerp(my + 200, sea, t * t)} r={9} fill={PALE} stroke={INK} strokeWidth={3} opacity={moon > 0.5 && my + 200 < sea ? 1 : 0} />; })}
      {/* the island */}
      <g transform={`translate(0 ${lerp(460, 0, isle)})`} fill={INK}>
        <path d={`M-40 ${sea + 40} Q40 ${sea - 110} 130 ${sea - 130} Q220 ${sea - 190} 290 ${sea - 90} Q370 ${sea - 50} 420 ${sea + 40} Z`} />
        {[[70, 120, 1], [150, 158, 1.2], [262, 128, 0.95]].map(([x, h, k]) => <g key={x} transform={`translate(${x} ${sea - h}) scale(${k})`}><path d="M-30 50 V-20 L0 -52 L30 -20 V50 Z" /><rect x={-10} y={-14} width={20} height={24} fill={GLOW} /></g>)}
        <path d={`M330 ${sea - 60} v-70 M330 ${sea - 110} l-26 -30 M330 ${sea - 100} l24 -30`} stroke={INK} strokeWidth={9} strokeLinecap="round" /><circle cx={330} cy={sea - 150} r={40} />
      </g>
      {/* the lighthouse */}
      <g transform={`translate(880 ${sea + lerp(640, 0, light)})`}>
        <g opacity={0.6 * lit} transform={`rotate(${sweep} 0 -440)`}><path d="M0 -440 L-1000 -610 V-400 Z M0 -440 L300 -500 V-400 Z" fill={PALE} /></g>
        <path d="M-150 40 Q-90 -50 0 -46 Q100 -44 150 40 Z M-56 -40 L-36 -390 H36 L56 -40 Z M-56 -390 H56 V-404 H-56 Z M-40 -478 H40 L0 -528 Z" fill={INK} />
        <path d="M-32 -404 V-478 M32 -404 V-478" stroke={INK} strokeWidth={8} /><rect x={-28} y={-476} width={56} height={70} fill={lit > 0 ? "#FFFBE6" : "#7A3618"} />
        <path d="M-44 -290 L42 -250 M-48 -190 L48 -140" stroke={GLOW} strokeWidth={9} />
      </g>
      {wet(540, 420, 0, moon)}{wet(200, 420, 1, isle)}{wet(880, 260, 2, light)}
      {[0, 1, 2].map((i) => <path key={i} d={wave(drift(f, i % 2 ? -1.6 : 2), sea + i * 78, 26)} fill={["#3F8F79", "#5AA88C", "#7DBF9E"][i]} />)}
      {/* the strange light underneath */}
      <ellipse cx={540} cy={1130} rx={460 + 20 * Math.sin(f / 5)} ry={lerp(20, 130, wrong)} fill="url(#lamp)" opacity={0.25 + 0.75 * wrong} />
      {/* everyone, watching from the jetty */}
      <rect x={-20} y={deck} width={1120} height={24} fill={INK} /><path d={`M16 ${deck + 12} H1070`} stroke={GLOW} strokeWidth={4} strokeDasharray="58 16" strokeLinecap="round" />
      <g transform={`translate(215 ${deck}) scale(0.62)`}><Maren raise={shade} /></g>
      <g transform={`translate(390 ${deck}) scale(0.62)`}><Woman up={0.5} hands={[[60, -190], [-50, -190]]} /></g>
      <g transform={`translate(545 ${deck}) scale(0.58)`}><Coated hands={[[lerp(66, 110, moon), lerp(-190, -310, moon)], [-66, -190]]} sway={nod * 2} /></g>
      <g transform={`translate(705 ${deck}) scale(-0.62 0.62)`}><Girl color={TEAL} eye={PALE} hands={[[56, -190], [-50, -186]]} sway={nod * 2} /></g>
      <Bosun x={900} y={deck} scale={0.62} flip neck={nod + 14 * wrong} turnKey={f * 9} />
      <rect y={deck + 24} width={1080} height={800} fill={INK} />
    </Canvas>
  );
};

const Burning = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const found = p(cue("found") - 8, 22), burns = p(cue("burns") - 8, 16);
  const lx = 560, flame = 720, pow = 0.45 + 0.55 * burns;
  const sway = useTremor(2, 5), hand = { x: lerp(1150, 830, found), y: 900 + sway };
  const start = cue("lamp.") - 12;
  return (
    <Canvas>
      <Under x={lx} y={flame} r={700 + 350 * pow}><Bubbles n={16} /></Under>
      <circle cx={lx} cy={flame} r={(330 + 130 * pow) * (1 + 0.03 * Math.sin(f / 2.3))} fill="url(#lamp)" />
      {/* seaweed and the sea floor */}
      {[70, 150, 980, 1040].map((x, i) => <path key={x} d={`M${x} 1210 q${26 * Math.sin(f / 18 + i)} -90 0 -180 t${30 * Math.sin(f / 15 + i)} -${150 + i * 30}`} stroke={INK} strokeWidth={22} fill="none" strokeLinecap="round" />)}
      <Ground y={1200} />
      {/* the smoke of a memory goes up as light */}
      {Array.from({ length: 16 }, (_, i) => { const t = ((f * 1.5 + i * 11) % 90) / 90; return <circle key={i} cx={lx + 60 * Math.sin(i * 2.1 + t * 5)} cy={480 - t * 420} r={13 - 9 * t} fill={PALE} opacity={burns * (1 - t)} />; })}
      {/* the lamp, large, stuck in the sand */}
      <g transform={`translate(${lx} 1215)`} fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <path d="M-210 0 V-850 H0 V-740" strokeWidth={24} />
        <path d="M-96 -720 H96 L140 -640 V-330 L96 -260 H-96 L-140 -330 V-640 Z" fill="#FFE9A8" fillOpacity={0.6} strokeWidth={24} />
        <path d="M-90 -722 Q0 -810 90 -722 Z M-110 -284 H110 V-244 H-110 Z" fill={INK} /><path d="M0 -284 V-360" strokeWidth={18} />
      </g>
      <g transform={`translate(${lx} 862) skewX(${6 * Math.sin(f / 5)}) scale(${0.8 + 0.35 * burns} ${0.85 + 0.4 * burns + 0.06 * Math.sin(f / 2)})`}>
        <path d="M0 0 C-70 -40 -44 -120 0 -196 C44 -120 70 -40 0 0 Z" fill={palette.accent} /><path d="M0 -8 C-34 -36 -20 -76 0 -112 C20 -76 34 -36 0 -8 Z" fill="#FFFBE6" />
      </g>
      {/* memories, going in one at a time */}
      {[0, 1, 2, 3].map((i) => {
        const t = Math.min(1, Math.max(0, (f - start - i * 17) / 34)), e = t * t * (3 - 2 * t);
        return t < 1 && <Picture key={i} k={i} x={lerp(hand.x - 70 + (i > 0 && t === 0 ? 400 : 0), lx, e)} y={lerp(hand.y - 70, flame + 60, e) - 130 * Math.sin(Math.PI * e)} scale={1.5 * (1 - 0.75 * e * e)} turn={-50 * e} opacity={i === 0 ? found : Math.min(1, t * 8)} />;
      })}
      {/* a hand made of light */}
      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
        {[INK, PALE].map((c, i) => { const w = i ? 0 : 14; return (
          <g key={c} stroke={c}>
            <path d={`M${hand.x + 400} ${hand.y + 210} Q${hand.x + 200} ${hand.y + 130} ${hand.x + 50} ${hand.y + 20}`} strokeWidth={84 + w} />
            <path d={`M${hand.x + 40} ${hand.y + 10} L${hand.x - 64} ${hand.y - 4} M${hand.x + 44} ${hand.y + 26} L${hand.x - 58} ${hand.y + 40} M${hand.x + 60} ${hand.y + 44} L${hand.x - 30} ${hand.y + 80} M${hand.x + 50} ${hand.y} L${hand.x + 4} ${hand.y - 72}`} strokeWidth={36 + w} />
          </g>); })}
      </g>
    </Canvas>
  );
};

const Kept = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const cut = cue("She") - 4;
  const nod = useTremor(6, 2), t1 = useTremor(1, 4), t2 = useTremor(5, 5);
  if (f < cut) {
    const talk = f < cue("said") + 2, lie = p(cue("cannot") - 5, 14), s = 2.75;
    return (
      <Canvas>
        <Sheet x={520} y={620} /><Defs />
        <Night dark={0.16} />
        <Moon x={600} y={620} r={lerp(360, 385, p(0, 60))} />
        <rect width={1080} height={1920} fill="url(#weave)" />
        {/* the works inside, turning */}
        <Bosun x={400} y={1215} scale={s} neck={nod + 6 * lie - 4} beak={talk ? 9 + 8 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
        {[[300, 800, 46, 1], [392, 788, 34, -1.35]].map(([x, y, r, d]) => <g key={x} transform={`translate(${x} ${y}) rotate(${f * 3 * d})`} fill="none" stroke={GLOW}><circle r={r - 9} strokeWidth={9} /><circle r={r} strokeWidth={10} strokeDasharray={`${(Math.PI * r) / 8}`} /><path d={`M${-r + 12} 0 H${r - 12} M0 ${-r + 12} V${r - 12}`} strokeWidth={6} /></g>)}
        <rect y={1215} width={1080} height={720} fill={INK} /><path d="M16 1234 H1070" stroke={GLOW} strokeWidth={5} strokeDasharray="58 16" strokeLinecap="round" />
      </Canvas>
    );
  }
  const part = p(cue("part") - 4, 20), kept = p(cue("kept.") - 6, 22), rem = p(cue("remembers.") - 10, 20);
  const gx = lerp(470, 800, part), gy = lerp(1120, 1175, kept);
  return (
    <Canvas>
      <Sheet x={360} y={640} /><Defs />
      <Night dark={0.1} />
      <linearGradient id="tide" x1={0} y1={0} x2={1} y2={0}><stop offset="0.48" stopColor="#14534C" stopOpacity={0} /><stop offset="0.6" stopColor="#14534C" /></linearGradient>
      <rect width={1080} height={1920} fill="url(#tide)" opacity={kept} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      {kept > 0 && <g opacity={kept}>{Array.from({ length: 9 }, (_, i) => <circle key={i} cx={690 + random(`k${i}`) * 360} cy={1180 - ((random(`q${i}`) * 950 + f * 2.2) % 950)} r={8 + (i % 3) * 6} fill="none" stroke={LEAF} strokeWidth={4} />)}</g>}
      <Ground y={1200} line={GLOW} />
      {/* Ila, with a girl-shaped hole in her */}
      <g transform={`translate(330 1200) scale(2.15)`}>
        <Coated hands={[[78, -180 + t1 * 0.5], [-78, -180]]} sway={t2} />
        <g transform="translate(-4 -112) scale(0.38)" opacity={part}>
          <g fill={PALE}><Girl color={PALE} hands={[[56, -190], [-50, -186]]} /></g>
        </g>
      </g>
      {/* the piece that is missing */}
      <g transform={`translate(${lerp(321, gx, part)} ${lerp(959, gy, part)}) scale(${lerp(0.82, 1.75, part)}) rotate(${t1 * 0.4})`} opacity={Math.min(1, part * 5)}>
        <Memory id="k" hands={[[66, -200 + t1], [-50, -186]]} sway={t2} />
      </g>
      {[0, 1, 2, 3, 4].map((i) => { const a = -Math.PI * (0.06 + i * 0.22) + 0.03 * Math.sin(f / 9 + i); return <Picture key={i} k={i} x={800 + 210 * Math.cos(a) * rem} y={570 + 235 * Math.sin(a) * rem} scale={0.95 * rem} opacity={rem} />; })}
    </Canvas>
  );
};

/** The moored things that rise past her, each paid for with a piece of the girl. */
const SHIPS = [
  <><path d="M-130 0 H130 L96 62 H-96 Z M-8 -4 V-190 H8 V-4 Z" /><path d="M16 -180 Q110 -100 104 -20 H16 Z M-16 -160 Q-90 -90 -96 -20 H-16 Z" /></>,
  <><path d="M-70 60 V-60 L0 -140 L70 -60 V60 Z M34 -130 h26 v60 h-26 Z" /><path d="M-36 -30 h28 v34 h-28 Z M10 -30 h28 v34 h-28 Z" fill={GLOW} /></>,
  <><path d="M0 -130 Q72 -118 72 -20 Q74 30 104 56 H-104 Q-74 30 -72 -20 Q-72 -118 0 -130 Z M-22 66 a22 22 0 0 0 44 0 Z" /><path d="M-70 22 H70" stroke={GLOW} strokeWidth={8} /></>,
];
const Fainter = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const at = [cue("each") - 4, cue("home,") - 4, cue("fainter.") - 8];
  const step = at.map((a) => p(a, 20)), more = p(cue("One") - 4, 14), gone = p(cue("gone.") - 6, 14);
  const left = 1 - 0.2 * step[0] - 0.2 * step[1] - 0.22 * step[2] - 0.1 * gone;
  const gx = 400, y = 1195, s = 1.95, t1 = useTremor(1, 4), lift = p(cue("more,") - 6, 20);
  const fx = 800, fy = 790;
  return (
    <Canvas>
      <Under x={fx} y={fy} r={950}><Bubbles n={10} speed={3} /></Under>
      <circle cx={fx} cy={fy} r={300 * (1 + 0.04 * Math.sin(f / 2.4))} fill="url(#lamp)" />
      {/* what is going home */}
      {at.map((a, i) => { const t = Math.max(0, f - a) / 44, x = [800, 690, 860][i]; return t > 0 && (
        <g key={i} transform={`translate(${x + 20 * Math.sin(t * 4)} ${lerp(740, -260, t * t * 0.5 + t * 0.5)}) rotate(${6 * Math.sin(t * 5)}) scale(${Math.min(1, 0.25 + t * 2.4)})`} fill={INK}>
          <circle r={190} cy={-50} fill="url(#lamp)" opacity={0.9} />{SHIPS[i]}
        </g>); })}
      <Ground y={y} />
      <g transform={`translate(740 ${y}) scale(2)`}><g transform="translate(-42 -40)"><Lamp lit={1} /></g></g>
      <g transform={`translate(${gx} ${y}) scale(${s})`}>
        <Memory id="f" left={left} hands={[[lerp(70, 96, lift), lerp(-210, -268, lift) + t1], [-50, -186]]} sway={t1 * 2} />
        {/* the outline that is left behind */}
        <path d="M-28 -302 L-24 -220 L-52 -104 Q0 -88 52 -104 L24 -220 L28 -302 M-16 -96 V0 H8 M16 -96 V0 H40" fill="none" stroke={INK} strokeWidth={5} strokeDasharray="13 11" strokeLinecap="round" strokeDashoffset={f * 0.4} opacity={step[0]} />
      </g>
      {/* flakes of her, drawn to the flame */}
      {Array.from({ length: 20 }, (_, i) => { const t = ((f * 1.3 + i * 7) % 60) / 60, hy = lerp(-40, -440 * 0.66, random(`h${i}`)) * s; return <rect key={i} x={lerp(gx + 20 + 60 * random(`g${i}`), fx, t)} y={lerp(y + hy, fy, t) - 60 * Math.sin(Math.PI * t)} width={20 * (1 - t) + 4} height={20 * (1 - t) + 4} fill={PALE} stroke={INK} strokeWidth={2} opacity={step[0]} />; })}
      {/* the last memory she has */}
      <Picture k={1} x={gx + lerp(70, 96, lift) * s + 30} y={y + (lerp(-210, -268, lift) + t1) * s - 50} scale={1.15 + 0.08 * Math.sin(f / 4) * more} opacity={more} />
    </Canvas>
  );
};

const Push = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sea = 985, r = 330;
  const wade = p(cue("waded") - 6, 40);
  const n = [cue("One."), cue("Two."), cue("Three.")].map((c) => p(c - 3, 12));
  const under = Math.pow(Math.min(1, Math.max(0, (f - cue("pushed") + 5) / 34)), 1.6);
  const push = (n[0] + n[1] + n[2]) / 3, bobble = 6 * Math.sin(f / 10) * (1 - under);
  const my = 800 + 34 * n[0] + 36 * n[1] + 40 * n[2] + 560 * under + bobble;
  const mx = 715 + 20 * push, s = 1.75;
  const gx = lerp(200, 300, wade) + 50 * push + 26 * under, sink = lerp(70, 205, wade) + 10 * Math.sin(f / 5) * wade * (1 - push);
  const lean = 7 * push + 9 * under, t1 = useTremor(2, 3), rip = n[0] + n[1] + n[2];
  return (
    <Canvas>
      <Sheet x={mx} y={Math.min(my, 1000)} /><Defs />
      <Night dark={lerp(0.28, 0.84, under)} />
      <circle cx={mx} cy={my} r={620} fill="url(#lamp)" opacity={0.7 * (1 - under)} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      <path d={wave(drift(f, -1.2), sea - 36, 20)} fill="#2C7564" />
      <Moon x={mx} y={my} r={r} />
      <g transform={`translate(${gx} ${sea + sink}) rotate(${lean}) scale(${s})`}>
        <Coated hands={[[lerp(70, 108, Math.max(wade * 0.6, push)), lerp(-190, -262, wade) + t1], [lerp(-66, 102, push), lerp(-190, -232, push)]]} stride={12 * Math.sin(f / 5) * wade * (1 - push)} sway={t1 * 2 + 12 * push} />
      </g>
      {/* the splash */}
      {under > 0 && Array.from({ length: 26 }, (_, i) => { const t = Math.max(0, f - cue("pushed") - 4 - (i % 5) * 1.5) / 30, a = (random(`sa${i}`) - 0.5) * 2.2, v = 0.55 + 0.75 * random(`sv${i}`); return t > 0 && t < 1.2 && <circle key={i} cx={mx + Math.sin(a) * (220 + 360 * t)} cy={sea - Math.cos(a) * 1000 * v * t + 900 * t * t} r={(12 + 16 * random(`sr${i}`)) * (1 - 0.5 * t)} fill={PALE} stroke={INK} strokeWidth={4} />; })}
      {/* the sea, in front, with the moon's light still in it */}
      <path d={wave(drift(f, 2), sea, 24 + 16 * (push + under))} fill="#14534C" />
      <clipPath id="front"><rect y={sea + 14} width={1080} height={300} /></clipPath>
      <g clipPath="url(#front)"><g opacity={0.34 + 0.2 * under}><Moon x={mx} y={my} r={r} /></g></g>
      {[0, 1, 2].map((i) => <ellipse key={i} cx={mx} cy={sea + 30} rx={r * 0.9 + ((f * 3 + i * 60) % 180)} ry={18 + ((f * 3 + i * 60) % 180) / 9} fill="none" stroke={PALE} strokeWidth={5} opacity={Math.min(1, rip) * 0.7 * (1 - ((f * 3 + i * 60) % 180) / 180)} />)}
      <path d={wave(drift(f, -2.4), sea + 130, 26)} fill="#0B2A28" opacity={0.85} />
      <path d={wave(drift(f, 1.5), sea + 225, 22)} fill={INK} />
    </Canvas>
  );
};

const Arms = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sea = 930, black = p(cue("black.") - 8, 14), out = p(cue("out.") - 4, 12), up = p(cue("up,") - 4, 46), hold = p(cue("floated") - 6, 24);
  const t1 = useTremor(2, 3), s = 1.75, lx = 660, ly = 1190;
  const gy = lerp(1500, sea - 168, up) + 8 * Math.sin(f / 11), near = 725;
  return (
    <Canvas>
      <Sheet x={540} y={700} /><Defs />
      <Night dark={lerp(0.6, 0.86, black)} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={random(`sx${i}`) * 1080} cy={210 + random(`sy${i}`) * 560} r={3 + (i % 3) * 1.6} fill={PALE} opacity={black * (0.5 + 0.4 * Math.sin(f / 7 + i))} />)}
      <path d={wave(drift(f, -1.2), sea - 34, 20)} fill="#1D5A50" />
      {/* the girl's own light, rising */}
      <circle cx={near} cy={gy} r={360 + 10 * Math.sin(f / 5)} fill="url(#lamp)" opacity={0.75 * up} />
      <g transform={`translate(300 ${sea + 205}) scale(${s})`}>
        <Coated hands={[[lerp(70, 128, hold), lerp(-190, -214, hold) + t1], [-62, -190]]} sway={t1 * 2} />
      </g>
      {/* water, clear enough to see the lamp go out */}
      <path d={wave(drift(f, 2), sea, 24)} fill="#14534C" opacity={0.93} />
      <g opacity={1 - out}><circle cx={lx} cy={ly} r={290 + 12 * Math.sin(f / 2.2)} fill="url(#lamp)" /></g>
      <ellipse cx={lx} cy={ly - 20} rx={lerp(16, 3, out)} ry={lerp(42, 3, out)} fill={palette.accent} opacity={1 - out} />
      <path d={`M${lx - 34} ${ly - 72} H${lx + 34} L${lx + 48} ${ly - 46} V${ly + 30} H${lx - 48} V${ly - 46} Z M${lx} ${ly - 72} V${ly - 104} H${lx - 74} V${ly + 60}`} fill="none" stroke={INK} strokeWidth={11} strokeLinejoin="round" />
      {/* the girl, floating on her back into Ila's arms */}
      <g transform={`translate(${near} ${gy}) rotate(${-78 + 4 * Math.sin(f / 13)}) scale(1.35)`}><g transform="translate(0 215)"><Memory id="a" hands={[[62, -170 + t1], [-58, -160]]} stride={6} sway={18 + t1} /></g></g>
      <path d={`M${300 + 18 * s} ${sea + 205 - 268 * s} L${300 + lerp(70, 128, hold) * s} ${sea + 205 + (lerp(-190, -214, hold) + t1) * s}`} stroke={INK} strokeWidth={32 * s} strokeLinecap="round" opacity={hold} />
      {[0, 1].map((i) => <ellipse key={i} cx={near} cy={sea + 26} rx={260 + ((f * 2.4 + i * 70) % 140)} ry={16 + ((f * 2.4 + i * 70) % 140) / 8} fill="none" stroke={PALE} strokeWidth={5} opacity={up * 0.8 * (1 - ((f * 2.4 + i * 70) % 140) / 140)} />)}
      <path d={wave(drift(f, 1.5), 1262, 20)} fill={INK} />
    </Canvas>
  );
};

/** Ila's head and shoulders, close, facing right. About 700 wide. */
const Face = ({ color, line, sway, talk = 0, low = 0 }: { color: string; line: string; sway: number; talk?: number; low?: number }) => (
  <g fill={color} stroke={color} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-300 900 L-210 340 Q-170 236 -20 232 Q130 236 160 340 L240 900 Z" stroke="none" />
    <path d="M-20 150 V290" strokeWidth={96} />
    <path d="M-150 330 L-20 440 L104 330 M-20 452 V700" stroke={line} strokeWidth={8} strokeDasharray="22 13" fill="none" />
    <g transform={`rotate(${low} -20 200)`}>
      <circle r={200} stroke="none" /><path d="M180 -48 Q204 0 236 22 Q226 40 184 44 Z" stroke="none" />
      <path d={`M150 74 L194 ${86 + talk * 2} L176 ${98} L190 ${112 + talk * 18} L140 124 Z`} stroke="none" />
      <path d={`M-170 -86 Q-292 -30 ${-306 + sway} 180`} fill="none" strokeWidth={74} />
      <path d={`M${-340 + sway} 146 h68 M${-340 + sway} 186 h68`} stroke={line} strokeWidth={7} />
      <path d="M168 -96 Q70 -104 20 -30 Q-20 20 -40 96 M128 -142 Q20 -140 -60 -70 M60 -178 Q-40 -170 -120 -110" stroke={line} strokeWidth={7} fill="none" /><path d="M84 -22 q26 -24 54 -2" stroke={line} strokeWidth={9} fill="none" /><circle cx={112} cy={-8} r={9} fill={line} stroke="none" />
    </g>
  </g>
);

const Asked = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const every = p(cue("remember") - 6, 20), asked = p(cue("asked") - 6, 16), forget = p(cue("forget.") - 4, 18), why = p(cue("why") - 5, 16);
  const sub = [..."Subscribe"].map((_, i) => p(cue("Subscribe,") - 4 + i * 2, 10));
  const subbed = p(cue("Subscribe,") - 8, 12);
  const talk = f > cue("I") - 2 && f < cue("forget.") + 10 ? 0.5 + 0.5 * Math.sin(f / 2) : 0;
  const t1 = useTremor(1, 9), t2 = useTremor(4, 9), y = 880;
  return (
    <Canvas>
      <Sheet x={540} y={700} /><Defs />
      <Night dark={lerp(0.34, 0.52, forget)} />
      <circle cx={810} cy={800} r={620 + 10 * Math.sin(f / 6)} fill="url(#lamp)" opacity={0.7} />
      <rect width={1080} height={1920} fill="url(#weave)" />
      {/* everything she remembers; on "forget" the pictures go blank */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = Math.PI * (1.08 + i * 0.168), x = 540 + 420 * Math.cos(a) * every, yy = 640 + 340 * Math.sin(a) * every + 9 * Math.sin(f / 12 + i);
        return <g key={i} opacity={every * (1 - subbed)}>
          <Picture k={i} x={x} y={yy} scale={1.15} opacity={1 - forget} />
          <circle cx={x} cy={yy} r={64} fill="none" stroke={PALE} strokeWidth={6} strokeDasharray="16 13" transform={`rotate(${f * 0.7} ${x} ${yy})`} opacity={forget} />
        </g>;
      })}
      <g transform={`translate(${lerp(290, 312, asked)} ${y + t1 * 0.5}) scale(0.76)`}><Face color={INK} line={GLOW} sway={t1} low={-4 * forget} /></g>
      <g transform={`translate(${lerp(790, 768, asked)} ${y + t2 * 0.5}) scale(-0.76 0.76)`}>
        <defs><filter id="rimF" x="-20%" y="-10%" width="140%" height="120%" colorInterpolationFilters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius={6} result="fat" /><feFlood floodColor={INK} /><feComposite in2="fat" operator="in" result="rim" /><feMerge><feMergeNode in="rim" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
        <g filter="url(#rimF)"><Face color="#FFF0C8" line={INK} sway={t2} talk={talk} low={5 * asked} /></g>
      </g>
      <text x={540} y={lerp(560, 640, subbed)} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={250 * (0.7 + 0.3 * why) * (1 - 0.25 * subbed)} fill={PALE} stroke={INK} strokeWidth={16} paintOrder="stroke" opacity={why} transform={`rotate(${3 * Math.sin(f / 14)} 540 540)`}>?</text>
      <path d={wave(drift(f, 1.6), 1180, 22)} fill="#14534C" /><path d={wave(drift(f, -2), 1240, 22)} fill={INK} />
      <text x={540} y={410} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={190} letterSpacing="-0.02em" fill={palette.accent} stroke={INK} strokeWidth={20} paintOrder="stroke">
        {[..."Subscribe"].map((c, i) => <tspan key={i} opacity={sub[i]}>{c}</tspan>)}
      </text>
    </Canvas>
  );
};

export const scenes = [GiveBack, Burning, Kept, Fainter, Push, Arms, Asked];
