import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";
import { Ila, Sheet } from "../../cast";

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

/** The coat by itself, hung from the collar at 0, 0. Sleeves hang, or lift by `lift` degrees. */
const Coat = ({ lift = 0 }: { lift?: number }) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    {[1, -1].map((s) => (
      <g key={s} transform={`scale(${s} 1) translate(32 18) rotate(${-lift})`}>
        <path d="M0 0 L40 124" stroke={INK} strokeWidth={42} fill="none" />
        <path d="M22 116 L60 104" stroke={GLOW} strokeWidth={5} fill="none" />
      </g>
    ))}
    <path d="M-36 6 Q0 -14 36 6 L88 224 Q0 250 -88 224 Z" fill={INK} stroke={GLOW} strokeWidth={2} />
    <path d="M-50 -2 L0 34 L50 -2 L32 -22 H-32 Z" fill={INK} stroke={GLOW} strokeWidth={2} />
    <path d="M-72 204 Q0 226 72 204 M0 44 V216 M-48 130 h26 M22 130 h26" stroke={GLOW} strokeWidth={5} fill="none" strokeDasharray="15 9" />
    {[64, 104, 144].map((y) => <circle key={y} cx={12} cy={y} r={5} fill={GLOW} />)}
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

/** The lamp on its pole, from the hand that holds it. Its flame is at 72, -168. */
const Lamp = () => (
  <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-14 116 L30 -230 h42 v20" strokeWidth={9} />
    <path d="M52 -210 h40 l8 14 v56 l-8 12 h-40 l-8 -12 v-56 Z" fill="#FFF3C4" strokeWidth={8} />
    <ellipse cx={72} cy={-166} rx={11} ry={20} fill={palette.accent} stroke="none" />
  </g>
);

/** A great moon behind a mother, and a daughter on each side of her. */
const Twice = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1180;
  const two = p(cue("Twice.") - 6, 18), real = p(cue("only") - 4, 20);
  const look = two * (1 - p(cue("One") - 3, 14)) ;
  const s = 1.22;
  return (
    <Canvas>
      <Under y={690}>
        <circle cx={540} cy={690} r={445 + 4 * Math.sin(f / 9)} fill={PALE} />
        <path d="M330 520 q70 -80 150 -10 q-40 90 -150 10 Z M600 420 q100 -50 170 40 q-80 70 -170 -40 Z M260 800 q50 -40 90 10 q-40 50 -90 -10 Z" fill="#F0C98A" />
        <Bubbles />
      </Under>
      <Ground y={y} />
      <Ila x={lerp(150, 200, p(0, 20))} y={y} scale={s * 0.9} arm={-4 + useTremor(3, 2)} stride={6 * (1 - p(0, 20)) + 5} glow={0.45} />
      <g transform={`translate(${lerp(1400, 880, two)} ${y})`}>
        <g opacity={1 - real}><Ila x={0} y={0} scale={s} flip arm={-4 + useTremor(3, 2)} stride={5 + 9 * (1 - two)} glow={0} /></g>
        <g opacity={real} transform={`scale(${-s * 1.04} ${s * 1.04})`}><Girl color={TEAL} eye={PALE} hands={[[86, -262 + useTremor(6, 4)], [-50, -186]]} sway={useTremor(5, 5)} /></g>
      </g>
      <g transform={`translate(540 ${y}) scale(${look > 0.5 ? 1.75 : -1.75} 1.75) rotate(${useTremor(1, 0.8)})`}>
        <Woman up={0.2} hands={[[92, -236 + useTremor(4, 5)], [-lerp(40, 92, two), lerp(-190, -236, two)]]} />
      </g>
    </Canvas>
  );
};

const MARKS = [0.64, 0.76, 0.88, 1, 1.12, 1.24, 1.36, 1.48, 1.6];
/** The doorpost where a family marks how tall its children are. */
const GrewUp = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1180;
  const stole = cue("stole");
  const up = Math.pow(Math.min(1, Math.max(0, (f - stole + 4) / 30)), 2);
  const rise = p(cue("stayed") - 4, 20), grow = p(cue("behind,") + 4, 46);
  const size = lerp(0.7, 1.72, grow);
  return (
    <Canvas>
      <Under x={600} y={760} r={1000}>
        {/* a round window on the sea */}
        <circle cx={800} cy={470} r={170} fill={PALE} stroke={INK} strokeWidth={22} />
        <path d="M800 300 V640 M630 470 H970" stroke={INK} strokeWidth={12} />
        <g transform={`translate(${((f * 2.4) % 460) + 570} 520)`} clipPath="none"><path d="M-34 0 Q0 -24 30 0 Q0 24 -34 0 Z M-30 0 L-54 -16 V16 Z" fill={TEAL} opacity={f * 2.4 % 460 > 100 && f * 2.4 % 460 < 360 ? 1 : 0} /></g>
      </Under>
      <Ground y={y} />
      <rect x={150} y={230} width={74} height={y - 230} fill={INK} />
      <rect x={110} y={200} width={154} height={46} rx={8} fill={INK} />
      <path d={`M187 270 V${y - 20}`} stroke={GLOW} strokeWidth={4} strokeDasharray="6 18" strokeLinecap="round" />
      {MARKS.map((m, i) => {
        const on = i === 0 ? 1 : Math.min(1, Math.max(0, (size - m + 0.03) * 16));
        return <g key={m} opacity={on}><path d={`M${170} ${y - 414 * m} H${i === 0 || i === 8 ? 330 : 290}`} stroke={i === 0 ? GLOW : PALE} strokeWidth={9} strokeLinecap="round" /></g>;
      })}
      {/* The shadow: on the floor first, then on its feet. */}
      <g transform={`translate(520 ${y + 4}) matrix(1 0 ${lerp(-1.5, 0, rise)} ${lerp(0.1, 1, rise)} 0 0) scale(${size})`}>
        <Girl color={TEAL} eye={rise > 0.7 ? PALE : undefined} hands={[[56, -190 + useTremor(2, 6)], [-50, -186]]} sway={useTremor(5, 5)} />
      </g>
      {/* The sea takes the girl. */}
      <g transform={`translate(${520 + 50 * Math.sin(up * 7)} ${y - up * 1500}) rotate(${up * 24}) scale(0.7)`}>
        <Girl hands={[[lerp(56, 84, up), lerp(-190, -250, up)], [lerp(-50, -84, up), lerp(-186, -250, up)]]} stride={5 + 16 * up} sway={-50 * up} />
      </g>
      {f > stole - 6 && Array.from({ length: 16 }, (_, i) => {
        const t = Math.max(0, f - stole + 6 - i * 0.8);
        return <circle key={i} cx={520 + (random(`u${i}`) - 0.5) * 260} cy={y - 30 - t * (14 + (i % 4) * 5)} r={10 + (i % 4) * 8} fill="none" stroke={PALE} strokeWidth={6} opacity={t > 0 ? 1 : 0} />;
      })}
    </Canvas>
  );
};

const CoatScene = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1190, gs = 1.15, ss = 1.6, cs = 1.55;
  const big = p(cue("far") - 4, 14);
  const fit = cue("fitted");
  const t = p(fit - 16, 18);
  const on = p(fit, 12);
  const gx = 215, sx = 830;
  const cx = lerp(gx, sx, t), cy = lerp(y - 302 * gs, y - 302 * ss, t) - 220 * Math.sin(Math.PI * t);
  const point = p(cue("coat,") - 6, 14);
  return (
    <Canvas>
      <Under y={720}><Bubbles n={12} /></Under>
      <g transform={`translate(528 ${y - 10}) scale(${t > 0.5 ? 1.62 : -1.62} 1.62)`}>
        <Woman up={0.1} hands={[[lerp(50, 104, point), lerp(-200, -270, point) + useTremor(2, 5)], [-40, -190]]} />
      </g>
      <Ground y={y} />
      <g transform={`translate(${sx} ${y}) scale(${-ss} ${ss})`}>
        <Girl color={TEAL} eye={PALE} hands={[[lerp(50, 88, on), lerp(-190, -176, on)], [lerp(-46, -88, on), lerp(-186, -176, on)]]} sway={useTremor(5, 4)} />
      </g>
      <g transform={`translate(${gx} ${y}) scale(${gs})`}><Girl hands={[[62, -180], [-62, -180]]} sway={useTremor(7, 4)} /></g>
      <g transform={`translate(${cx} ${cy}) rotate(${26 * Math.sin(Math.PI * t) + useTremor(3, 0.8)}) scale(${cs})`}><Coat lift={34 * Math.sin(Math.PI * t) + big * (1 - t) * 6 * Math.sin(f / 4)} /></g>
      {/* the head goes back over the collar */}
      <g opacity={t < 0.02 ? 1 : 0}><circle cx={gx + 3} cy={y - 364 * gs} r={50 * gs} fill={INK} /></g>
      {/* how much room is left inside it */}
      <g opacity={big * (1 - p(fit - 18, 8))} stroke={palette.accent} strokeWidth={8} strokeDasharray="18 14" strokeLinecap="round" fill="none">
        <g transform={`translate(${gx} ${y}) scale(${gs})`} strokeWidth={6}><path d="M-28 -302 L-24 -220 L-52 -104 Q0 -88 52 -104 L24 -220 L28 -302" /></g>
      </g>
      {on > 0 && on < 1 && Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2, r = 250 + 110 * on;
        return <path key={i} d={`M${sx + Math.cos(a) * r * 0.75} ${800 + Math.sin(a) * r} l${Math.cos(a) * 36} ${Math.sin(a) * 36}`} stroke={palette.accent} strokeWidth={10} strokeLinecap="round" opacity={1 - on} />;
      })}
    </Canvas>
  );
};

const Burn = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1190, s = 1.22, x = 170;
  const bright = p(cue("bright") - 5, 18), one = p(cue("One.") - 3, 12), two = p(cue("Two.") - 3, 12);
  const power = 0.25 + 0.3 * bright + 0.22 * one + 0.23 * two;
  const arm = lerp(18, -2, bright) + useTremor(3, 1.6), turn = (arm * Math.PI) / 180;
  const hand = { x: lerp(74, 90, bright), y: lerp(-200, -250, bright) };
  const lx = x + (hand.x + 72 * Math.cos(turn) + 168 * Math.sin(turn)) * s, ly = y + (hand.y + 72 * Math.sin(turn) - 168 * Math.cos(turn)) * s;
  const shake = (one + two) * 3 * Math.sin(f / 1.4);
  const gone = 0.18 * bright + 0.24 * one + 0.26 * two;
  return (
    <Canvas>
      <Under x={lx} y={ly} r={820 + 700 * power} />
      <g opacity={power}>
        {Array.from({ length: 18 }, (_, i) => {
          const a = (i / 18) * Math.PI * 2 + f / 160, r = 190 + 760 * power, w = 0.055;
          return <path key={i} d={`M${lx} ${ly} L${lx + Math.cos(a - w) * r} ${ly + Math.sin(a - w) * r} L${lx + Math.cos(a + w) * r} ${ly + Math.sin(a + w) * r} Z`} fill={PALE} opacity={0.5} />;
        })}
      </g>
      <circle cx={lx} cy={ly} r={200 + 420 * power + 9 * Math.sin(f / 2.3)} fill="url(#lamp)" />
      <Ground y={y} />
      <g transform={`translate(905 ${y}) scale(-1.62 1.62)`}><Woman up={0.1} hands={[[88, -176], [-44, -186]]} /></g>
      {/* The shadow wears away from the side the light is on. */}
      <defs>
        <linearGradient id="wear" gradientUnits="userSpaceOnUse" x1={490} y1={0} x2={800} y2={0}>
          <stop offset={Math.max(0, gone - 0.1)} stopColor="#fff" stopOpacity={0.12 + 0.88 * (1 - Math.min(1, gone * 2.4))} /><stop offset={Math.min(1, gone + 0.3)} stopColor="#fff" />
        </linearGradient>
        <mask id="worn" maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}><rect width={1080} height={1920} fill="url(#wear)" /></mask>
      </defs>
      <g mask="url(#worn)">
        <g transform={`translate(${650 + shake} ${y}) scale(-1.5 1.5) rotate(${-3 * bright})`}>
          <Girl color={TEAL} eye={PALE} hands={[[lerp(50, 76, bright), lerp(-190, -372, bright)], [-84, -182]]} sway={20 * power + useTremor(4, 5)} />
        </g>
      </g>
      {/* The coat is real, so the light leaves it alone. */}
      <g transform={`translate(${650 + shake} ${y}) scale(-1.5 1.5) rotate(${-3 * bright}) translate(0 -300)`}><Coat lift={lerp(0, 10, bright)} /></g>
      {Array.from({ length: 22 }, (_, i) => {
        const t = ((f * 1.6 + i * 9) % 70) / 70;
        return <rect key={i} x={540 + random(`a${i}`) * 130 + t * 300} y={560 + random(`b${i}`) * 560 - t * 90} width={18 - 9 * t} height={18 - 9 * t} transform={`rotate(${f * 3 + i * 40} ${540 + random(`a${i}`) * 130 + t * 300} ${560 + random(`b${i}`) * 560 - t * 90})`} fill={TEAL} opacity={bright * (1 - t)} />;
      })}
      <g transform={`translate(${x} ${y}) scale(${s})`}><g transform={`translate(${hand.x} ${hand.y}) rotate(${arm})`}><Lamp /></g><Girl hands={[[hand.x, hand.y], [-50, -186]]} sway={useTremor(7, 4)} /></g>
    </Canvas>
  );
};

const Hands = ({ squeeze }: { squeeze: number }) => {
  const cuts = { stroke: LEAF, strokeWidth: 5, fill: "none" } as const;
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* the shadow's arm, from the right */}
      <path d="M1180 560 Q900 640 690 760" stroke={TEAL} strokeWidth={118} fill="none" />
      <path d="M730 690 Q600 690 470 760 Q420 800 470 850 Q590 910 720 840 Z" fill={TEAL} stroke={TEAL} strokeWidth={36} />
      {/* the mother's arm, from the left */}
      <path d="M-100 560 Q180 640 400 770" stroke={INK} strokeWidth={130} fill="none" />
      <path d="M-100 520 Q120 580 290 660 L214 800 Q60 730 -100 690 Z" fill={INK} />
      <path d="M286 668 L214 798" {...cuts} strokeWidth={9} strokeDasharray="20 12" />
      <path d="M370 720 Q450 680 530 712 Q560 780 530 880 Q440 910 360 830 Z" fill={INK} stroke={INK} strokeWidth={40} />
      {[0, 1, 2, 3].map((i) => {
        const y = 704 + i * 52;
        const d = `M510 ${y} Q${610 + squeeze * 8} ${y - 22 + squeeze * 4} ${[676, 696, 690, 660][i] - squeeze * 10} ${y + 24}`;
        return <g key={i} fill="none"><path d={d} stroke="#8CCBAA" strokeWidth={56} /><path d={d} stroke={INK} strokeWidth={47} /></g>;
      })}
      {/* the shadow's thumb over the top */}
      <path d="M690 690 Q600 640 500 668" stroke="#8CCBAA" strokeWidth={59} fill="none" /><path d="M694 692 Q600 640 500 668" stroke={TEAL} strokeWidth={50} fill="none" />
    </g>
  );
};

const BlowOut = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const grip2 = useTremor(2, 1.6), plait = useTremor(3, 8), flame = useTremor(5, 4);
  const cut = cue("And") - 3;
  const blow = cue("blew"), out = p(cue("out") - 4, 8), puff = p(blow - 2, 12);
  if (f < cut) {
    const grip = p(cue("tightly") - 4, 12);
    return (
      <Canvas>
        <Under x={560} y={760} r={lerp(820, 980, grip)}>
          <circle cx={560} cy={760} r={380 + 20 * grip + 5 * Math.sin(f / 4)} fill={PALE} opacity={0.75} />
        </Under>
        <g transform={`translate(540 780) scale(${1 + f * 0.0016}) rotate(${grip2}) translate(-540 -780)`}><Hands squeeze={grip * (1 + 0.4 * Math.sin(f / 7))} /></g>
        <rect y={1270} width={1080} height={700} fill={INK} /><path d="M20 1296 H1060" stroke={LEAF} strokeWidth={5} strokeDasharray="60 16" strokeLinecap="round" />
      </Canvas>
    );
  }
  const lx = 800, ly = 690;
  const bend = puff * (1 - out);
  return (
    <Canvas>
      <Sheet x={lx} y={ly} /><Defs />
      <circle cx={lx} cy={ly} r={(520 + 14 * Math.sin(f / 2.2)) * (1 - out)} fill="url(#lamp)" />
      <rect width={1080} height={1920} fill="url(#weave)" />
      <rect width={1080} height={1920} fill="#061C1B" opacity={0.86 * out} />
      {/* Ila, close */}
      <g transform={`rotate(${puff * 3} 300 1200)`} fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <path d="M90 2100 L120 1020 Q150 930 290 930 Q420 930 450 1020 L520 2100 Z" stroke="none" /><path d="M285 850 V980" strokeWidth={100} /><path d="M150 1030 Q10 1200 30 1500 M420 1030 Q560 1200 480 1400" strokeWidth={80} fill="none" />
        <circle cx={290} cy={660} r={210} stroke="none" />
        <path d="M470 600 L566 684 L474 712 Z" stroke="none" />
        <ellipse cx={484} cy={760} rx={lerp(20, 34, puff)} ry={22} stroke="none" />
        <path d={`M110 570 Q-20 630 -30 ${850 + plait}`} fill="none" strokeWidth={78} />
        <path d="M-66 810 h70 M-66 850 h70" stroke={GLOW} strokeWidth={6} />
        <path d="M372 648 q26 -24 54 -2" stroke={f < blow - 2 ? GLOW : PALE} strokeWidth={9} fill="none" />
      </g>
      {/* her breath */}
      {[0, 1, 2].map((i) => <path key={i} d={`M540 ${744 + i * 24} q${60} ${-16 + i * 12} ${130 + i * 10} ${-22 + i * 6}`} fill="none" stroke={PALE} strokeWidth={9} strokeLinecap="round" strokeDasharray="60 200" strokeDashoffset={60 - puff * 190} opacity={puff * (1 - p(cue("out") + 2, 12))} />)}
      {/* the lamp */}
      <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <path d="M960 2000 V330 H800 V470" strokeWidth={24} />
        <path d="M710 470 H890 L926 540 V830 L890 890 H710 L674 830 V540 Z" strokeWidth={24} />
        <path d="M716 470 Q800 390 884 470 Z M700 868 H900 V910 H700 Z" fill={INK} />
        <path d="M800 870 V800" strokeWidth={16} />
      </g>
      <g transform={`translate(${lx} 806) skewX(${-34 * bend + flame}) scale(${1 - out} ${(1 - out) * (1 - 0.25 * bend)})`}>
        <path d="M0 0 C-66 -40 -40 -120 0 -190 C40 -120 66 -40 0 0 Z" fill={palette.accent} /><path d="M0 -8 C-32 -36 -20 -76 0 -112 C20 -76 32 -36 0 -8 Z" fill="#FFFBE6" />
      </g>
      {out > 0 && <path d={`M800 790 q${-40} -60 0 -120 t0 -120 t0 -120`} fill="none" stroke={PALE} strokeWidth={10} strokeLinecap="round" pathLength={100} strokeDasharray={`${100 * p(cue("out"), 26)} 200`} opacity={0.7} />}
    </Canvas>
  );
};

const Dark = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const y = 1200, s = 1.72;
  const same = p(cue("same.") - 6, 16), lean = p(cue("whispered.") - 6, 18);
  const letter = p(cue("letter") - 6, 20), never = p(cue("Never") - 5, 12);
  const up = letter, drift = useTremor(7, 1.2);
  const figure = (flip: boolean, n: number) => (
    <g transform={`translate(${flip ? lerp(790, 805, lean) : lerp(290, 275, lean)} ${y}) scale(${flip ? -s : s} ${s}) rotate(${(flip ? 5 : 0) * lean})`}>
      <g filter="url(#rim)"><Girl color="#041413" hands={[[lerp(70, 92, lean), lerp(-196, -226, lean) + useTremor(n, 3)], [-50, -186]]} sway={useTremor(n + 3, 4)} /></g>
    </g>
  );
  return (
    <Canvas>
      <Sheet /><Defs />
      <defs>
        <radialGradient id="night" gradientUnits="userSpaceOnUse" cx={540} cy={760} r={900}><stop offset="0" stopColor="#14534C" /><stop offset="1" stopColor="#041413" /></radialGradient>
        <filter id="rim" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius={3.4} result="fat" /><feFlood floodColor={LEAF} floodOpacity={0.45 + 0.55 * same} /><feComposite in2="fat" operator="in" result="edge" />
          <feMerge><feMergeNode in="edge" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width={1080} height={1920} fill="url(#night)" /><rect width={1080} height={1920} fill="url(#weave)" />
      <Bubbles n={14} color="#3F8F79" speed={1.3} />
      <Ground y={y} line="#3F8F79" />
      {figure(false, 1)}{figure(true, 1)}
      <g transform={`translate(560 ${y - 54}) rotate(6) scale(0.95 0.24)`}><Coat lift={38} /></g>
      {/* a whisper, crossing from one to the other */}
      {[0, 1, 2].map((i) => { const t = ((f + i * 12) % 36) / 36; return <path key={i} d={`M${655 - t * 200} ${560 - 22 - 16 * t} q${-22 - 14 * t} ${24 + 14 * t} 0 ${48 + 28 * t}`} fill="none" stroke={PALE} strokeWidth={8} strokeLinecap="round" opacity={lean * (1 - t) * (1 - letter)} />; })}
      {letter > 0 && (
        <g transform={`translate(540 ${lerp(1120, 500, up)}) rotate(${lerp(-24, -3, up) + drift}) scale(${lerp(0.15, 1, up)})`}>
          <circle r={430} fill="url(#lamp)" opacity={0.35} />
          <path d="M-270 -200 L-90 -212 L60 -202 L270 -210 L262 -40 L274 120 L268 208 L70 200 L-110 210 L-272 202 L-264 20 Z" fill={PALE} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          <path d="M-268 0 H266" stroke="#D9B77C" strokeWidth={5} />
          {never > 0 ? (
            <g fontFamily={FONT} fontWeight={800} textAnchor="middle" fill={INK} opacity={never}>
              <text y={-60} fontSize={84}>Never light</text><text y={84} fontSize={84}>the lamp.</text><text x={130} y={172} fontSize={70} fill="#B4441A">Ila</text>
            </g>
          ) : <path d="M-210 -130 H190 M-210 -74 H120 M-210 60 H200 M-210 116 H60" stroke="#7A3618" strokeWidth={12} strokeDasharray="70 18" strokeLinecap="round" />}
        </g>
      )}
    </Canvas>
  );
};

const Exchange = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const you = p(cue("you.") - 6, 18), what = p(cue("what") - 5, 16), ex = p(cue("exchange?") - 4, 14);
  const sub = [..."Subscribe"].map((_, i) => p(cue("Subscribe,") - 4 + i * 2, 10));
  const tilt = lerp(lerp(0, -13, you), 0, ex) + useTremor(2, 0.7);
  const a = (tilt * Math.PI) / 180, bx = 540, by = 650, arm = 320;
  const L = { x: bx - arm * Math.cos(a), y: by - arm * Math.sin(a) }, R = { x: bx + arm * Math.cos(a), y: by + arm * Math.sin(a) };
  const pan = (at: { x: number; y: number }, inside: ReactNode) => (
    <g transform={`translate(${at.x} ${at.y})`} strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 0 L-140 410 M0 0 L140 410" stroke={INK} strokeWidth={7} fill="none" />
      <circle r={15} fill={GLOW} stroke={INK} strokeWidth={8} />
      {inside}
      <path d="M-160 408 H160 Q140 476 0 480 Q-140 476 -160 408 Z" fill={INK} /><path d="M-118 436 Q0 462 118 436" stroke={GLOW} strokeWidth={6} strokeDasharray="22 12" fill="none" />
    </g>
  );
  return (
    <Canvas>
      <Sheet x={540} y={700} /><Defs />
      <rect width={1080} height={1920} fill="url(#weave)" />
      {/* the sea, far back */}
      {[0, 1].map((i) => <path key={i} d={`M${-400 + ((f * (i ? -1.4 : 1.8)) % 300)} ${1120 + i * 54} ${Array.from({ length: 6 }, () => "q75 -34 150 0 t150 0").join(" ")} V1920 H-400 Z`} fill={i ? "#2A100A" : "#7A3618"} />)}
      <rect y={1235} width={1080} height={700} fill={INK} />
      <path d="M524 640 H556 L566 1180 Q640 1190 660 1240 H420 Q440 1190 514 1180 Z" fill={INK} />
      <path d="M540 700 V1160" stroke={GLOW} strokeWidth={5} strokeDasharray="6 20" strokeLinecap="round" />
      {pan(L, <>
        <circle cy={250} r={lerp(60, 210, you) + 6 * Math.sin(f / 2.4)} fill="url(#lamp)" />
        <g transform={`translate(0 408) scale(${0.3 + 0.38 * you})`} opacity={0.35 + 0.65 * you}><Girl hands={[[62, -190], [-56, -186]]} sway={useTremor(4, 6)} /></g>
      </>)}
      {pan(R, <>
        <g opacity={what} transform={`translate(0 262) scale(${0.7 + 0.3 * ex + 0.03 * Math.sin(f / 6)})`}>
          <circle r={104} fill={palette.accent} opacity={0.25 * ex} />
          <circle r={104} fill="none" stroke={INK} strokeWidth={9} strokeDasharray="22 17" strokeLinecap="round" transform={`rotate(${f * 0.6})`} />
          <text y={52} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={150} fill={INK}>?</text>
        </g>
      </>)}
      <g transform={`rotate(${tilt} ${bx} ${by})`}>
        <path d={`M${bx - arm} ${by} Q${bx - 150} ${by - 40} ${bx} ${by - 26} Q${bx + 150} ${by - 40} ${bx + arm} ${by} Q${bx + 150} ${by + 2} ${bx} ${by + 24} Q${bx - 150} ${by + 2} ${bx - arm} ${by} Z`} fill={INK} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <path d={`M${bx} ${by - 20} l-16 -66 h32 Z`} fill={INK} />
      </g>
      <circle cx={bx} cy={by} r={20} fill={GLOW} stroke={INK} strokeWidth={8} />
      <text x={540} y={430} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={190} letterSpacing="-0.02em" fill={palette.accent} stroke={INK} strokeWidth={18} paintOrder="stroke">
        {[..."Subscribe"].map((c, i) => <tspan key={i} opacity={sub[i]}>{c}</tspan>)}
      </text>
    </Canvas>
  );
};

export const scenes = [Twice, GrewUp, CoatScene, Burn, BlowOut, Dark, Exchange];
