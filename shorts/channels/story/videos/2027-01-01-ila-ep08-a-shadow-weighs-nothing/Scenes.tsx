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
const ROPE = "#F2C27A";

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
/** A rope along any path, with its twist showing. */
const Rope = ({ d, width = 15, slide = 0 }: { d: string; width?: number; slide?: number }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={INK} strokeWidth={width + 9} /><path d={d} stroke={ROPE} strokeWidth={width} />
    <path d={d} stroke="#7A3618" strokeWidth={width * 0.8} strokeDasharray="5 17" strokeLinecap="butt" strokeDashoffset={slide} />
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

/** A carved mark for one person. */
const Mark = () => <path d="M0 -92 a24 24 0 1 0 0.1 0 Z M-36 50 V-14 Q-34 -38 0 -38 Q34 -38 36 -14 V50 Z" strokeLinejoin="round" />;

const OnlyTwo = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1190;
  const drop = p(cue("rope") - 8, 22), two = p(cue("two.") - 5, 14);
  const swing = Math.sin(f / 9) * (7 - 4 * drop) * drop;
  const rope = 30 * Math.sin(f / 15);
  const ty = lerp(-160, 375, drop);
  return (
    <Canvas>
      <Under x={640} y={260} r={1150}>
        {/* daylight, a long way up */}
        {[-0.34, -0.12, 0.1, 0.3].map((a, i) => <path key={i} d={`M640 -60 L${640 + (a - 0.05) * 1900} 1250 L${640 + (a + 0.05 + 0.01 * Math.sin(f / 12 + i)) * 1900} 1250 Z`} fill={PALE} opacity={0.17} />)}
        <Bubbles n={18} />
      </Under>
      <Rope d={`M640 -60 Q${640 + rope} 400 ${650 - rope * 0.4} 1010`} width={17} />
      <Rope d={`M${650 - rope * 0.4} 1004 q-34 40 0 78 q34 -40 0 -78`} width={15} />
      <Ground y={y} />
      <g transform={`translate(${lerp(235, 260, p(0, 24))} ${y}) scale(1.12)`}>
        <g transform={`translate(-76 -196) scale(-1 1) rotate(${useTremor(3, 1.5)})`}><Lamp /></g>
        <Coated hands={[[66, -190], [-76, -196]]} sway={useTremor(7, 5)} />
      </g>
      <g transform={`translate(505 ${y}) scale(1.42)`}><Woman up={0.9} hands={[[74, -226 + useTremor(4, 5)], [-46, -186]]} /></g>
      <g transform={`translate(865 ${y}) scale(-1.45 1.45)`}><Girl color={TEAL} eye={PALE} hands={[[66, -196 + useTremor(6, 5)], [-50, -186]]} sway={useTremor(5, 5)} /></g>
      {/* the label on the rope: room for two */}
      <g transform={`translate(640 ${ty - 130}) rotate(${swing})`} opacity={drop > 0 ? 1 : 0}>
        <path d="M0 0 L-90 62 M0 0 L90 62" stroke={INK} strokeWidth={8} />
        <path d="M-226 56 H226 L246 76 V246 L226 266 H-226 L-246 246 V76 Z" fill={INK} stroke={GLOW} strokeWidth={5} />
        {[-140, 0, 140].map((x, i) => (
          <g key={x} transform={`translate(${x} 184) scale(${i < 2 ? 1 + 0.12 * Math.sin(Math.PI * two) : 1})`} fill={i < 2 ? palette.accent : "none"} stroke={i < 2 ? "none" : PALE} strokeWidth={5} strokeDasharray={i < 2 ? undefined : "12 9"}><Mark /></g>
        ))}
        <path d="M92 104 L188 236" stroke="#FF7A4A" strokeWidth={14} strokeLinecap="round" pathLength={100} strokeDasharray={`${100 * two} 200`} opacity={two > 0 ? 1 : 0} />
      </g>
    </Canvas>
  );
};

const Instead = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const t1 = useTremor(1, 7), t2 = useTremor(2, 6), t3 = useTremor(3, 7), arm = useTremor(6, 2), hand = useTremor(8, 6);
  const cut = cue("Years") - 3;
  if (f < cut) {
    const m = p(cue("mother.") - 8, 16), s = p(cue("own") - 6, 18), grow = p(cue("grown") - 4, 26);
    const sc = lerp(1.9, 2.6, grow);
    return (
      <Canvas>
        <Under x={540} y={640} r={1000}><circle cx={540} cy={640} r={400 + 5 * Math.sin(f / 8)} fill={PALE} opacity={0.6} /><Bubbles n={12} /></Under>
        <g transform={`translate(${lerp(540, 520, m)} ${lerp(2100, 1640, m) + t2}) scale(2.85)`}><Woman up={0.35} hands={[[60, -190], [-50, -190]]} /></g>
        <g transform={`translate(${lerp(1400, 850, s)} ${1680 + t3}) scale(${-sc} ${sc})`}><Girl color={TEAL} eye={PALE} hands={[[60, -190], [-50, -186]]} sway={t3} /></g>
        <g transform={`translate(${lerp(90, 225, p(0, 14))} ${1690 + t1}) scale(2)`}><Coated hands={[[66, -190], [-66, -190]]} sway={t1} /></g>
        <linearGradient id="fade" x1={0} y1={0} x2={0} y2={1}><stop offset="0" stopColor={INK} stopOpacity={0} /><stop offset="1" stopColor={INK} /></linearGradient>
        <rect y={1060} width={1080} height={210} fill="url(#fade)" /><rect y={1269} width={1080} height={660} fill={INK} />
      </Canvas>
    );
  }
  const wy = 740;
  const lit = p(cue("magic") - 5, 14), won = p(cue("won") - 6, 34), took = p(cue("took") - 6, 40);
  const ix = 500, iy = lerp(1235, wy - 24, won), my = lerp(wy + 165, 1235, took);
  const lx = 150 + 74 + 72, ly = wy - 24 - 212 - 166;
  return (
    <Canvas>
      <Sheet x={lx} y={ly} /><Defs />
      <defs><linearGradient id="deep" x1={0} y1={0} x2={0} y2={1}><stop offset="0" stopColor="#5AA88C" /><stop offset="0.5" stopColor="#2C7564" /><stop offset="1" stopColor="#0B2A28" /></linearGradient></defs>
      <rect y={wy} width={1080} height={1200} fill="url(#deep)" />
      {/* the lamp's beam finds the girl */}
      <path d={`M${lx} ${ly} L${ix - 130} 1260 H${ix + 150} Z`} fill={PALE} opacity={0.42 * lit} />
      <circle cx={lx} cy={ly} r={(250 + 8 * Math.sin(f / 2.3)) * lit} fill="url(#lamp)" />
      <rect width={1080} height={1920} fill="url(#weave)" />
      <clipPath id="sea"><rect y={wy + 20} width={1080} height={600} /></clipPath>
      <g clipPath="url(#sea)"><Bubbles n={22} /></g>
      <g transform={`translate(${ix} ${iy}) rotate(${(1 - won) * 10 + 4 * Math.sin(f / 9) * (1 - won)})`}><Coated hands={[[lerp(104, 70, won), lerp(-385, -190, won)], [lerp(-104, -66, won), lerp(-385, -190, won)]]} stride={lerp(14, 5, won)} sway={lerp(-30, 0, won)} /></g>
      <g transform={`translate(850 ${my}) scale(-1.05 1.05) rotate(${took * 5})`}><Woman up={0.3 + 0.7 * took} hands={[[lerp(80, 62, took), lerp(-270, -450, took) + hand], [lerp(-44, -56, took), lerp(-190, -440, took)]]} /></g>
      {/* the water in front of her */}
      <path d={`M${-300 + ((f * 2) % 300)} ${wy + 6} ${Array.from({ length: 6 }, () => "q75 -24 150 0 t150 0").join(" ")} V1920 H-400 Z`} fill="#3F8F79" opacity={0.3} />
      <path d={`M0 ${wy} H1080`} stroke={PALE} strokeWidth={5} opacity={0.8} />
      {[0, 1].map((i) => <ellipse key={i} cx={850} cy={wy + 6} rx={70 + i * 50 + 130 * took} ry={9 + 12 * took} fill="none" stroke={PALE} strokeWidth={5} opacity={took > 0 ? 1 - took * 0.8 : 0.3} />)}
      <rect x={-60} y={wy - 26} width={680} height={28} fill={INK} /><path d={`M10 ${wy - 12} H600`} stroke={GLOW} strokeWidth={4} strokeDasharray="58 16" strokeLinecap="round" />
      {[60, 330, 590].map((x) => <rect key={x} x={x} y={wy} width={20} height={90} fill={INK} />)}
      <g transform={`translate(150 ${wy - 24})`}><g transform={`translate(74 -212) rotate(${arm})`}><Lamp lit={lit} /></g><Girl color={TEAL} eye={PALE} hands={[[74, -212], [-50, -186]]} sway={t1} /></g>
      <rect y={1268} width={1080} height={660} fill={INK} />
    </Canvas>
  );
};

const Nothing = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1190, s = 1.3, x = 290, gs = 1.45;
  const slump = p(cue("only") - 6, 22), yes = p(cue("Exactly,") - 4, 12), up = p(cue("weigh") - 8, 34);
  const hx = lerp(66, 104, yes), hy = lerp(-190, -250, yes) - 70 * up + useTremor(2, 3);
  const handX = x + hx * s, handY = y + hy * s;
  const bob = up * 12 * Math.sin(f / 10);
  const gx = lerp(640, 660, up), gy = y - 330 * up + bob, tilt = 9 * up + 3 * up * Math.sin(f / 13);
  // her hand, in the shadow's own space, so that they stay joined
  const a = (-tilt * Math.PI) / 180, dx = handX + 14 - gx, dy = handY - gy;
  const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
  const take = p(cue("Exactly,") + 2, 14);
  const held: [number, number] = [lerp(52, -rx / gs, take), lerp(-184, ry / gs, take)];
  return (
    <Canvas>
      <Under x={600} y={620} r={1020}><circle cx={600} cy={620} r={330} fill={PALE} opacity={0.25 + 0.4 * up} /><Bubbles n={14} speed={1.5 + up} /></Under>
      <Rope d={`M975 -60 Q${985 + 14 * Math.sin(f / 14)} 500 972 1120`} width={17} />
      <Ground y={y} />
      <g transform={`translate(880 ${y}) scale(-1.4 1.4)`}><Woman up={up} hands={[[lerp(50, 62, up), -196], [-66, -330 + useTremor(4, 4)]]} /></g>
      <g transform={`translate(${gx} ${gy}) rotate(${tilt}) scale(${-gs} ${gs})`}>
        <g transform={`rotate(${7 * slump * (1 - yes)})`}><Girl color={TEAL} eye={PALE} hands={[held, [-50, lerp(-186, -210, up)]]} stride={lerp(5, 15 + 7 * Math.sin(f / 7), up)} sway={-34 * up + useTremor(5, 5)} /></g>
      </g>
      {/* the floor it no longer touches */}
      <ellipse cx={650} cy={y + 2} rx={100} ry={11} fill="none" stroke={palette.accent} strokeWidth={6} strokeDasharray="18 13" opacity={up} />
      {up > 0 && [0, 1, 2].map((i) => <path key={i} d={`M${590 + i * 60} ${y - 40} V${y - 40 - 150 * up}`} stroke={PALE} strokeWidth={7} strokeLinecap="round" strokeDasharray="22 20" strokeDashoffset={f * 3} opacity={0.75 * up} />)}
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <g transform={`translate(-76 -196) scale(-1 1) rotate(${useTremor(3, 1.5)})`}><Lamp /></g>
        <Coated hands={[[hx, hy], [-76, -196]]} sway={useTremor(7, 5)} />
      </g>
    </Canvas>
  );
};

const LetGo = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const loose = [cue("One."), cue("Two."), cue("Three.")].map((c) => p(c - 3, 11));
  const drop = Math.max(0, f - cue("let") - 1) / 30;
  const fall = 1500 * drop * drop, free = p(cue("let") - 1, 10), reach = p(cue("fall.") + 9, 13);
  const px = 360, tremble = useTremor(2, 2) * (1 + 2 * (loose[0] + loose[1]) * (1 - free));
  const palm = { x: lerp(0, 395, reach), y: lerp(0, -150, reach) };
  return (
    <Canvas>
      <Under x={540} y={420} r={1080}><circle cx={440} cy={450} r={300} fill={PALE} opacity={0.4 * (1 - free)} /><Bubbles n={16} speed={2.4} /></Under>
      {/* the rope, and the hand that already has it */}
      <Rope d={`M815 -60 Q${822 + 8 * Math.sin(f / 12)} 600 812 1400`} width={34} />
      <path d="M1200 1200 Q1060 1090 900 1010" stroke={INK} strokeWidth={130} fill="none" />
      <path d="M1000 1110 L1076 985" stroke={GLOW} strokeWidth={9} strokeDasharray="20 12" strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => { const d = `M900 ${915 + i * 50} Q800 ${890 + i * 50} 748 ${928 + i * 50}`; return <g key={i} fill="none" strokeLinecap="round"><path d={d} stroke={LEAF} strokeWidth={58} /><path d={d} stroke={INK} strokeWidth={49} /></g>; })}
      {/* the arm and palm, behind the pole */}
      <g transform={`translate(${palm.x + tremble} ${palm.y})`}>
        <path d={`M${-120 - palm.x} ${1230 - palm.y} Q60 1080 230 905`} stroke={INK} strokeWidth={132} fill="none" />
        <path d="M200 880 Q250 790 330 800 Q400 830 390 930 Q350 1010 250 990 Z" fill={INK} stroke={INK} strokeWidth={34} strokeLinejoin="round" />
        {reach < 0.1 && <path d="M86 1010 L166 1100" stroke={GLOW} strokeWidth={9} strokeDasharray="20 12" strokeLinecap="round" />}
      </g>
      {/* the lamp */}
      <g transform={`translate(${px + tremble} ${900 + fall}) rotate(${-26 * free * Math.min(1, drop * 1.4)})`} fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 330 V-620 H170 V-560" strokeWidth={26} />
        <path d="M104 -560 H236 L266 -504 V-290 L236 -240 H104 L74 -290 V-504 Z" fill="#2C7564" strokeWidth={24} />
        <path d="M110 -560 Q170 -624 230 -560 Z M90 -256 H250 V-222 H90 Z" fill={INK} /><path d="M170 -256 V-330" strokeWidth={14} />
        <path d="M130 -500 V-310 M210 -500 V-310" stroke={LEAF} strokeWidth={5} />
      </g>
      {/* the fingers, over the pole: one lets go on each count */}
      <g transform={`translate(${palm.x + tremble} ${palm.y})`}>
        {[0, 1, 2].map((i) => {
          const o = loose[i] * (1 - reach), y = 806 + i * 62;
          const d = `M${300} ${y + 16} Q${lerp(400, 420, o)} ${lerp(y - 26, y - 20, o)} ${lerp(446, 540, o)} ${lerp(y + 24, y - 70 + i * 34, o)}`;
          return <g key={i} fill="none" strokeLinecap="round"><path d={d} stroke={LEAF} strokeWidth={66} /><path d={d} stroke={INK} strokeWidth={56} /></g>;
        })}
      </g>
      <rect y={1268} width={1080} height={660} fill={INK} /><path d="M20 1294 H1060" stroke={LEAF} strokeWidth={5} strokeDasharray="60 16" strokeLinecap="round" />
    </Canvas>
  );
};

const GIRL_EDGE = "M-28 -302 L-12 -306 V-317 A50 50 0 1 1 16 -317 V-306 L28 -302 L24 -220 L52 -104 Q0 -88 -52 -104 L-24 -220 Z M-16 -96 V0 M16 -96 V0";

const Pull = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1010, edge = 300;
  const ask = p(cue("Whose") - 5, 14), love = p(cue("love,") - 6, 18), pull = p(cue("pulled.") - 10, 14);
  const talk = f > cue("Someone") - 3 && f < cue("love,") + 8;
  const tug = pull * Math.sin(f / 3.2);
  const raise = lerp(-8, 10, ask) + pull * 14 + tug * 9 + useTremor(1, 2);
  const a = (raise * Math.PI) / 180, ms = 1.3, mx = 520 + pull * 22;
  const raw = { x: mx + ms * (-34 - 118 * Math.cos(a) - 12 * Math.sin(a)), y: y + ms * (-246 - 118 * Math.sin(a) + 12 * Math.cos(a)) };
  const lean = ((pull * 7 + tug * 3) * Math.PI) / 180;
  const hand = { x: mx + (raw.x - mx) * Math.cos(lean) - (raw.y - y) * Math.sin(lean), y: y + (raw.x - mx) * Math.sin(lean) + (raw.y - y) * Math.cos(lean) };
  const past = p(cue("forgotten") - 4, 16);
  return (
    <Canvas>
      <Sheet x={560} y={560} /><Defs />
      <rect width={1080} height={1920} fill="url(#weave)" />
      {/* the people she cannot remember, as holes in the picture */}
      <defs><filter id="hole" x="-30%" y="-20%" width="160%" height="140%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius={5} result="fat" /><feFlood floodColor="#7A3618" /><feComposite in2="fat" operator="in" result="edge" />
        <feFlood floodColor="#FFF0C8" /><feComposite in2="SourceAlpha" operator="in" result="gap" /><feMerge><feMergeNode in="edge" /><feMergeNode in="gap" /></feMerge>
      </filter></defs>
      {[<Woman up={0.2} hands={[[70, -200], [-46, -188]]} />, <Coated hands={[[70, -190], [-66, -188]]} />, <g transform="scale(-1 1)"><Girl hands={[[60, -190], [-50, -186]]} /></g>].map((who, i) => (
        <g key={i} transform={`translate(${[290, 540, 790][i]} ${468 + useTremor(i, 4)}) scale(${0.58 + 0.04 * love})`} opacity={Math.max(past * (0.5 - 0.25 * ask), love)}><g filter="url(#hole)">{who}</g></g>
      ))}
      <rect y={1110} width={1080} height={900} fill="#0F3A36" />
      {[0, 1].map((i) => <path key={i} d={`M${-400 + ((f * (i ? -1.5 : 2)) % 300 + 300) % 300} ${1116 + i * 62} ${Array.from({ length: 6 }, () => "q75 -30 150 0 t150 0").join(" ")} V1920 H-500 Z`} fill={i ? "#0B2A28" : "#1D5A50"} />)}
      <Rope d={`M${edge - 20} 1340 V${y + 30} Q${edge - 20} ${y - 30} ${hand.x} ${hand.y} Q${hand.x + 120} ${hand.y + 190} ${mx - 40} ${y - 12} q60 -34 130 0 t130 2`} width={17} slide={-f * 0.6 - pull * f * 5} />
      <rect x={edge} y={y} width={900} height={30} fill={INK} /><path d={`M${edge + 16} ${y + 15} H1070`} stroke={GLOW} strokeWidth={4} strokeDasharray="58 16" strokeLinecap="round" />
      {[edge + 10, 660, 1000].map((x) => <rect key={x} x={x} y={y + 30} width={22} height={260} fill={INK} />)}
      <g transform={`translate(${mx} ${y}) rotate(${pull * 7 + tug * 3}) scale(${ms})`}><Maren raise={raise} /></g>
      <Bosun x={890} y={y} scale={1.05} flip neck={(talk ? -6 : 5) + useTremor(6, 2)} beak={talk ? 8 + 8 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
      <rect y={1290} width={1080} height={640} fill={INK} />
    </Canvas>
  );
};

const WhoIsLeft = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const wy = 640, dy = 610;
  const glow = p(cue("glow.") - 12, 34), lit = p(cue("somebody") - 5, 20), who = p(cue("who") - 4, 16);
  const sub = [..."Subscribe"].map((_, i) => p(cue("Subscribe,") - 4 + i * 2, 10));
  const pulse = 1 + 0.03 * Math.sin(f / 2.6);
  const lx = 612, ly = 1020;
  const rise = [cue("Up"), cue("they"), cue("All")].map((c, i) => p(c - 2 + i * 3, 26));
  const out = (i: number) => lerp(1060 + i * 40, dy, rise[i]);
  const arms = (i: number, lo: [number, number], far: number): [number, number][] => [[lerp(98, lo[0], rise[i]), lerp(-390, lo[1], rise[i])], [lerp(-98, far, rise[i]), lerp(-380, -188, rise[i])]];
  return (
    <Canvas>
      <Sheet x={600} y={430} /><Defs />
      <defs>
        <radialGradient id="abyss" gradientUnits="userSpaceOnUse" cx={lx} cy={ly} r={900}><stop offset="0" stopColor="#FFF3C4" /><stop offset="0.3" stopColor="#F0B04E" /><stop offset="0.65" stopColor="#3F8F79" /><stop offset="1" stopColor="#0F3A36" /></radialGradient>
        <linearGradient id="deep" x1={0} y1={0} x2={0} y2={1}><stop offset="0" stopColor="#4C9C84" /><stop offset="0.6" stopColor="#14534C" /></linearGradient>
      </defs>
      <rect y={wy} width={1080} height={1300} fill="url(#deep)" /><rect y={wy} width={1080} height={1300} fill="url(#abyss)" opacity={glow} />
      {Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + (i - 5) * 0.27 + 0.02 * Math.sin(f / 15 + i); return <path key={i} d={`M${lx} ${ly} L${lx + Math.cos(a - 0.04) * 900} ${Math.max(wy, ly + Math.sin(a - 0.04) * 900)} L${lx + Math.cos(a + 0.04) * 900} ${Math.max(wy, ly + Math.sin(a + 0.04) * 900)} Z`} fill={PALE} opacity={0.14 * glow} />; })}
      <rect width={1080} height={1920} fill="url(#weave)" />
      {/* home, one at a time, up through the water and behind the planks */}
      <g transform={`translate(470 ${out(0)}) scale(0.84)`}><Woman up={0.2} hands={arms(0, [70, -200], -46)} /></g>
      <g transform={`translate(630 ${out(1)}) scale(0.74)`}><Coated hands={arms(1, [70, -190], -66)} sway={useTremor(7, 5)} /></g>
      <g transform={`translate(800 ${out(2)}) scale(-0.84 0.84)`}><Girl color={TEAL} eye={PALE} hands={arms(2, [60, -190], -50)} sway={useTremor(5, 5)} /></g>
      <Rope d={`M414 ${dy - 200} Q440 ${out(0) - 130} 476 ${out(0) - 176} Q560 ${(out(0) + out(1)) / 2 - 90} 632 ${out(1) - 140} Q720 ${(out(1) + out(2)) / 2 - 70} 800 ${out(2) - 180}`} width={10} />
      <path d={`M0 ${wy} H1080`} stroke={PALE} strokeWidth={5} opacity={0.85} />
      {[470, 630, 800].map((x, i) => [0, 1].map((k) => <ellipse key={`${i}${k}`} cx={x} cy={wy + 8} rx={40 + k * 40 + 90 * rise[i]} ry={7 + 8 * rise[i]} fill="none" stroke={PALE} strokeWidth={5} opacity={rise[i] > 0 ? 1 - rise[i] : 0} />))}
      <rect x={-60} y={dy} width={1000} height={28} fill={INK} /><path d={`M10 ${dy + 14} H920`} stroke={GLOW} strokeWidth={4} strokeDasharray="58 16" strokeLinecap="round" />
      {[40, 380, 900].map((x) => <rect key={x} x={x} y={dy + 28} width={18} height={56} fill={INK} />)}
      <g transform={`translate(305 ${dy}) scale(-0.84 0.84)`}><Maren raise={lerp(-30, 24, rise[2]) + useTremor(1, 3)} /></g>
      <Bosun x={88} y={dy} scale={0.64} neck={useTremor(6, 3) + 10 * glow} turnKey={f * 9} />
      {/* the sea floor, and somebody who is not drawn */}
      <path d="M-20 1262 Q260 1236 540 1252 T1100 1246 V1940 H-20 Z" fill={INK} />
      <circle cx={lx} cy={ly} r={(170 + 60 * lit) * pulse * glow} fill="url(#lamp)" />
      <g transform="translate(540 1186)" opacity={0.2 + 0.8 * lit}><Lamp lit={glow} /></g>
      <g transform="translate(470 1256) scale(0.74)" opacity={lit}>
        <path d={GIRL_EDGE} fill="#FFFBE6" fillOpacity={0.5 + 0.3 * who} stroke={INK} strokeWidth={9 + 2 * who * Math.sin(f / 4)} strokeDasharray="19 15" strokeLinecap="round" strokeLinejoin="round" strokeDashoffset={f * 0.6} />
        <path d="M22 -284 Q50 -210 94 -96" fill="none" stroke={INK} strokeWidth={9} strokeDasharray="19 15" strokeLinecap="round" strokeDashoffset={f * 0.6} />
        <text x={2} y={-334} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={84} fill={INK} opacity={who}>?</text>
      </g>
      <text x={540} y={850} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={186} letterSpacing="-0.02em" fill={palette.accent} stroke={INK} strokeWidth={20} paintOrder="stroke">
        {[..."Subscribe"].map((c, i) => <tspan key={i} opacity={sub[i]}>{c}</tspan>)}
      </text>
    </Canvas>
  );
};

export const scenes = [OnlyTwo, Instead, Nothing, LetGo, Pull, WhoIsLeft];
