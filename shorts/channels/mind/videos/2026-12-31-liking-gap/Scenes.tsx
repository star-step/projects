import type { ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import script from "./script.json";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

const PAPER = "#F8FCFF", TINT = "#A3C8E3", G = 1262;
const { ink, accent, muted } = script.palette; // from the script, because src/current imports this file
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type P = [number, number];
type Mouth = "smile" | "grin" | "flat" | "oh" | "worry";
const pen = { stroke: ink, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Ease between two frames. */
const useRamp = () => {
  const f = useCurrentFrame();
  return (a: number, b: number) => {
    const t = interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return t * t * (3 - 2 * t);
  };
};

/** Frame at which a word is said for the nth time (from 0) in this scene. */
const useNth = () => {
  const { words } = useTiming();
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return (word: string, n: number) => words.filter((w) => plain(w.text) === word)[n].frame;
};

const HEART = "M0 38 C-62 -4 -46 -48 -20 -46 C-8 -45 -2 -36 0 -28 C2 -36 8 -45 20 -46 C46 -48 62 -4 0 38 Z";
const Heart = ({ x, y, s, r = 0, fill = accent }: { x: number; y: number; s: number; r?: number; fill?: string }) =>
  s > 0.01 ? <path d={HEART} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} fill={fill} {...pen} strokeWidth={8 / Math.max(s, 0.4)} /> : null;

/** A person of one line weight. Feet at (x, y); `sit` bends the knees over a seat. Hands are given as points. */
const Person = ({ id, x, y, h, dir = 1, sit = false, l, r, mouth = "smile", tilt = 0, look = 0, squash = 0 }: {
  id: string; x: number; y: number; h: number; dir?: 1 | -1; sit?: boolean; l?: P; r?: P; mouth?: Mouth; tilt?: number; look?: number; squash?: number;
}) => {
  const f = useCurrentFrame(), sway = Math.sin(f / 13 + random(id) * 6) * 0.006 * h, R = 0.125 * h, w = 9 * Math.sqrt(h / 400);
  const hip = y - (sit ? 0.3 : 0.42 - squash * 0.12) * h, neck = hip - (0.33 - squash * 0.05) * h + sway, sh = neck + 0.06 * h;
  const arm = ([hx, hy]: P, s: number) => `M${x} ${sh} Q${(x + hx) / 2 + s * 0.04 * h} ${Math.max(sh, hy) + 0.05 * h} ${hx} ${hy}`;
  const lips = { smile: "M4 14 Q20 33 36 11", grin: "M2 10 Q20 46 38 8 Z", flat: "M8 20 H32", oh: "M20 12 q9 0 9 10 q0 10 -9 10 q-9 0 -9 -10 q0 -10 9 -10 Z", worry: "M4 25 Q12 13 20 21 Q28 29 36 18" }[mouth];
  const blink = (f + Math.floor(random(id + "b") * 80)) % 88 < 4;
  return (
    <g {...pen} strokeWidth={w} fill="none">
      {sit ? [0, 0.05].map((d) => <path key={d} d={`M${x} ${hip} C${x + dir * 0.32 * h} ${hip - 0.02 * h} ${x + dir * (0.2 + d) * h} ${hip + 0.12 * h} ${x + dir * (0.2 + d * 2) * h} ${y}`} />)
        : [-1, 1].map((s) => <path key={s} d={`M${x} ${hip} Q${x + s * (0.05 + squash * 0.14) * h} ${(hip + y) / 2} ${x + s * 0.08 * h} ${y}`} />)}
      <path d={`M${x} ${hip} Q${x - dir * 0.025 * h} ${(hip + neck) / 2} ${x} ${neck}`} />
      <path d={arm(l ?? [x - 0.11 * h, sh + 0.32 * h], -1)} /><path d={arm(r ?? [x + 0.11 * h, sh + 0.32 * h], 1)} />
      <g transform={`translate(${x} ${neck}) rotate(${tilt}) translate(0 ${-R}) scale(${(dir * R) / 50} ${R / 50})`} strokeWidth={(w * 50) / R}>
        <circle r={50} fill={PAPER} />
        {[4, 30].map((e) => blink ? <path key={e} d={`M${e - 5} -8 h10`} strokeWidth={6} /> : <circle key={e} cx={e + look} cy={-8} r={5.5} fill={ink} stroke="none" />)}
        <path d={lips} strokeWidth={6} fill={mouth === "grin" || mouth === "oh" ? ink : "none"} />
      </g>
    </g>
  );
};

const T = ({ x, y, size, p = 1, color = ink, weight = 800, at = "start", children }: {
  x: number; y: number; size: number; p?: number; color?: string; weight?: 500 | 800; at?: "start" | "middle" | "end"; children: ReactNode;
}) => <text x={x} y={y + (1 - p) * 24} fontSize={size} fontWeight={weight} fill={color} opacity={p} textAnchor={at} letterSpacing={size > 90 ? -3 : 0}>{children}</text>;

const Floor = ({ y = G }: { y?: number }) => <path d={`M70 ${y} H1010`} stroke={muted} strokeWidth={6} strokeLinecap="round" />;

/** A thought: bubble plus two small trailing dots towards the head. */
const Thought = ({ x, y, r, to }: { x: number; y: number; r: number; to: P }) => {
  const dx = to[0] - x, dy = to[1] - y, d = Math.hypot(dx, dy), at = (k: number): P => [x + (dx / d) * k, y + (dy / d) * k];
  return (
    <g {...pen} strokeWidth={8} fill={PAPER}>
      <circle cx={x} cy={y} r={r} />
      {[[r + 27, 14], [r + 56, 8]].map(([k, q]) => <circle key={k} cx={at(k)[0]} cy={at(k)[1]} r={q} strokeWidth={7} />)}
    </g>
  );
};

/** Two people meet; the liking one feels, and the liking the other guesses. */
const Meet = () => {
  const f = useCurrentFrame(), cue = useCue(), nth = useNth(), p = useProgress(), ramp = useRamp();
  const big = p(cue("more") - 5, 12), small = p(nth("you", 2) - 4, 10), wave = Math.sin(f / 3.5) * 20;
  const beat = 1 + Math.max(0, Math.sin(f / 5)) * 0.05, worry = ramp(cue("than"), cue("think."));
  return (
    <Canvas>
      <T x={540} y={270} size={76} at="middle" p={p(-14)}>How much they like you</T>
      <Floor />
      <Thought x={745} y={548} r={mix(130, 190, big)} to={[765, 880]} />
      <Heart x={745} y={553} s={mix(1.3, 2.7, big) * beat} />
      <Thought x={275} y={640} r={118} to={[300, 890]} />
      <Heart x={275} y={645} s={mix(1.3, 0.75, small)} r={small * -8} />
      <Person id="you" x={300} y={G} h={430} mouth={worry > 0.5 ? "worry" : "smile"} tilt={worry * -7} r={[418, mix(985, 1090, worry) + wave * (1 - worry)]} />
      <Person id="new" x={765} y={G} h={450} dir={-1} mouth="grin" l={[648, 960 - wave]} />
      <T x={275} y={480} size={52} at="middle" p={small}>your guess</T>
      <T x={745} y={335} size={50} at="middle" p={big} color={accent}>what they feel</T>
    </Canvas>
  );
};

const Cup = ({ x, y }: { x: number; y: number }) => {
  const f = useCurrentFrame();
  return (
    <g {...pen} strokeWidth={7} fill={PAPER} transform={`translate(${x} ${y})`}>
      <path d="M20 -34 q24 0 16 17 q-6 9 -20 7" fill="none" /><path d="M-22 -40 H22 Q22 0 0 0 Q-22 0 -22 -40 Z" />
      <path d={`M0 -58 q${Math.sin(f / 7) * 12} -16 0 -32`} fill="none" stroke={muted} strokeWidth={6} />
    </g>
  );
};

/** Two on stools at a small table. `talk` picks whose turn it is. */
const Table = ({ y, k = 1, moods = ["smile", "smile"], turn, x = 540 }: { y: number; k?: number; moods?: [Mouth, Mouth]; turn: number; x?: number }) => {
  const f = useCurrentFrame(), g = Math.sin(f / 4) * 14, a = turn === 0, b = turn === 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <g {...pen} strokeWidth={10} fill={PAPER}>
        <path d="M-300 0 L-285 -128 M-215 0 L-230 -128 M300 0 L285 -128 M215 0 L230 -128" />
        <rect x={-312} y={-142} width={110} height={20} rx={10} /><rect x={202} y={-142} width={110} height={20} rx={10} />
        <path d="M0 -190 V0 M-55 0 H55" /><rect x={-130} y={-206} width={260} height={20} rx={10} />
      </g>
      <Cup x={-62} y={-210} /><Cup x={56} y={-210} />
      <Person id="ta" x={-262} y={0} h={460} sit mouth={a && f % 10 < 5 ? "oh" : moods[0]} r={[a ? -120 : -142, a ? -320 + g : -212]} tilt={b ? Math.sin(f / 5) * 5 : 0} />
      <Person id="tb" x={262} y={0} h={460} sit dir={-1} mouth={b && f % 10 < 5 ? "oh" : moods[1]} l={[b ? 120 : 142, b ? -320 - g : -212]} tilt={a ? Math.sin(f / 5) * 5 : 0} />
    </g>
  );
};

const Bubble = ({ x, y, dir, p }: { x: number; y: number; dir: 1 | -1; p: number }) => (
  <g transform={`translate(${x} ${y}) scale(${dir * p} ${p})`} {...pen} strokeWidth={8} fill={PAPER}>
    <path d="M-120 -62 H120 Q150 -62 150 -30 V20 Q150 52 120 52 H-50 L-96 96 L-92 52 H-120 Q-150 52 -150 20 V-30 Q-150 -62 -120 -62 Z" />
    <path d="M-105 -18 q18 -20 36 0 t36 0 t36 0 t36 0 t36 0 M-105 20 q18 -20 36 0 t36 0 t36 0" fill="none" stroke={muted} strokeWidth={7} />
  </g>
);

const Questions = () => {
  const f = useCurrentFrame(), cue = useCue(), nth = useNth(), p = useProgress(), ramp = useRamp();
  const asked = cue("asked"), q1 = p(nth("how", 0) - 5, 12), q2 = p(nth("how", 1) - 5, 12);
  const clock = ramp(0, cue("talk.") + 6), out = 1 - p(cue("then") - 4, 10), turn = f < cue("then") ? Math.floor(f / 24) % 2 : -1;
  const card = (y: number, k: number, text: string, flip: boolean) => (
    <g opacity={k} transform={`translate(${(1 - k) * (flip ? 90 : -90)} 0)`}>
      <rect x={90} y={y} width={900} height={225} rx={26} fill={PAPER} {...pen} strokeWidth={9} />
      <T x={540} y={y + 86} size={64} at="middle">{text}</T>
      <g {...pen} strokeWidth={8} fill={PAPER}>
        <circle cx={330} cy={y + 160} r={32} /><circle cx={750} cy={y + 160} r={32} />
        <path d={flip ? `M705 ${y + 160} H380 m24 -20 l-24 20 l24 20` : `M375 ${y + 160} H700 m-24 -20 l24 20 l-24 20`} fill="none" />
      </g>
      <T x={280} y={y + 176} size={44} at="end">me</T><T x={800} y={y + 176} size={44}>them</T>
      <Heart x={flip ? mix(690, 440, (f % 40) / 40) : mix(390, 640, (f % 40) / 40)} y={y + 162} s={0.6} />
    </g>
  );
  return (
    <Canvas>
      <g opacity={out}>
        <circle cx={540} cy={350} r={120} fill={PAPER} {...pen} strokeWidth={10} />
        {clock > 0 && <path d={`M540 350 V250 A100 100 0 ${clock > 0.5 ? 1 : 0} 1 ${540 + 100 * Math.sin(clock * 6.27)} ${350 - 100 * Math.cos(clock * 6.27)} Z`} fill={TINT} />}
        <path d={`M540 350 L${540 + 88 * Math.sin(clock * 6.27)} ${350 - 88 * Math.cos(clock * 6.27)}`} {...pen} strokeWidth={10} />
        <T x={540} y={550} size={72} at="middle" p={p(cue("five") - 5)}>5 minutes</T>
      </g>
      {turn >= 0 && <Bubble x={turn ? 760 : 320} y={690} dir={turn ? -1 : 1} p={p(Math.floor(f / 24) * 24, 6)} />}
      <T x={540} y={270} size={76} at="middle" p={p(asked - 4) * (1 - out)}>Two questions</T>
      {q1 > 0 && card(325, q1, "How much do I like them?", false)}
      {q2 > 0 && card(580, q2, "How much do they like me?", true)}
      <Floor /><Table y={G} k={0.96} turn={turn} moods={f > asked ? ["flat", "flat"] : ["smile", "smile"]} />
    </Canvas>
  );
};

/** Two heart-shaped glasses, filled to the liking and to the guess. */
const Gap = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const shy = ramp(cue("shyer") - 2, cue("wider") + 8), low = ramp(cue("guessed") - 6, cue("low.") + 2), name = p(cue("liking") - 5, 12);
  const bottom = 758, S = 4.5, cy = 587, real = mix(700, 470, ramp(-4, 20)), guess = mix(mix(758, 580, low), 672, shy);
  const glass = (cx: number, level: number, id: string) => (
    <g>
      <clipPath id={id}><path d={HEART} transform={`translate(${cx} ${cy}) scale(${S})`} /></clipPath>
      <path d={HEART} transform={`translate(${cx} ${cy}) scale(${S})`} fill={PAPER} />
      <g clipPath={`url(#${id})`}><path d={`M${cx - 260} ${level} q65 ${Math.sin(f / 8) * 16} 130 0 t130 0 t130 0 t130 0 V${bottom + 40} H${cx - 260} Z`} fill={accent} /></g>
      <path d={HEART} transform={`translate(${cx} ${cy}) scale(${S})`} fill="none" {...pen} strokeWidth={10 / S} />
    </g>
  );
  return (
    <Canvas>
      <T x={280} y={262} size={58} at="middle" p={p(-14)}>how much</T><T x={280} y={326} size={58} at="middle" p={p(-14)}>they were liked</T>
      <T x={800} y={326} size={58} at="middle" p={p(cue("guessed") - 6)}>their guess</T>
      {glass(280, real, "h1")}{glass(800, guess, "h2")}
      <g opacity={name} {...pen} stroke={ink} strokeWidth={8} fill="none">
        <path d={`M500 ${real} H580 M500 ${guess} H580`} /><path d={`M540 ${real + 14} V${guess - 14} m-14 -16 l14 16 l14 -16 M526 ${real + 30} l14 -16 l14 16`} />
      </g>
      <T x={540} y={850} size={84} at="middle" p={name}>the liking gap</T>
      <Floor />
      <Person id="liked" x={280} y={G} h={350} mouth="grin" r={name > 0 ? [mix(318, 372, name), mix(1120, 985, name) + Math.sin(f / 4) * 12 * name] : undefined} />
      <Person id="shy" x={800} y={G} h={350} dir={-1} mouth={shy > 0.3 ? "worry" : "flat"} squash={shy} tilt={shy * 14 + Math.sin(f / 2.5) * 2 * shy}
        l={shy > 0.05 ? [mix(760, 772, shy), mix(1115, 1075, shy)] : undefined} r={shy > 0.05 ? [mix(840, 828, shy), mix(1115, 1075, shy)] : undefined} />
      <T x={540} y={1190} size={42} at="middle" weight={500}>illustration</T>
    </Canvas>
  );
};

/** Trained viewers watch the recording. */
const Clues = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const seen = cue("could"), miss = p(cue("missed") - 5, 10), gone = 1 - p(cue("missed") - 14, 8), nod = Math.floor(f / 26) % 2;
  return (
    <Canvas>
      <T x={540} y={262} size={74} at="middle" p={p(-14) * gone}>The clues were there</T>
      <T x={540} y={262} size={74} at="middle" p={miss} color={accent}>The talkers missed it</T>
      <g {...pen} strokeWidth={12} fill="none"><path d="M430 845 L390 905 M650 845 L690 905" /><rect x={130} y={312} width={820} height={535} rx={34} fill={PAPER} /></g>
      <circle cx={888} cy={364} r={15} fill={accent} opacity={f % 30 < 18 ? 1 : 0.15} />
      <path d="M180 800 H900" stroke={TINT} strokeWidth={6} strokeLinecap="round" />
      <Table y={798} k={0.82} turn={miss > 0.2 ? -1 : nod} moods={miss > 0.2 ? ["worry", "worry"] : ["grin", "grin"]} />
      {miss > 0 && [326, 754].map((x) => <T key={x} x={x + (x < 540 ? 92 : -92)} y={480} size={110} at="middle" p={miss}>?</T>)}
      {f > seen - 4 && gone > 0 && Array.from({ length: 6 }, (_, i) => {
        const t = (((f - seen + 4) + i * 12) % 72) / 72, side = i % 2 ? 1 : -1;
        return f - seen + 4 > 60 - i * 12 || i > 2 ? <g key={i} opacity={gone * Math.sin(t * Math.PI)}><Heart x={540 + side * (45 + t * 20)} y={560 - t * 130} s={0.65} r={side * 12} /></g> : null;
      })}
      <Floor />
      {[275, 805].map((x, i) => {
        const d = i ? -1 : 1, write = Math.sin(f / 2.2 + i) * 9;
        return (
          <g key={x}>
            <Person id={`v${i}`} x={x} y={G} h={345} dir={d as 1 | -1} look={6} tilt={d * -10} mouth={f > seen ? "smile" : "flat"} l={i ? [x - 78, 1090] : [x + 40, 1120]} r={i ? [x - 40, 1120] : [x + 78, 1090]} />
            <g transform={`translate(${x + d * 86} 1080) rotate(${d * 8})`} {...pen} strokeWidth={7}>
              <rect x={-42} y={-56} width={84} height={108} rx={8} fill={PAPER} /><path d={`M-24 -28 H24 M-24 -4 H24 M-24 20 h${22 + write}`} stroke={muted} fill="none" />
              {f > seen && <Heart x={0} y={-2} s={0.62 * p(seen, 10)} />}
            </g>
          </g>
        );
      })}
      <T x={540} y={1090} size={48} at="middle" p={p(cue("Trained") - 4)}>trained</T><T x={540} y={1144} size={48} at="middle" p={p(cue("viewers") - 4)}>viewers</T>
    </Canvas>
  );
};

/** One dot a person, 1,800 of them, and a sign with the commonest mistake. */
const Pooled = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const n = Math.round(1800 * ramp(-6, cue("1,800") + 6)), sign = p(cue("common") - 6, 14), low = p(cue("guessing") - 5, 10);
  const rows = Array.from({ length: 30 }, (_, r) => Array.from({ length: Math.max(0, Math.min(60, n - r * 60)) }, (_, c) => {
    const x = 78 + c * 15.65, y = 520 + r * 15.65 + Math.sin(f / 9 + c / 5 + r / 3) * 2.4;
    return `M${x.toFixed(1)} ${y.toFixed(1)}h.01`;
  }).join(""));
  const sy = mix(1230, 850, sign), bob = Math.sin(f / 7) * 5;
  return (
    <Canvas>
      <T x={70} y={290} size={92} p={p(-14)}>2025</T>
      <T x={70} y={440} size={150} color={accent} p={p(cue("over") - 4)}>{n.toLocaleString("en-US")}{n === 1800 ? "+" : ""}</T>
      <T x={1010} y={385} size={52} at="end" p={p(cue("young") - 4)}>young</T><T x={1010} y={440} size={52} at="end" p={p(cue("adults.") - 4)}>adults</T>
      <rect x={70} y={512} width={940} height={470} rx={16} fill="none" stroke={TINT} strokeWidth={4} />
      {rows.map((d, r) => d && <path key={r} d={d} stroke={ink} strokeWidth={10.5} strokeLinecap="round" />)}
      <T x={1010} y={1036} size={42} at="end" weight={500} p={p(4) * (1 - sign)}>one dot, one person</T>
      <Floor />
      {sign > 0 && <g transform={`translate(0 ${bob})`}>
        <rect x={250} y={sy - 210} width={690} height={250} rx={24} fill={PAPER} {...pen} strokeWidth={10} opacity={sign} />
        <T x={290} y={sy - 128} size={50} weight={500} p={sign}>most common mistake</T>
        <T x={290} y={sy - 25} size={104} p={low} color={accent}>too low</T>
        <path d={`M850 ${sy - 100} v90 m-34 -34 l34 34 l34 -34`} fill="none" stroke={accent} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" opacity={low} />
      </g>}
      <Person id="holder" x={mix(170, 595, sign)} y={G} h={330} mouth={sign > 0.5 ? "smile" : "oh"} l={sign > 0 ? [mix(140, 490, sign), mix(1130, sy + 42 + bob, sign)] : undefined} r={sign > 0 ? [mix(210, 700, sign), mix(1130, sy + 42 + bob, sign)] : undefined} />
    </Canvas>
  );
};

/** Pairs build a tower; a gap opens between the ages of four and five. */
const Kids = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const four = p(cue("Four-year-olds") - 5, 12), five = p(cue("Five-year-olds") - 5, 12), open = ramp(cue("Five-year-olds") + 4, cue("did.") + 4);
  const blocks = 6 * ramp(2, cue("pairs.") + 8), beat = 1 + Math.sin(f / 6) * 0.03, wob = Math.sin(f / 9) * 1.2;
  return (
    <Canvas>
      <T x={540} y={280} size={110} at="middle" p={p(cue("241") - 4)} color={accent}>241 children</T>
      {four === 0 && <T x={540} y={280} size={90} at="middle" p={p(-14) * (1 - p(cue("241") - 8, 4))}>It starts early</T>}
      {[{ x: 290, k: four, name: "age 4", o: 0 }, { x: 790, k: five, name: "age 5", o: open }].map(({ x, k, name, o }) => k > 0 && (
        <g key={name} opacity={k} transform={`translate(0 ${(1 - k) * 40})`}>
          <rect x={x - 210} y={340} width={420} height={400} rx={28} fill={PAPER} {...pen} strokeWidth={9} />
          <T x={x} y={418} size={70} at="middle">{name}</T>
          <Heart x={x - 95} y={545} s={1.55 * beat} /><Heart x={x + 95} y={545} s={mix(1.55, 0.8, o) * beat} />
          <T x={x} y={702} size={60} at="middle" color={o > 0 ? accent : ink} p={name === "age 4" ? p(cue("no") - 4) : open}>{name === "age 4" ? "no gap" : "a gap"}</T>
        </g>
      ))}
      <Floor />
      <g transform={`rotate(${wob} 540 ${G})`}>
        {Array.from({ length: 6 }, (_, i) => {
          const k = Math.max(0, Math.min(1, blocks - i));
          return k > 0 && <rect key={i} x={540 - 55 + (i % 2 ? 8 : -6)} y={G - 62 * (i + 1) - (1 - k) * 60} width={110} height={58} rx={8} fill={[accent, TINT, PAPER][i % 3]} opacity={k} {...pen} strokeWidth={8} />;
        })}
      </g>
      {[330, 750].map((x, i) => {
        const d = i ? -1 : 1, turn = Math.floor(blocks) % 2 === i && blocks < 6, hop = blocks >= 6 ? Math.abs(Math.sin(f / 6 + i)) * 26 : 0, hy = turn ? G - 62 * blocks - 60 : 1140;
        const hand: P = blocks >= 6 ? [x + d * 72, 950 - hop] : [x + d * (turn ? 125 : 70), Math.max(hy, 960)];
        const other: P | undefined = blocks >= 6 ? [x - d * 72, 950 - hop] : undefined;
        return <Person key={x} id={`kid${i}`} x={x} y={G - hop} h={290} dir={d as 1 | -1} mouth={blocks >= 6 ? "grin" : "smile"} l={i ? hand : other} r={i ? other : hand} />;
      })}
      <T x={540} y={806} size={42} at="middle" weight={500} p={four}>illustration</T>
    </Canvas>
  );
};

/** Three judges; the harshest is you. Their cards turn over into the invitation. */
const Judges = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const show = p(cue("harshest") - 8, 14), you = p(cue("you.") - 5, 10), turn = ramp(cue("Subscribe,") - 6, cue("Subscribe,") + 8);
  const xs = [235, 540, 845], back = turn > 0.5, flat = Math.max(0.02, Math.abs(Math.cos(turn * Math.PI)));
  const w = mix(230, 304, turn), up = mix(1000, mix(615, 560, turn), show);
  return (
    <Canvas>
      <T x={540} y={280} size={84} at="middle" p={p(-14) * (1 - turn)}>After the chat</T>
      {xs.map((x, i) => {
        const me = i === 1, bob = mix(Math.sin(f / 6 + i * 2) * 7, Math.sin(f / 5) * 9, turn), cx = mix(x, 540 + (i - 1) * 304, turn), y = up + bob;
        return (
          <g key={x}>
            <Person id={`j${i}`} x={x} y={G - 6} h={450} dir={i === 2 ? -1 : 1} mouth={turn > 0.5 ? "grin" : me ? "worry" : "smile"} tilt={me ? (1 - turn) * Math.sin(f / 4) * 4 : 0}
              l={[mix(x - 60, cx - 78, show), mix(1060, y + 135, show)]} r={[mix(x + 60, cx + 78, show), mix(1060, y + 135, show)]} />
            {show > 0 && <g opacity={Math.min(1, show * 2)} transform={`translate(${cx} ${y}) scale(${flat} 1)`}>
              <rect x={-w / 2} y={-140} width={w} height={280} rx={mix(20, 6, turn)} fill={back ? accent : PAPER} {...pen} strokeWidth={9} />
              {!back && (me ? <g><Heart x={0} y={8} s={0.7} /></g> : <Heart x={0} y={8} s={2} />)}
            </g>}
          </g>
        );
      })}
      {back && <g opacity={p(cue("Subscribe,") + 5, 7)}><text x={540} y={up + 60 + Math.sin(f / 5) * 9} fontSize={180} fontWeight={800} fill={PAPER} textAnchor="middle" letterSpacing={-4}>Subscribe</text></g>}
      <g {...pen} strokeWidth={10}><path d={`M90 1130 H990 V${G} H90 Z`} fill={TINT} /><path d="M70 1130 H1010" strokeWidth={20} /></g>
      <T x={540} y={1222} size={76} at="middle" p={you}>you</T>
      {xs.filter((x) => x !== 540).map((x) => <T key={x} x={x} y={1218} size={52} at="middle" weight={500} p={show}>them</T>)}
    </Canvas>
  );
};

export const scenes = [Meet, Questions, Gap, Clues, Pooled, Kids, Judges];
