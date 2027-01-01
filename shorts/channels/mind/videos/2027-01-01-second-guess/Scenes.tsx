import type { ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import script from "./script.json";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const { ink, accent, muted } = script.palette; // from the script, because src/current imports this file
const CREAM = "#FBFCEB", LEAF = "#B9CC7C", G = 1250;
type P = [number, number];
type Mood = "happy" | "flat" | "oh" | "strain";
const pen = { stroke: ink, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const useRamp = () => {
  const f = useCurrentFrame();
  return (a: number, b: number) => {
    const t = interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return t * t * (3 - 2 * t);
  };
};

/** One pen line, feet at (x, y). `lean` slides the upper body; hands are points on the canvas. */
const Fig = ({ x, y, h, l, r, mood = "happy", lean = 0, face = 0, step = 0.08 }: {
  x: number; y: number; h: number; l?: P; r?: P; mood?: Mood; lean?: number; face?: number; step?: number;
}) => {
  const f = useCurrentFrame(), R = h * 0.13, w = Math.max(4, h * 0.022), hip: P = [x + lean * 0.35, y - h * 0.4];
  const neck: P = [x + lean, y - h * 0.74], sh: P = [x + lean * 0.93, y - h * 0.68], head: P = [neck[0] + lean * 0.12, neck[1] - R];
  const arm = (to: P, s: number) => `M${sh[0]} ${sh[1]} Q${(sh[0] + to[0]) / 2 + s * h * 0.05} ${(sh[1] + to[1]) / 2 + h * 0.07} ${to[0]} ${to[1]}`;
  const lips = { happy: "M-16 14 Q0 32 16 14", flat: "M-13 20 H13", oh: "M0 11 a8 10 0 1 0 .1 0 Z", strain: "M-16 24 L-8 15 L0 24 L8 15 L16 24" }[mood];
  const shut = (f + Math.floor(random(`${x}${h}`) * 90)) % 90 < 4;
  return (
    <g {...pen} strokeWidth={w}>
      {[-1, 1].map((s) => <path key={s} d={`M${hip[0]} ${hip[1]} Q${x + s * h * step * 0.9} ${y - h * 0.2} ${x + s * h * step} ${y}`} />)}
      <path d={`M${hip[0]} ${hip[1]} Q${x + lean * 0.5} ${y - h * 0.58} ${neck[0]} ${neck[1]}`} />
      <path d={arm(l ?? [x - h * 0.13, y - h * 0.38], -1)} /><path d={arm(r ?? [x + h * 0.13, y - h * 0.38], 1)} />
      <g transform={`translate(${head[0]} ${head[1]}) scale(${R / 50})`} strokeWidth={(w * 50) / R}>
        <circle r={50} fill={CREAM} />
        <g transform={`translate(${face * 12} 0)`}>
          {[-14, 14].map((e) => shut ? <path key={e} d={`M${e - 5} -8 h10`} strokeWidth={6} /> : <circle key={e} cx={e} cy={-8} r={5.5} fill={ink} stroke="none" />)}
          <path d={lips} strokeWidth={6} fill={mood === "oh" ? ink : "none"} />
        </g>
      </g>
    </g>
  );
};

const T = ({ x, y, size, p = 1, color = ink, weight = 800, at = "middle", children }: {
  x: number; y: number; size: number; p?: number; color?: string; weight?: 500 | 800; at?: "start" | "middle" | "end"; children: ReactNode;
}) => <text x={x} y={y + (1 - p) * 22} fontSize={size} fontWeight={weight} fill={color} opacity={p} textAnchor={at} letterSpacing={size > 90 ? -3 : 0}>{children}</text>;

const Ground = () => <path d={`M70 ${G} H1010`} stroke={muted} strokeWidth={6} strokeLinecap="round" />;

/** Two guesses land either side of the truth; the midpoint lands closer. */
const Rail = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const L = 620, truth = 540, a = 330, b = 860, mid = (a + b) / 2;
  const one = p(-6, 14), two = p(cue("worse") - 8, 16), m = ramp(cue("mix") - 2, cue("two,") + 6), won = p(cue("beat") - 4, 12);
  const pin = (x: number, k: number, n: string) => k > 0 && (
    <g transform={`translate(${x} ${L - (1 - k) * 220})`} opacity={k}>
      <path d="M0 0 C-14 -34 -62 -52 -62 -104 A62 62 0 0 1 62 -104 C62 -52 14 -34 0 0 Z" {...pen} strokeWidth={9} style={{ fill: CREAM }} />
      <T x={0} y={-80} size={70}>{n}</T>
    </g>
  );
  return (
    <Canvas>
      <T x={truth} y={280} size={64} p={p(-14)}>the right answer</T>
      <path d={`M${truth} 310 V${L + 34}`} {...pen} strokeWidth={9} strokeDasharray="4 22" />
      <path d={`M90 ${L} H990`} {...pen} strokeWidth={12} />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${90 + i * 90} ${L} v24`} {...pen} strokeWidth={7} />)}
      <g opacity={1 - m * 0.65}>{pin(a, one, "1")}{pin(b, two, "2")}</g>
      <path d={`M${truth} ${L + 70} H${mix(truth, a, one)}`} {...pen} strokeWidth={14} opacity={1 - m * 0.65} />
      <path d={`M${truth} ${L + 110} H${mix(truth, b, two)}`} {...pen} strokeWidth={14} opacity={two * (1 - m * 0.65)} />
      <T x={a - 24} y={L + 84} size={44} at="end" p={one}>miss</T><T x={b - 10} y={L + 172} size={44} at="end" p={two}>bigger miss</T>
      {m > 0 && <g>
        {[a, b].map((s) => <circle key={s} cx={mix(s, mid, m)} cy={L} r={28} fill={accent} />)}
        {won > 0 && <path d={`M${mid} ${L - 20} V${L - 150} l${84 + Math.sin(f / 4) * 8} 30 l-84 30`} {...pen} stroke={accent} strokeWidth={10} style={{ fill: accent }} opacity={won} />}
      </g>}
      <T x={540} y={L + 236} size={64} color={accent} p={p(cue("two,") - 2)}>halfway: closer</T>
      <Ground />
      <Fig x={540} y={G} h={315} mood={won > 0.5 ? "happy" : two > 0.4 ? "strain" : "flat"} face={two > 0.3 && m < 0.5 ? 1 : 0}
        l={[430, mix(1110, 1000, won) + Math.sin(f / 5) * 8]} r={[650, mix(mix(1110, 1035, two), 1000, won) - Math.sin(f / 5) * 8]} />
      <T x={1000} y={1215} size={40} at="end" weight={500}>illustration</T>
    </Canvas>
  );
};

const Ox = ({ x, y }: { x: number; y: number }) => {
  const f = useCurrentFrame(), nod = Math.sin(f / 14) * 3;
  return (
    <g transform={`translate(${x} ${y})`} {...pen} strokeWidth={10}>
      {[-170, -120, 95, 145].map((q) => <path key={q} d={`M${q} -120 L${q + 4} 0 h26 L${q + 38} -110`} style={{ fill: CREAM }} />)}
      <path d="M-215 -270 C-120 -300 30 -300 150 -315 C215 -320 235 -250 210 -180 C195 -110 90 -85 -40 -88 C-160 -85 -225 -110 -230 -190 Z" style={{ fill: CREAM }} />
      <path d={`M-222 -262 C-270 -240 -262 -170 ${-262 + Math.sin(f / 6) * 16} -110 m-9 2 l8 32 l12 -30`} />
      <path d="M-110 -285 C-70 -240 -100 -190 -50 -185 C0 -190 10 -240 20 -292 Z" style={{ fill: LEAF }} />
      <g transform={`rotate(${nod} 200 -260)`}>
        <path d="M205 -345 C175 -350 165 -400 195 -425 M285 -345 C315 -350 330 -400 300 -425" />
        <path d="M195 -325 L150 -312 L192 -292 M297 -325 L342 -312 L300 -292" style={{ fill: CREAM }} />
        <path d="M195 -345 C225 -362 265 -362 295 -345 C303 -290 290 -240 280 -210 C262 -185 228 -185 210 -210 C200 -240 187 -290 195 -345 Z" style={{ fill: CREAM }} />
        <circle cx={222} cy={-300} r={7} fill={ink} /><circle cx={268} cy={-300} r={7} fill={ink} /><path d="M232 -222 v6 M258 -222 v6" />
      </g>
    </g>
  );
};

const Fair = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const n = Math.round(787 * ramp(cue("787") - 8, cue("guessed") + 8)), t0 = cue("787") - 8, k = 0.72, real = p(cue("ox.") - 2, 20), mid = p(cue("middle") - 4, 20);
  return (
    <Canvas>
      <T x={70} y={282} size={80} at="start" p={p(-14)}>{f < cue("1906,") - 4 ? "At a fair" : "At a fair, 1906"}</T>
      {n > 0 && <T x={70} y={425} size={150} at="start" color={accent}>{n}</T>}
      <T x={350} y={425} size={62} at="start" p={p(cue("guessed") - 4)}>guesses</T>
      <Ox x={500} y={905} />
      <path d="M70 908 H1010" {...pen} stroke={muted} strokeWidth={6} />
      {f > t0 && Array.from({ length: 16 }, (_, i) => {
        const u = (f - t0 - i * 4) / 34;
        return u > 0 && u < 1 ? <rect key={i} x={-24} y={-15} width={48} height={30} rx={4} transform={`translate(${mix(1040, 330 + random(`t${i}`) * 260, u)} ${420 + random(`h${i}`) * 90 - Math.sin(u * 3.14) * 70 + u * 110}) rotate(${u * 300})`} fill={CREAM} stroke={ink} strokeWidth={5} opacity={Math.min(1, (1 - u) * 5)} /> : null;
      })}
      {[{ y: 985, v: 1198, q: real, c: LEAF, s: "the meat: 1,198 pounds" }, { y: 1130, v: 1207, q: mid, c: accent, s: "middle guess: 1,207 pounds" }].map(({ y, v, q, c, s }) => q > 0 && (
        <g key={y}><T x={70} y={y - 12} size={48} at="start" p={q}>{s}</T><rect x={70} y={y + 8} width={v * k * q} height={54} {...pen} strokeWidth={6} style={{ fill: c }} /></g>
      ))}
      <path d={`M${70 + 1198 * k} 980 V1205`} {...pen} strokeWidth={5} strokeDasharray="3 13" opacity={mid} />
      <T x={70} y={1256} size={50} at="start" color={accent} p={p(cue("percent") - 8)}>under 1% off</T>
    </Canvas>
  );
};

/** The misses pull against each other; the knot ends up near the middle. */
const Tug = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const hi = ramp(0, cue("high,")), lo = ramp(cue("others"), cue("low,") + 4), calm = ramp(cue("cancels") - 4, cue("out.") + 4);
  const d = hi * 110 - lo * 90 + Math.sin(f / 4) * 9 * (1 - calm), Y = 985;
  return (
    <Canvas>
      <T x={300} y={330} size={84} p={p(cue("low,") - 8)}>too low</T><T x={800} y={330} size={84} p={p(cue("high,") - 12)}>too high</T>
      <path d="M390 420 H170 m50 -44 l-50 44 l50 44" {...pen} strokeWidth={16} opacity={lo} /><path d="M690 420 H910 m-50 -44 l50 44 l-50 44" {...pen} strokeWidth={16} opacity={hi} />
      <path d={`M540 780 V${G}`} {...pen} strokeWidth={9} strokeDasharray="4 22" />
      <rect x={340} y={520} width={400} height={92} rx={18} {...pen} strokeWidth={8} style={{ fill: CREAM }} /><T x={540} y={584} size={52}>right answer</T>
      <Ground />
      <g transform={`translate(540 ${G}) scale(0.82) translate(-540 ${-G})`}>
      <path d={`M${95 + d * 0.5} ${Y + 6} Q${300 + d} ${Y - 4} ${540 + d} ${Y} T${985 + d * 0.5} ${Y + 6}`} {...pen} stroke={muted} strokeWidth={13} />
      {[135, 255, 375].map((x, i) => { const q = x + d * 0.5; return <Fig key={x} x={q} y={G} h={350 - i * 14} lean={mix(-20, -62, lo)} face={1} step={0.14} mood={lo > 0.1 && calm < 0.6 ? "strain" : "flat"} l={[q + 10, Y + 4]} r={[q + 62, Y]} />; })}
      {[705, 825, 945].map((x, i) => { const q = x + d * 0.5; return <Fig key={x} x={q} y={G} h={322 + i * 14} lean={mix(20, 62, hi)} face={-1} step={0.14} mood={calm < 0.6 ? "strain" : "flat"} l={[q - 62, Y]} r={[q - 10, Y + 4]} />; })}
      <path d={`M${540 + d} ${Y} m-26 -18 h52 v36 h-52 Z M${540 + d} ${Y + 18} v70 l-34 -20 M${540 + d} ${Y + 88} l34 -20`} {...pen} stroke={accent} strokeWidth={11} style={{ fill: accent }} />
      </g>
      <T x={540} y={740} size={66} color={accent} p={p(cue("cancels") - 4)}>part cancels out</T>
      <T x={1000} y={660} size={40} at="end" weight={500}>illustration</T>
    </Canvas>
  );
};

const Sheet = ({ x, y, r = 0, ticks }: { x: number; y: number; r?: number; ticks: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`} {...pen} strokeWidth={8}>
    <rect x={-150} y={-190} width={300} height={380} rx={14} style={{ fill: CREAM }} />
    <text x={0} y={-118} fontSize={58} fontWeight={800} fill={ink} stroke="none" textAnchor="middle">Quiz</text>
    {[0, 1, 2, 3].map((i) => <g key={i}><path d={`M-110 ${-60 + i * 62} h110`} stroke={muted} /><path d={`M30 ${-60 + i * 62} q18 -30 34 0 t36 0`} stroke={accent} strokeWidth={9} strokeDasharray="110" strokeDashoffset={110 * (1 - Math.max(0, Math.min(1, ticks - i)))} /></g>)}
  </g>
);

const Quiz = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const ticks = 4 * ramp(cue("inside"), cue("quiz,") + 8), s = cue("surprise:"), drop = p(s - 6, 14), shock = f > s - 2, pop = shock ? Math.max(0, 1 - (f - s) / 14) * 26 : 0;
  const second = 4 * ramp(cue("all") + 2, cue("again.") + 20), write = Math.sin(f / 2.3) * 10;
  return (
    <Canvas>
      <T x={70} y={300} size={130} at="start" p={p(-14)}>2008</T>
      <T x={1010} y={290} size={60} at="end" p={p(cue("one") - 4)}>one head,</T><T x={1010} y={356} size={60} at="end" color={accent} p={p(s - 4)}>two answers</T>
      <Ground />
      <Sheet x={mix(540, 265, drop)} y={600} r={mix(Math.sin(f / 20) * 2, -6, drop)} ticks={ticks} />
      {drop > 0 && <Sheet x={790} y={mix(200, 600, drop)} r={mix(20, 5, drop)} ticks={second} />}
      <T x={265} y={880} size={60} p={drop}>first</T><T x={790} y={880} size={60} p={drop} color={accent}>again!</T>
      <Fig x={540} y={G - pop} h={370} mood={shock ? (second > 0.3 ? "strain" : "oh") : "flat"} face={shock ? 0.6 : 0}
        l={shock ? [420, 975 - pop] : [450, 1060]} r={second > 0.3 ? [680 + write, 1000] : shock ? [660, 975 - pop] : [640 + write, 990]} />
      <g {...pen} strokeWidth={10}><path d={`M280 ${G} V1150 M800 ${G} V1150 M240 1145 H840`} /></g>
    </Canvas>
  );
};

/** The error, to scale: 6.5 percent of the bar falls off. Then 611 heads, one each. */
const Cut = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const W = 940, keep = W * 0.935, c = cue("cut"), saw = ramp(cue("averaging"), c + 4), fall = Math.max(0, f - c - 6), heads = Math.round(611 * ramp(cue("repeat") - 2, cue("people") + 4));
  const rows = Array.from({ length: 13 }, (_, r) => Math.max(0, Math.min(47, heads - r * 47)));
  const sy = mix(340, 480, saw) + (saw > 0 && saw < 1 ? Math.sin(f) * 12 : 0);
  return (
    <Canvas>
      <T x={70} y={285} size={72} at="start" p={p(-14)}>error, first answer</T>
      <rect x={70} y={350} width={keep} height={130} {...pen} strokeWidth={8} style={{ fill: LEAF }} />
      <g transform={`translate(0 ${Math.min(900, fall * fall * 1.1)}) rotate(${-fall * 2} 980 415)`} opacity={fall > 24 ? 0 : 1}><rect x={70 + keep} y={350} width={W - keep} height={130} {...pen} strokeWidth={8} style={{ fill: accent }} /></g>
      {fall === 0 && saw > 0 && <path d={`M${70 + keep} ${sy - 150} v140 l-12 -12 m12 -8 l-12 -12 m12 -8 l-12 -12 m12 -8 l-12 -12`} {...pen} strokeWidth={9} />}
      {fall > 0 && <rect x={70 + keep} y={350} width={W - keep} height={130} {...pen} stroke={accent} strokeWidth={5} strokeDasharray="4 12" />}
      <T x={1010} y={600} size={110} at="end" color={accent} p={p(cue("6") - 4)}>about 6% less</T>
      <T x={70} y={660} size={44} at="start" weight={500} p={p(cue("both"))}>averaging both answers</T>
      <Ground />
      {heads === 0 && <Fig x={540} y={G} h={430} mood={fall > 0 ? "happy" : "flat"} l={[410, (fall > 0 ? 850 : 1040) + Math.sin(f / 5) * 12]} r={[670, (fall > 0 ? 850 : 1000) - Math.sin(f / 5) * 12]} />}
      {heads > 0 && <g>
        <T x={70} y={800} size={120} at="start">{heads}</T><T x={310} y={800} size={60} at="start" p={p(cue("people") - 4)}>people, 2014</T>
        {rows.map((n, r) => Array.from({ length: n }, (_, i) => {
          const x = 80 + i * 20, y = 850 + r * 30 + Math.sin(f / 8 + i / 4) * 2;
          return <path key={`${r}-${i}`} d={`M${x} ${y} h.01 M${x} ${y + 3} v10 M${x - 4} ${y + 20} l4 -7 l4 7`} {...pen} strokeWidth={3} />;
        }))}
        {rows.map((n, r) => <path key={r} d={Array.from({ length: n }, (_, i) => `M${80 + i * 20} ${(850 + r * 30 + Math.sin(f / 8 + i / 4) * 2).toFixed(1)}h.01`).join("")} {...pen} stroke={f > cue("again.") ? accent : ink} strokeWidth={11} />)}
      </g>}
    </Canvas>
  );
};

const Pearls = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const full = ramp(0, cue("glass,") + 4), pile = ramp(cue("pile") - 6, cue("one") + 6), duo = p(cue("averaged,") - 2, 14), win = p(cue("beat") - 4, 14);
  const dots = Array.from({ length: 11 }, (_, r) => Array.from({ length: 4 + Math.floor(r * 0.62) }, (_, i) => ({ x: 540 + (i - (3 + Math.floor(r * 0.62)) / 2) * 30.5, y: 668 - r * 29, n: r / 11 + i * 0.006 }))).flat();
  const hop = Math.abs(Math.sin(f / 6)) * 12 * win, top = mix(1100, 1085, win);
  return (
    <Canvas>
      <T x={540} y={275} size={74} p={p(-14)}>How many pearls?</T>
      {dots.map((d, i) => { const k = Math.max(0, Math.min(1, (full * 1.15 - d.n) * 7)); return k > 0 && <circle key={i} cx={d.x} cy={d.y - (1 - k) * 40} r={14.5} fill={CREAM} stroke={ink} strokeWidth={5} opacity={k} />; })}
      <path d="M375 335 C385 520 430 690 540 700 C650 690 695 520 705 335 M540 700 V790 M460 796 H620" {...pen} strokeWidth={11} />
      <path d={`M735 ${390 + Math.sin(f / 6) * 8} l34 -14 M742 450 h36`} {...pen} strokeWidth={7} /><path d={`M345 ${390 - Math.sin(f / 6) * 8} l-34 -14 M338 450 h-36`} {...pen} strokeWidth={7} />
      <Ground />
      <path d={`M100 ${G} V${top} H500 V${G} Z`} {...pen} strokeWidth={9} style={{ fill: win > 0 ? accent : LEAF }} /><path d={`M580 ${G} V1100 H980 V${G} Z`} {...pen} strokeWidth={9} style={{ fill: LEAF }} />
      <T x={300} y={1200} size={52} color={win > 0 ? CREAM : ink} p={p(cue("one") - 4)}>one person</T><T x={780} y={1200} size={52} p={duo}>two people</T>
      <Fig x={200} y={top - hop} h={265} mood={win > 0.5 ? "happy" : "flat"} r={[285, top - 130 - hop]} l={[130, top - (win > 0.5 ? 240 : 100) - hop]} />
      {Array.from({ length: 14 }, (_, i) => { const k = Math.max(0, Math.min(1, pile * 14 - i)); return k > 0 && <rect key={i} x={305 + (i % 3) * 7} y={top - 20 - i * 15 - (1 - k) * 80} width={130} height={15} rx={3} {...pen} strokeWidth={4} style={{ fill: CREAM }} opacity={k} />; })}
      {duo > 0 && [690, 870].map((x, i) => <g key={x} opacity={duo}><Fig x={x} y={1100 + (1 - duo) * 30} h={265} face={i ? -0.7 : 0.7} mood={win > 0.5 ? "flat" : "happy"} l={i ? [x - 46, 975] : undefined} r={i ? undefined : [x + 46, 975]} /><rect x={i ? x - 84 : x + 20} y={935} width={62} height={42} rx={5} {...pen} strokeWidth={5} style={{ fill: CREAM }} /></g>)}
      <T x={1000} y={775} size={40} at="end" weight={500}>illustration</T>
    </Canvas>
  );
};

/** The head's lid opens, and the crowd inside lifts out the invitation. */
const Inside = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const open = ramp(2, cue("crowd,") + 2), sub = p(cue("Subscribe,") - 6, 16), up = mix(0, 1, sub), cy = 940;
  const crew = [{ x: 330, h: 250 }, { x: 435, h: 285 }, { x: 540, h: 260 }, { x: 645, h: 290 }, { x: 750, h: 250 }];
  return (
    <Canvas>
      <g opacity={1 - sub} transform={`translate(0 ${open * -235 + Math.sin(f / 7) * 5 * open}) rotate(${open * 5} 540 ${cy - 90})`}><path d={`M230 ${cy - 90} C245 ${cy - 330} 400 ${cy - 430} 540 ${cy - 430} C680 ${cy - 430} 835 ${cy - 330} 850 ${cy - 90} Z`} {...pen} strokeWidth={13} style={{ fill: CREAM }} /><T x={540} y={cy - 190} size={68} p={open}>not one answer</T></g>
      {crew.map(({ x, h }, i) => {
        const k = ramp(8 + i * 4, cue("crowd,") + 2 + i * 3), y = cy + 80 - k * 90 - Math.abs(Math.sin(f / 7 + i)) * 12 * k, hy = mix(y - h * (i % 2 ? 0.95 : 0.5), 622, up);
        return k > 0 && <Fig key={x} x={x} y={y} h={h} mood={i === 2 && !sub ? "oh" : "happy"} l={[x - 44, hy + Math.sin(f / 5 + i) * 8 * (1 - up)]} r={[x + 44, hy - Math.sin(f / 5 + i) * 8 * (1 - up)]} />;
      })}
      <path d={`M230 ${cy - 90} C215 ${cy + 120} 330 ${G + 10} 540 ${G + 10} C750 ${G + 10} 865 ${cy + 120} 850 ${cy - 90} Z`} {...pen} strokeWidth={13} style={{ fill: CREAM }} />
      {[430, 650].map((x) => f % 80 < 4 ? <path key={x} d={`M${x - 20} 1000 h40`} {...pen} strokeWidth={11} /> : <circle key={x} cx={x} cy={1000} r={19} fill={ink} />)}
      <path d={sub > 0.3 ? "M430 1105 Q540 1210 650 1105" : "M465 1130 H615"} {...pen} strokeWidth={12} />
      {sub > 0 && <g opacity={sub} transform={`translate(0 ${(1 - sub) * 160 + Math.sin(f / 7) * 5})`}>
        <path d="M110 380 H970 V620 H110 Z" {...pen} strokeWidth={11} style={{ fill: accent }} />
        <T x={540} y={554} size={158} color={CREAM}>Subscribe</T>
      </g>}
    </Canvas>
  );
};

export const scenes = [Rail, Fair, Tug, Quiz, Cut, Pearls, Inside];
