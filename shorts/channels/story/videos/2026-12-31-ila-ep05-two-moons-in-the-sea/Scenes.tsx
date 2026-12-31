import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";
import { Bosun, Ila, Sheet } from "../../cast";

const INK = "#160D0A";
const GLOW = "#FFC766";
const PALE = "#FFF0C8";
const RED = "#B4441A";
const LEAF = "#A9DDB4";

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
const MASTS = [{ x: -240, top: -560 }, { x: 10, top: -660 }, { x: 250, top: -540 }];
const sail = (x: number, y: number, w: number, h: number) =>
  `M${x - w / 2} ${y} H${x + w / 2} Q${x + w / 2 + 34} ${y + h / 2} ${x + w / 2 + 6} ${y + h} Q${x} ${y + h - 26} ${x - w / 2 - 6} ${y + h} Q${x - w / 2 + 26} ${y + h / 2} ${x - w / 2} ${y} Z`;
const SAILS = MASTS.flatMap(({ x, top }) => [[x, top + 40, 150, 150], [x, top + 215, 196, 190]] as [number, number, number, number][]);
const HULL = "M-440 -190 L-300 -178 L-286 -120 H300 Q390 -128 470 -176 Q440 -20 350 60 H-350 Q-420 10 -440 -190 Z";
const Sails = () => (
  <g strokeLinejoin="round">
    {SAILS.map(([x, y, w, h], i) => (
      <g key={i}>
        <path d={sail(x, y, w, h)} fill={i % 2 ? "#C9571F" : RED} stroke={INK} strokeWidth={7} />
        <path d={`M${x - w * 0.3} ${y + h * 0.36} q${w * 0.3} -16 ${w * 0.6} 0 M${x - w * 0.3} ${y + h * 0.64} q${w * 0.3} -16 ${w * 0.6} 0`} fill="none" stroke={GLOW} strokeWidth={6} strokeLinecap="round" strokeDasharray="34 13" />
      </g>
    ))}
  </g>
);
const Rigging = () => (
  <g stroke={INK} strokeLinecap="round" fill="none">
    {MASTS.map(({ x, top }) => <path key={x} d={`M${x} -100 V${top} M${x - 84} ${top + 40} H${x + 84} M${x - 106} ${top + 215} H${x + 106}`} strokeWidth={13} />)}
    <path d="M250 -540 L455 -178 M10 -660 L250 -540 M-240 -560 L10 -660 M-240 -560 L-430 -190" strokeWidth={4} />
    <path d="M440 -168 L600 -250" strokeWidth={14} />
  </g>
);
const Hull = () => (
  <g>
    <path d={HULL} fill={INK} />
    <g fill={GLOW}>
      {[-230, -130, -30, 70, 170, 270].map((x) => <circle key={x} cx={x} cy={-62} r={14} />)}
      <path d="M-412 -150 h36 v34 h-32 Z M-362 -146 h34 v30 h-34 Z" />
    </g>
    <path d="M-396 -96 Q-300 -92 300 -96 Q380 -104 432 -134 M-376 -14 H376" fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round" />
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
const FullMoon = ({ r }: { r: number }) => (
  <g>
    <circle r={r * 1.5} fill="url(#lamp)" opacity={0.7} />
    <circle r={r} fill={PALE} stroke="#C98A45" strokeWidth={r * 0.04} />
    <path d={`M${-r * 0.5} ${-r * 0.3} q${r * 0.3} ${-r * 0.3} ${r * 0.5} 0 q${-r * 0.1} ${r * 0.3} ${-r * 0.5} 0 Z M${r * 0.05} ${r * 0.3} q${r * 0.3} ${-r * 0.35} ${r * 0.55} ${-r * 0.1} q${-r * 0.1} ${r * 0.4} ${-r * 0.55} ${r * 0.1} Z M${-r * 0.55} ${r * 0.35} q${r * 0.12} ${-r * 0.16} ${r * 0.28} 0 q${-r * 0.12} ${r * 0.16} ${-r * 0.28} 0 Z`} fill="#F0B766" />
  </g>
);
const Bell = () => <><path d="M-50 -14 Q-34 -28 -32 -66 Q-28 -112 0 -114 Q28 -112 32 -66 Q34 -28 50 -14 Z" fill={INK} /><circle cy={-6} r={12} fill={INK} /><circle cy={-122} r={11} fill="none" stroke={INK} strokeWidth={8} /><path d="M-30 -38 H30" stroke={GLOW} strokeWidth={5} /></>;
const Lighthouse = ({ lit = 1 }: { lit?: number }) => (
  <g>
    <g opacity={lit} fill="#FFF3C4">
      <path d="M0 -385 L-330 -470 V-310 Z" opacity={0.42} />
      <path d="M0 -385 L330 -470 V-310 Z" opacity={0.42} />
      <circle cy={-385} r={78} opacity={0.5} />
    </g>
    <g fill={INK}>
      <path d="M-62 0 L-38 -340 H38 L62 0 Z" />
      <path d="M-58 -340 h116 v16 h-116 Z M-34 -410 h68 v72 h-68 Z M-46 -410 L0 -462 L46 -410 Z" />
      <path d="M-3 -490 h6 v40 h-6 Z" />
    </g>
    <rect x={-22} y={-402} width={44} height={52} fill={lit > 0.5 ? "#FFF3C4" : "#4A1E14"} />
    <g fill={GLOW}>
      <path d="M-45 -230 L44 -262 L46 -226 L-48 -192 Z" />
      <path d="M-52 -118 L52 -156 L55 -116 L-55 -78 Z" />
      <path d="M-14 0 v-34 q14 -20 28 0 V0 Z" />
    </g>
  </g>
);
const House = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 0 V${-h} L${-w * 0.12} ${-h} L${w / 2} ${-h - w * 0.55} L${w * 1.12} ${-h} H${w} V0 Z`} fill={INK} />
    <rect x={w * 0.74} y={-h - w * 0.5} width={w * 0.14} height={w * 0.4} fill={INK} />
    <rect x={w * 0.18} y={-h * 0.78} width={w * 0.24} height={h * 0.34} fill={GLOW} />
    <rect x={w * 0.58} y={-h * 0.78} width={w * 0.24} height={h * 0.34} fill={GLOW} />
  </g>
);
const Tree = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-7 10 V-90 h14 V10 Z M0 -190 L50 -112 H26 L62 -58 H-62 L-26 -112 H-50 Z" fill={INK} />
    <path d="M-20 -76 L0 -92 L20 -76 Z M-14 -126 L0 -142 L14 -126 Z" fill={GLOW} />
  </g>
);
const Island = () => (
  <g>
    <g transform="translate(-170 -190) scale(0.82)"><Lighthouse /></g>
    <Tree x={-50} y={-168} s={0.9} />
    <House x={5} y={-140} w={92} h={74} />
    <House x={122} y={-104} w={78} h={92} />
    <Tree x={236} y={-84} s={0.8} />
    <House x={262} y={-38} w={58} h={50} />
    <path d="M-360 40 Q-330 -60 -270 -110 Q-230 -200 -160 -196 Q-80 -196 0 -148 Q100 -138 190 -104 Q290 -90 370 40 Z" fill={INK} />
    <g fill={GLOW}>
      <path d="M-290 -30 q60 -80 130 -70 q-70 14 -130 70 Z M-130 -60 q80 -60 170 -30 q-90 -6 -170 30 Z M70 -40 q70 -40 140 -10 q-70 -4 -140 10 Z M-190 -20 q70 -34 140 -8 q-70 -6 -140 8 Z" />
    </g>
  </g>
);
const Carving = ({ on = 1 }: { on?: number }) => (
  <g fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round" opacity={on}>
    <path d="M-72 -92 Q0 -72 72 -92 M-66 -116 q16 -18 33 0 q16 -18 33 0 q16 -18 33 0 q16 -18 33 0" />
    <path d="M0 -258 V-140" strokeDasharray="1 24" strokeWidth={11} />
    <path d="M-44 -190 q14 -22 26 0 q-12 20 -26 0 M18 -190 q14 -22 26 0 q-12 20 -26 0" />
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

/** Cuts a drawing into strips that slide against each other, as a reflection does. */
const Rippled = ({ id, r, amount, children }: { id: string; r: number; amount: number; children: ReactNode }) => {
  const f = useCurrentFrame(), n = 60, h = (r * 2) / n;
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={`translate(${Math.sin(f / 7 + i * 0.32) * amount} 0)`}>
          <clipPath id={`${id}${i}`}><rect x={-r * 2} y={-r + i * h} width={r * 4} height={h + 0.6} /></clipPath>
          <g clipPath={`url(#${id}${i})`}>{children}</g>
        </g>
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

const COAT = "M-46 -302 L-30 -322 H30 L46 -302 L84 -78 Q0 -56 -84 -78 Z";

/** The same head and hair as the singer in episode 2, without the coat. `up` lifts her face; `lift` raises her lamp. */
const Woman = ({ up = 0, lift = 0, glow = 0 }: { up?: number; lift?: number; glow?: number }) => (
  <g fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-16 -90 L-18 0 H8 M14 -90 L16 0 H42" strokeWidth={18} fill="none" />
    <path d="M-30 -300 Q0 -314 28 -300 L24 -214 L58 -80 Q0 -62 -54 -80 L-22 -214 Z" stroke="none" />
    <path d="M-10 -306 L4 -360" strokeWidth={24} />
    <g transform={`rotate(${lerp(8, -20, up)} 4 -350)`}>
      <ellipse cx={14} cy={-394} rx={42} ry={48} stroke="none" />
      <path d="M50 -398 l18 16 l-20 8 Z" stroke="none" />
      <path d="M-20 -420 Q-74 -380 -56 -300 Q-46 -260 -66 -220 Q-20 -270 -14 -350 Z" />
    </g>
    <g fill="none" stroke={LEAF} strokeWidth={4}>
      <path d="M-40 -98 q10 -14 20 0 q10 -14 20 0 q10 -14 20 0 q10 -14 20 0 M-20 -212 H22 M0 -196 V-130" />
    </g>
    {/* Arms: wrapped round herself, until one lets go to raise the lamp. */}
    <path d="M-26 -286 Q-34 -226 26 -236" fill="none" stroke={LEAF} strokeWidth={26} /><path d="M-26 -286 Q-34 -226 26 -236" fill="none" strokeWidth={18} />
    {lift <= 0 ? (
      <><path d="M26 -286 Q44 -226 -20 -252" fill="none" stroke={LEAF} strokeWidth={26} /><path d="M26 -286 Q44 -226 -20 -252" fill="none" strokeWidth={18} /></>
    ) : (
      <g transform={`translate(20 -284) rotate(${lerp(70, 2, lift)})`}>
        <path d="M0 0 L92 18" strokeWidth={20} />
        <path d="M78 140 L118 -170" strokeWidth={9} /><path d="M118 -170 h42 v18" strokeWidth={7} fill="none" />
        <circle cx={160} cy={-110} r={150} fill="url(#lamp)" stroke="none" opacity={glow} />
        <path d="M140 -152 h40 l8 14 v56 l-8 12 h-40 l-8 -12 v-56 Z" fill="none" strokeWidth={8} />
        <ellipse cx={160} cy={-108} rx={12} ry={21} fill="#FFFBE6" stroke="none" opacity={glow} />
      </g>
    )}
  </g>
);

/** Where Ila's lamp is, in her own units. */
const lampAt = (arm: number) => {
  const a = (arm * Math.PI) / 180;
  return { x: 18 + 164 * Math.cos(a) + 134 * Math.sin(a), y: -268 + 164 * Math.sin(a) - 134 * Math.cos(a) };
};

const TwoBelow = () => {
  const cue = useCue();
  const p = useProgress();
  const wy = 650;
  const none = p(cue("no") - 4, 10) - 0.45 * p(cue("sky.") + 4, 14);
  const look = p(cue("But") - 4, 16);
  const calm = 1 - p(cue("two") + 4, 40);
  return (
    <Canvas>
      <Sheet x={540} y={480} />
      <Halves y={wy} lit={p(cue("two") - 6, 20)} />
      <NoMoon x={745} y={390} r={125} on={0.5 + 0.5 * none} />
      {[{ x: 320, y: 1000 }, { x: 760, y: 960 }].map(({ x, y }, i) => {
        const on = p(cue("two") - 8 + i * 9, 18);
        return <g key={i} transform={`translate(${x} ${y + (1 - on) * 90 + useTremor(i, 4)})`} opacity={0.1 + 0.9 * on}><Rippled id={`m${i}`} r={i ? 260 : 270} amount={4 + 14 * calm}><FullMoon r={i ? 165 : 180} /></Rippled></g>;
      })}
      <Surface y={wy} />
      <Jetty from={-60} to={440} y={wy} />
      <g transform={`rotate(${look * 5} 300 ${wy})`}><Ila x={270} y={wy - 26} scale={0.82} arm={lerp(-14, 30, look) + useTremor(3, 1.6)} stride={5} glow={0.35} /></g>
    </Canvas>
  );
};

const Glass = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const still = p(cue("still") - 14, 26);
  const wy = lerp(640, 370, p(cue("lay") - 4, 40));
  const show = p(cue("everything") - 6, 34);
  const rest = p(cue("showed") - 8, 20);
  const t0 = cue("steals") - 8;
  return (
    <Canvas>
      <Sheet x={540} y={400} />
      <Halves y={wy} lit={show} />
      {/* What it stole, hanging under the surface. */}
      <clipPath id="under"><rect y={wy} width={1080} height={1920} /></clipPath>
      <g clipPath="url(#under)"><g opacity={show} transform={`translate(${500 + useTremor(2, 3)} ${wy + 34 * 1.2 - (1 - show) * 160}) scale(1.24 -1.24)`}><Island /></g></g>
      {[{ x: 700, y: 640, r: 105 }, { x: 915, y: 480, r: 72 }].map(({ x, y, r }, i) => (
        <g key={i} opacity={rest} transform={`translate(${x} ${wy + y + useTremor(i + 5, 5)}) scale(${0.7 + 0.3 * rest})`}><FullMoon r={r} /></g>
      ))}
      {/* Taken one by one: they turn over as they go under. */}
      {[-280, 0, 280].map((dx, i) => {
        const t = p(t0 + i * 11, 46), gone = p(cue("forgets") - 6 + i * 6, 22);
        return (
          <g key={i}>
            <g transform={`translate(${540 + dx} ${wy - 6 + t * 330}) rotate(${t * 180 + useTremor(i, 3)}) scale(1.35)`} opacity={(1 - gone * 0.65) * (1 - p(cue("still") - 8, 16))}>
              {i === 0 ? <Tree x={0} y={0} s={1} /> : i === 1 ? <House x={-55} y={0} w={110} h={90} /> : <Bell />}
            </g>
            <ellipse cx={540 + dx} cy={wy + 6} rx={40 + t * 130} ry={6 + t * 14} fill="none" stroke={PALE} strokeWidth={5} opacity={t > 0 ? 1 - t : 0} />
          </g>
        );
      })}
      <Surface y={wy} rough={1 - still} />
      {/* A ring of light runs across the glass when it settles. */}
      <ellipse cx={540} cy={wy + 8} rx={900 * still} ry={16} fill="none" stroke={PALE} strokeWidth={4} opacity={still * (1 - still) * 3} />
      <path d={`M${lerp(-200, 1280, ((f * 5) % 1480) / 1480)} ${wy} h150`} stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" opacity={still * 0.8} />
    </Canvas>
  );
};

const NoCoat = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const wy = 745;
  const seen = 0.25 + 0.75 * p(cue("woman,") - 10, 18);
  const cold = p(cue("shivering,") - 4, 8);
  const tight = p(cue("tighter.") - 10, 14);
  const big = p(cue("always") - 6, 12);
  const cross = p(cue("been") + 2, 24);
  const flip = lerp(1, -1, cross);
  return (
    <Canvas>
      <Sheet x={440} y={520} />
      <Halves y={wy} x={460} lit={seen} />
      {[{ x: 800, y: 1010, r: 86 }, { x: 945, y: 1165, r: 58 }].map(({ x, y, r }, i) => <g key={i} transform={`translate(${x} ${y + useTremor(i, 5)})`}><FullMoon r={r} /></g>)}
      <Surface y={wy} />
      <Jetty from={-60} to={560} y={wy} />
      <g transform={`translate(${400 + cold * Math.sin(f * 1.9) * 3.5} ${wy + 26}) scale(1.05 -1.05)`} opacity={seen}><Woman /></g>
      <g transform={`translate(400 ${wy + 26 + 1.05 * 200})`} opacity={cold * (1 - cross)} stroke={PALE} strokeWidth={6} strokeLinecap="round" fill="none">
        {[-1, 1].map((s) => [0, 1].map((k) => <path key={`${s}${k}`} d={`M${s * (100 + k * 30) + Math.sin(f / 2 + k) * 4} -46 q${s * 14} 23 0 46 q${-s * 14} 23 0 46`} />))}
      </g>
      <g transform={`translate(400 ${wy - 26}) rotate(${tight * 4 + useTremor(1, 0.8)}) scale(${1.05 * (1 - tight * 0.07)} 1.05)`}>
        <Ila x={0} y={0} arm={26 + tight * 6 + useTremor(3, 1.4)} stride={4} glow={0.4} />
        <Carving on={big} />
      </g>
      {/* The outline of the coat leaves Ila, goes through the water, and fits. */}
      <g transform={`translate(400 ${wy + lerp(-26, 26, cross)}) scale(${1.05 * (1 + 0.1 * Math.sin(Math.PI * cross))} ${1.05 * (Math.abs(flip) < 0.05 ? 0.05 : flip)})`} opacity={big}>
        <path d={COAT} fill={GLOW} fillOpacity={0.22 * cross} stroke={palette.accent} strokeWidth={8} strokeDasharray="20 14" strokeLinecap="round" strokeLinejoin="round" />
        <Carving on={cross} />
      </g>
    </Canvas>
  );
};

const OneThing = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const wy = 945;
  const one = p(cue("one") - 4, 12);
  const beg = p(cue("Save", ) - 4, 12) * p(cue("moon,") - 14, 12);
  const ship = p(cue("ship") - 6, 14), home = p(cue("sail") - 4, 40);
  const talk = f < cue("lie.") + 8;
  const up = p(cue("moon,") - 6, 14);
  const pulse = 1 + 0.05 * Math.sin(f / 5) * one;
  return (
    <Canvas>
      <Sheet x={540} y={560} />
      <Halves y={wy} lit={one * (1 - up)} />
      <g transform={`translate(540 400) scale(${pulse})`}>
        <circle r={250} fill="url(#lamp)" opacity={0.25 + 0.55 * up} />
        <NoMoon x={0} y={0} r={150} />
        <clipPath id="in"><circle r={142} /></clipPath>
        <g clipPath="url(#in)" opacity={ship}>
          <circle r={142} fill={PALE} opacity={0.85} />
          <g transform={`translate(${lerp(0, 10, home)} ${lerp(66, 78, home)}) rotate(${Math.sin(f / 12) * 2}) scale(0.2)`}><Rigging /><Sails /><Hull /></g>
          <path d="M-160 76 H160 V160 H-160 Z" fill="#6B2C15" />
        </g>
      </g>
      <g transform={`translate(460 ${wy + 26}) scale(0.62 -0.62)`}>
        <circle cy={-230} r={330 * pulse} fill="url(#lamp)" opacity={0.6 * one * (1 - 0.6 * up)} />
        <Woman />
      </g>
      <Surface y={wy} />
      <Jetty from={-60} to={1140} y={wy} />
      <g transform={`translate(205 ${wy - 26}) rotate(${beg * 4}) scale(-0.84 0.84)`}><Maren raise={lerp(-22, 62 + 5 * Math.sin(f / 4), beg)} /></g>
      <Ila x={460} y={wy - 26} scale={0.8} arm={lerp(lerp(8, 34, one), -12, up) + useTremor(3, 1.5)} stride={5} glow={0.5} />
      <Bosun x={920} y={wy - 26} scale={0.82} flip neck={lerp(-4, 6, up) + useTremor(6, 2)} beak={talk ? 8 + 8 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
    </Canvas>
  );
};

const LampDown = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const wy = 820;
  const turn = lerp(-1, 1, p(cue("turned") - 4, 14));
  const down = p(cue("lowered") - 6, 26);
  const beam = p(cue("lamp") - 2, 28);
  const pan = p(cue("lowered") + 2, 44) * 350;
  const counts = [cue("One."), cue("Two."), cue("Three.")];
  const beat = counts.reduce((sum, at) => sum + (f >= at - 2 ? p(at - 2, 4) - p(at + 3, 14) : 0), 0);
  const arm = lerp(-6, 103, down) + useTremor(3, 1.2), s = 0.98, x = 360;
  const l = lampAt(arm), lamp = { x: x + s * l.x * turn, y: wy - 26 + s * l.y };
  const sky = 1 - p(cue("sky,") - 4, 18);
  return (
    <Canvas>
      <Sheet x={540} y={560} />
      <g transform={`translate(0 ${-pan})`}>
        <Halves y={wy} x={480} lit={beam} />
        <NoMoon x={800} y={380} r={125} on={0.25 + 0.75 * sky} />
        {counts.map((at, i) => <g key={i}><circle cx={lamp.x} cy={lamp.y} r={110 + 260 * p(at - 2, 22)} fill="none" stroke={PALE} strokeWidth={9} opacity={f >= at - 2 ? 0.9 * (1 - p(at - 2, 22)) : 0} /></g>)}
        {[{ x: 830, y: 1040, r: 92 }, { x: 965, y: 1200, r: 54 }].map((m, i) => <g key={i} transform={`translate(${m.x} ${m.y + useTremor(i, 5)})`} opacity={1 - 0.55 * beam}><FullMoon r={m.r} /></g>)}
        <defs><linearGradient id="beam" gradientUnits="userSpaceOnUse" x1={0} y1={wy} x2={0} y2={wy + 640}><stop offset="0" stopColor="#FFF6D0" stopOpacity={0.95} /><stop offset="1" stopColor="#FFF6D0" stopOpacity={0} /></linearGradient></defs>
        <path d={`M${lamp.x - 40} ${wy} H${lamp.x + 40} L${lamp.x + 40 + 230 * beam} ${wy + 640 * beam} H${lamp.x - 40 - 230 * beam} Z`} fill="url(#beam)" opacity={beam} />
        <g transform={`translate(463 ${wy + 26}) scale(0.98 -0.98)`} opacity={0.3 + 0.7 * beam}><Woman /></g>
        <Surface y={wy} />
        {[0, 1, 2].map((i) => { const t = ((f + i * 14) % 42) / 42; return <ellipse key={i} cx={lamp.x} cy={wy + 6} rx={40 + 240 * t} ry={5 + 16 * t} fill="none" stroke={PALE} strokeWidth={5} opacity={beam * (1 - t)} />; })}
        <Jetty from={-60} to={425} y={wy} />
        <circle cx={lamp.x} cy={lamp.y} r={150 + 120 * beat + 70 * down} fill="url(#lamp)" opacity={0.9} />
        <g transform={`translate(${x} ${wy - 26}) scale(${Math.abs(turn) < 0.14 ? 0.14 : turn} 1)`}><Ila x={0} y={0} scale={s} arm={arm} stride={6} glow={1} /></g>
      </g>
    </Canvas>
  );
};

const WhichSide = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const up = p(cue("looked") - 4, 16);
  const lift = p(cue("lifted") - 6, 20);
  const glow = p(cue("lamp") - 2, 12);
  const over = p(cue("girl") - 6, 44);
  const cy = lerp(740, 830, over);
  const s = 0.82;
  const sub = [..."Subscribe"].map((_, i) => p(cue("Subscribe,") - 4 + i * 2, 10));
  const l = lampAt(101);
  return (
    <Canvas>
      <Sheet x={540} y={560} />
      <g transform={`translate(540 ${cy}) rotate(${over * 180}) translate(-540 0)`}>
        <Halves y={0} lit={0.3 + 0.7 * glow} />
        {[{ x: 190, y: 330, r: 92 }, { x: 905, y: 250, r: 72 }].map((m, i) => <g key={i} transform={`translate(${m.x} ${m.y + useTremor(i, 5)})`}><FullMoon r={m.r} /></g>)}
        <g transform={`translate(470 26) scale(${s} ${-s})`}>
          <circle cx={178} cy={-396} r={330 * glow * (1 + 0.04 * Math.sin(f / 2.4))} fill="url(#lamp)" opacity={0.75} />
          <Woman up={up} lift={lift} glow={glow} />
        </g>
        <Surface y={0} />
        <Jetty from={-900} to={530} y={0} />
        <circle cx={470 + s * l.x} cy={-26 + s * l.y} r={190 * (1 + 0.04 * Math.sin(f / 2.2))} fill="url(#lamp)" opacity={0.85} />
        <Ila x={470} y={-26} scale={s} arm={101 + useTremor(3, 1.4)} stride={6} />
        <Bosun x={195} y={-26} scale={0.78} neck={8 + useTremor(6, 2)} beak={f > cue("searching,") - 20 && f < cue("stole.") + 8 ? 8 + 8 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
      </g>
      <text x={540} y={345} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={180} letterSpacing="-0.02em" fill={palette.accent} stroke={INK} strokeWidth={14} paintOrder="stroke">
        {[..."Subscribe"].map((c, i) => <tspan key={i} opacity={sub[i]}>{c}</tspan>)}
      </text>
    </Canvas>
  );
};

export const scenes = [TwoBelow, Glass, NoCoat, OneThing, LampDown, WhichSide];
