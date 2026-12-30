import type { CSSProperties, ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

const CARD = "#FFF6EF";
type P = [number, number];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Minutes and percent of learning time saved, as Ebbinghaus measured them. */
const DATA: P[] = [[1, 100], [20, 58.2], [60, 44.2], [528, 35.8], [1440, 33.7], [2880, 27.8], [8640, 25.4], [44640, 21.1]];
const saved = (min: number) =>
  interpolate(Math.log(Math.max(1, min)), DATA.map(([t]) => Math.log(t)), DATA.map(([, v]) => v), clamp);

/** Stick figure with its feet at (0, 0) of a frame placed at (x, y). Hands and feet are relative to it, in body heights. */
const Fig = ({ x, y, h, rot = 0, dir = 1, lean = 0, squat = 0, l = [-0.13, -0.4], r = [0.13, -0.4], fl = [-0.08, 0], fr = [0.08, 0], mouth = "smile", head = CARD, tone = palette.ink }: {
  x: number; y: number; h: number; rot?: number; dir?: 1 | -1; lean?: number; squat?: number; l?: P; r?: P; fl?: P; fr?: P;
  mouth?: "smile" | "oh" | "talk" | "flat"; head?: string; tone?: string;
}) => {
  const f = useCurrentFrame(), R = 0.12 * h;
  const hip: P = [0, (-0.42 + squat) * h], neck: P = [lean * h, (-0.74 + squat) * h + Math.sin(f / 10) * 0.005 * h];
  const sh: P = [neck[0] * 0.85, neck[1] + 0.06 * h];
  const limb = (a: P, b: P, bx: number, by: number) =>
    `M${a[0]} ${a[1]} Q${(a[0] + b[0] * h) / 2 + bx * h} ${(a[1] + b[1] * h) / 2 + by * h} ${b[0] * h} ${b[1] * h}`;
  const k = 6 * Math.sqrt(h / 400);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${dir} 1)`} stroke={tone} strokeWidth={9 * Math.sqrt(h / 400)} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={limb(hip, fl, 0.03 + squat * 0.5, 0)} /><path d={limb(hip, fr, 0.05 + squat * 0.5, 0)} />
      <path d={`M${hip[0]} ${hip[1]} Q${neck[0] * 0.3} ${(hip[1] + neck[1]) / 2} ${neck[0]} ${neck[1]}`} />
      <path d={limb(sh, l, -0.03, 0.06)} /><path d={limb(sh, r, 0.03, 0.06)} />
      <g transform={`translate(${neck[0]} ${neck[1] - R})`}>
        <circle r={R} fill={head} />
        <circle cx={R * 0.1} cy={-R * 0.15} r={R * 0.1} fill={tone} stroke="none" /><circle cx={R * 0.6} cy={-R * 0.15} r={R * 0.1} fill={tone} stroke="none" />
        {mouth === "smile" && <path d={`M${R * 0.05} ${R * 0.32} Q${R * 0.4} ${R * 0.68} ${R * 0.72} ${R * 0.28}`} strokeWidth={k} />}
        {mouth === "flat" && <path d={`M${R * 0.15} ${R * 0.42} H${R * 0.65}`} strokeWidth={k} />}
        {(mouth === "oh" || mouth === "talk") && <ellipse cx={R * 0.38} cy={R * 0.42} rx={R * 0.18} ry={R * (mouth === "oh" ? 0.24 : 0.08 + Math.abs(Math.sin(f / 2.7)) * 0.18)} fill={tone} stroke="none" />}
      </g>
    </g>
  );
};
/** Feet and hands of a step: `ph` is the phase, `amp` the stride. */
const step = (ph: number, amp: number) => {
  const s = Math.sin(ph), c = Math.cos(ph);
  return { fl: [s * amp, -Math.max(0, c) * amp * 0.5] as P, fr: [-s * amp, -Math.max(0, -c) * amp * 0.5] as P,
    l: [-s * amp - 0.02, -0.44] as P, r: [s * amp + 0.02, -0.44] as P };
};

const T = ({ x, y, size, p, color = palette.ink, weight = 800, align = "left", children }: {
  x: number; y: number; size: number; p: number; color?: string; weight?: 500 | 800; align?: "left" | "center" | "right"; children: ReactNode;
}) => {
  const style: CSSProperties = {
    position: "absolute", left: x, top: y, fontSize: size, fontWeight: weight, color, lineHeight: 1, whiteSpace: "nowrap",
    letterSpacing: size > 90 ? "-0.03em" : 0, opacity: p, fontVariantNumeric: "tabular-nums",
    transform: `translate(${{ left: "0", center: "-50%", right: "-100%" }[align]}, ${(1 - p) * 22}px)`,
  };
  return <div style={style}>{children}</div>;
};

const Clock = ({ x, y, r, turns }: { x: number; y: number; r: number; turns: number }) => (
  <g transform={`translate(${x} ${y})`} stroke={palette.ink} strokeWidth={r * 0.09} strokeLinecap="round" fill="none">
    <circle r={r} fill={CARD} />
    {[0, 90, 180, 270].map((a) => <path key={a} d={`M0 ${-r * 0.84} V${-r * 0.74}`} transform={`rotate(${a})`} />)}
    <path d={`M0 0 V${-r * 0.65}`} transform={`rotate(${turns * 360})`} /><path d={`M0 0 V${-r * 0.42}`} transform={`rotate(${turns * 30})`} stroke={palette.accent} />
  </g>
);

/** He surfs down his own curve: the first two days, to scale. */
const Surf = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), { frames } = useTiming();
  const X = (m: number) => 130 + (m / 2880) * 860, Y = (v: number) => 1250 - v * 6.6;
  const at = (u: number): P => { const m = 1 + 2879 * u * u * u; return [X(m), Y(saved(m))]; };
  const pts = Array.from({ length: 141 }, (_, i) => at(i / 140));
  const u = interpolate(f, [0, frames - 10], [0.36, 0.92], clamp);
  const a = at(u - 0.03), b = at(u + 0.03), me = at(u);
  const rot = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const one = p(cue("one") - 4, 10), him = p(cue("himself.") - 4, 10);
  const wob = Math.sin(f / 5) * 0.05;
  return (
    <>
      <Canvas>
        <path d="M130 560 V1250 H1000" stroke={palette.muted} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${pts.map((q) => q.join(" ")).join(" L")}`} stroke={palette.accent} strokeWidth={16} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Fig x={me[0] + 6} y={me[1] - 12} h={330} rot={rot * 0.45} squat={0.09} lean={0.05} fl={[-0.15, 0]} fr={[0.15, 0]} l={[-0.27, -0.62 + wob]} r={[0.32, -0.62 - wob]} mouth={him > 0.5 ? "smile" : "oh"} />
      </Canvas>
      <T x={70} y={215} size={92} p={1}>The forgetting</T>
      <T x={70} y={310} size={92} p={1}>curve</T>
      <T x={855} y={440} size={72} p={one} weight={500} align="right">People tested:</T>
      <T x={890} y={385} size={150} p={him} color={palette.accent}>1</T>
    </>
  );
};

const SYL = ["WID", "ZOF", "KEB", "LUR", "DAX", "MIV", "GUX", "TEZ", "BOK", "NUF", "HIF", "RIL", "YAT"];
/** Syllables fall from his head into one row of thirteen. */
const Row = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const start = cue("two") - 6, row = cue("rows") - 26, read = cue("memorized");
  const n = Math.round(interpolate(f, [start, start + 24], [0, 2300], clamp) / 50) * 50;
  const lit = Math.floor((f - read) / 3.2);
  return (
    <>
      <Canvas>
        <path d="M70 1255 H1010" stroke={palette.muted} strokeWidth={7} strokeLinecap="round" />
        <Fig x={540} y={1250} h={430} mouth={f > cue("made") ? "talk" : "flat"} l={[-0.3, -0.72 + Math.sin(f / 6) * 0.05]} r={[0.3, -0.72 - Math.sin(f / 6) * 0.05]} />
        {SYL.map((s, i) => {
          const a = (i / 12) * Math.PI, q = smooth(interpolate(f, [row + i * 1.5, row + i * 1.5 + 16], [0, 1], clamp));
          const born = p(14 + i * 6, 12);
          const fx = 108 + i * 72, fy = 960 - Math.sin(a) * 330 + Math.sin(f / 9 + i * 2) * 12;
          const x = mix(mix(540, fx, born), 108 + i * 72, q), y = mix(mix(860, fy, born), 610, q), on = q > 0.95 && i === ((lit % 13) + 13) % 13;
          return (
            <g key={s} transform={`translate(${x} ${y}) rotate(${(random(s) - 0.5) * 9 * (1 - q)}) scale(${born})`}>
              <rect x={-31} y={-88} width={62} height={176} rx={10} fill={on ? palette.accent : CARD} stroke={palette.ink} strokeWidth={5} />
              {[...s].map((c, j) => <text key={j} x={0} y={-30 + j * 52} textAnchor="middle" fontSize={48} fontWeight={800} fill={on ? CARD : palette.ink}>{c}</text>)}
            </g>
          );
        })}
      </Canvas>
      <T x={70} y={215} size={60} p={1} weight={500}>Around 1880</T>
      <T x={66} y={285} size={150} p={p(start, 8)} color={palette.accent}>{n.toLocaleString("en-US")}</T>
      <T x={500} y={350} size={58} p={p(cue("nonsense") - 4)}>made-up syllables</T>
      <T x={1010} y={440} size={58} p={p(cue("13") - 6)} align="right">13 in a row</T>
    </>
  );
};

/** Two runs along two bars. The second one ends early. */
const Saved = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const again = cue("learned") - 6, end2 = cue("again.") + 6;
  const go = interpolate(f, [again, end2], [0, 1], clamp), gap = p(cue("time") - 4, 16), stay = p(cue("stayed.") - 8, 12);
  const wait = interpolate(f, [cue("waited,") - 8, again], [0, 1], clamp);
  const w2 = 430 * go, up = Math.abs(Math.sin(f / 5)) * 22 * gap;
  const st = step(go * 22, 0.17), idle = Math.sin(f / 8) * 0.02;
  return (
    <>
      <Canvas>
        <Clock x={860} y={345} r={115} turns={wait * 5 + f / 200} />
        <rect x={100} y={655} width={880} height={96} rx={14} fill={palette.ink} />
        <Fig x={640} y={655} h={250} dir={-1} mouth="flat" lean={0.03} l={[-0.13, -0.42 + idle]} />
        <rect x={100} y={1130} width={Math.max(20, w2)} height={96} rx={14} fill={palette.ink} />
        {gap > 0 && <rect x={548} y={1134} width={428 * gap} height={88} rx={14} fill={palette.accent} fillOpacity={0.12 + stay * 0.88} stroke={palette.accent} strokeWidth={8} strokeDasharray="22 14" />}
        <Fig x={Math.max(130, 100 + w2 - 30)} y={1130 - up} h={270} lean={go < 1 && go > 0 ? 0.07 : 0} mouth={gap > 0.3 ? "smile" : "flat"}
          {...(go > 0 && go < 1 ? st : gap > 0.3 ? { l: [-0.24, -0.95] as P, r: [0.26, -0.95] as P } : {})} />
      </Canvas>
      <T x={100} y={225} size={72} p={p(-14)}>Same row,</T>
      <T x={100} y={305} size={72} p={p(-10)}>learned twice</T>
      <T x={130} y={676} size={52} p={p(-14)} color={CARD}>first time</T>
      <T x={130} y={1151} size={52} p={p(again + 14)} color={CARD}>again</T>
      <T x={762} y={1151} size={52} p={p(cue("time") + 6, 10)} align="center" color={stay > 0.5 ? CARD : palette.accent}>time saved</T>
      <T x={980} y={775} size={36} p={1} align="right" weight={500} color={palette.muted}>illustration</T>
    </>
  );
};

/** Three steps down, to scale against the full learning time. */
const Steps = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const cols = [{ v: 58, c: "58", t: "20 min", x: 220 }, { v: 44, c: "44", t: "1 hour", x: 540 }, { v: 34, c: "34", t: "1 day", x: 860 }];
  const top = (v: number) => 1255 - v * 7.4;
  const j = cols.map((c, i) => i ? smooth(interpolate(f, [cue(c.c) - 14, cue(c.c) + 2], [0, 1], clamp)) : p(-14));
  const rise = cols.map((c, i) => p(cue(c.c) - (i ? 24 : 26), 18));
  const y0 = mix(1255, top(58), rise[0]);
  const x = mix(mix(220, 540, j[1]), 860, j[2]), y = mix(mix(y0, top(44), j[1]), top(34), j[2]) - (Math.sin(j[1] * Math.PI) + Math.sin(j[2] * Math.PI)) * 70;
  const air = Math.sin(j[1] * Math.PI) + Math.sin(j[2] * Math.PI);
  return (
    <>
      <Canvas>
        {cols.map((c, i) => (
          <g key={c.c}>
            <rect x={c.x - 135} y={top(100)} width={270} height={740} rx={16} fill="none" stroke={palette.muted} strokeWidth={5} strokeDasharray="14 14" />
            <rect x={c.x - 135} y={mix(1255, top(c.v), rise[i])} width={270} height={c.v * 7.4 * rise[i]} rx={16} fill={palette.accent} />
          </g>
        ))}
        <Fig x={x} y={y} h={270} l={[-0.14 - air * 0.14, -0.42 - air * 0.4]} r={[0.14 + air * 0.14, -0.42 - air * 0.4]} fl={[-0.08 - air * 0.05, -air * 0.06]} fr={[0.08 + air * 0.05, -air * 0.02]} mouth={air > 0.2 ? "oh" : "flat"} />
      </Canvas>
      <T x={85} y={225} size={80} p={1}>Learning time saved</T>
      <T x={85} y={330} size={48} p={p(cue("saved") - 6)} weight={500} color={palette.muted}>dashed line: 100 percent</T>
      {cols.map((c, i) => <T key={c.c} x={c.x} y={mix(1255, top(c.v), rise[i]) + 30} size={100} p={p(cue(c.c) - 5, 8)} align="center" color={CARD}>{c.v}%</T>)}
      {cols.map((c, i) => <T key={c.t} x={c.x} y={1180} size={50} p={rise[i]} align="center" color={CARD} weight={500}>{c.t}</T>)}
    </>
  );
};

/** The whole month on an even time scale: a cliff and a long floor. */
const Month = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const X = (m: number) => 130 + (m / 44640) * 780, Y = (v: number) => 1170 - v * 6.6;
  const t = interpolate(f, [0, cue("stops."), cue("21") - 2], [0.3, 0.46, 1], clamp);
  const m = 44640 * t * t * t, x = X(m), y = Y(saved(m));
  const pts = Array.from({ length: 161 }, (_, i) => 44640 * (t * i / 160) ** 3).map((q) => `${X(q)} ${Y(saved(q))}`);
  const moving = t < 1, end = p(cue("21") - 5, 10), st = step(x / 24, 0.13);
  return (
    <>
      <Canvas>
        <path d="M130 510 V1170 H1000" stroke={palette.muted} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {[10, 20, 31].map((d) => <path key={d} d={`M${X(d * 1440)} 1170 v18`} stroke={palette.muted} strokeWidth={6} strokeLinecap="round" />)}
        <path d={`M${pts.join(" L")}`} stroke={palette.accent} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {DATA.slice(1).map(([a, v]) => a <= m + 1 && <circle key={a} cx={X(a)} cy={Y(v)} r={13} fill={CARD} stroke={palette.ink} strokeWidth={6} />)}
        <Fig x={x - 4} y={y - 14} h={290} {...(moving ? st : { r: [0.2, -0.95] as P })} mouth="smile" />
      </Canvas>
      <T x={300} y={225} size={62} p={p(cue("month") - 6)} weight={500}>After 31 days, still saved</T>
      <T x={294} y={300} size={220} p={end} color={palette.accent}>21%</T>
      <T x={130} y={1205} size={46} p={1} align="center" weight={500}>0</T>
      {[10, 20, 31].map((d) => <T key={d} x={X(d * 1440)} y={1205} size={46} p={1} align="center" weight={500}>{d === 31 ? "31 days" : d}</T>)}
    </>
  );
};

/** A second man, 135 years on, and his curve beside the first. */
const Repeat = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const inn = smooth(interpolate(f, [cue("2015,") - 6, cue("spent") + 4], [0, 1], clamp));
  const hours = Math.round(interpolate(f, [cue("spent"), cue("hours") + 4], [0, 70], clamp));
  const c1 = p(-10, 24), c2 = interpolate(f, [cue("curve") - 4, cue("shape,") + 10], [0, 1], clamp), low = p(cue("less") - 8, 12);
  const line = (k: number, drop: number) => `M${Array.from({ length: 81 }, (_, i) => {
    const u = i / 80 * k; return `${130 + u * 850} ${800 - (100 * Math.exp(-u * 7) * 0.62 + 38 * (1 - u * drop)) * 3.5}`;
  }).join(" L")}`;
  const x2 = mix(1320, 680, inn);
  return (
    <>
      <Canvas>
        <path d="M130 430 V810 H1000" stroke={palette.muted} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={line(c1, 0.35)} stroke={palette.ink} strokeWidth={12} fill="none" strokeLinecap="round" />
        {c2 > 0 && <path d={line(c2, 0.85)} stroke={palette.accent} strokeWidth={14} strokeDasharray="4 26" fill="none" strokeLinecap="round" />}
        {low > 0 && <path d="M1010 718 V766 M994 750 L1010 768 L1026 750" transform="translate(-6 0)" opacity={low} stroke={palette.accent} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        <path d="M70 1255 H1010" stroke={palette.muted} strokeWidth={7} strokeLinecap="round" />
        <Fig x={250} y={1250} h={350} l={[-0.13, -0.4 + Math.sin(f / 9) * 0.02]} mouth={inn > 0.8 ? "smile" : "flat"} />
        <Fig x={x2} y={1250} h={350} dir={-1} {...(inn > 0 && inn < 1 ? step(x2 / 26, 0.15) : { r: [0.28, -0.6 + Math.sin(f / 5) * 0.03] as P })} mouth="flat" tone={palette.accent} />
        {inn > 0.95 && <Clock x={905} y={1150} r={88} turns={interpolate(f, [cue("spent"), cue("hours") + 4], [0, 6], clamp) + f / 200} />}
      </Canvas>
      <T x={70} y={215} size={60} p={p(-14)} weight={500}>First test: 1 man</T>
      <T x={70} y={290} size={60} p={p(cue("2015,") - 4)} color={palette.accent}>2015 repeat: 1 more</T>
      <T x={895} y={993} size={56} p={p(cue("spent"), 8)} align="center" color={palette.accent}>{hours} hours</T>
      <T x={1000} y={432} size={36} p={1} align="right" weight={500} color={palette.muted}>illustration</T>
      <T x={995} y={828} size={42} p={p(cue("month.") - 14)} align="right" weight={500}>a month</T>
    </>
  );
};

/** Down the cliff at a run, along the flat at a walk, then the sign comes down. */
const Stroll = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const sub = cue("Subscribe,") - 10;
  const run = interpolate(f, [0, cue("then") - 2], [0, 1], clamp), walk = interpolate(f, [cue("then") - 2, sub + 6], [0, 1], clamp);
  const yAt = (x: number) => 1240 - 720 * Math.exp(-(x - 90) / 85);
  const x = run < 1 ? mix(110, 380, run) : mix(380, 540, walk);
  const path = Array.from({ length: 120 }, (_, i) => 90 + i * 7.7).map((q) => `${q} ${yAt(q)}`).join(" L");
  const drop = interpolate(f, [sub, sub + 14, sub + 21, sub + 27], [-620, 24, -10, 0], clamp);
  const swing = Math.sin((f - sub) / 9) * 1.4;
  const st = run < 1 ? step(f / 1.7, 0.2) : step(f / 6, 0.11), here = f > sub + 6;
  return (
    <>
      <Canvas>
        <path d={`M${path}`} stroke={palette.accent} strokeWidth={16} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {run < 1 && [0, 1, 2].map((i) => <path key={i} d={`M${x - 60 - i * 8} ${yAt(x) - 330 + i * 60} l-6 -70`} stroke={palette.muted} strokeWidth={7} strokeLinecap="round" />)}
        <Fig x={x} y={yAt(x) - 12} h={here ? 390 : 330 + walk * 60} lean={run < 1 ? 0.09 : 0.01} mouth={run < 1 ? "oh" : "smile"}
          {...(here ? { l: [-0.3, -0.98 + Math.sin(f / 6) * 0.03] as P, r: [0.3, -0.98 - Math.sin(f / 6) * 0.03] as P } : st)} />
        <g transform={`translate(0 ${drop}) rotate(${swing} 540 0)`} opacity={f >= sub ? 1 : 0}>
          <path d="M310 -40 V420 M860 -40 V420" stroke={palette.ink} strokeWidth={8} />
          <rect x={195} y={420} width={780} height={270} rx={28} fill={palette.accent} stroke={palette.ink} strokeWidth={10} />
          <text x={585} y={605} textAnchor="middle" fontSize={150} fontWeight={800} letterSpacing={-4} fill={CARD}>Subscribe</text>
        </g>
      </Canvas>
      <div style={{ opacity: 1 - p(sub - 4, 8) }}>
        <T x={400} y={300} size={100} p={p(cue("sprint,") - 8)}>a sprint,</T>
        <T x={400} y={420} size={100} p={p(cue("stroll.") - 12)} color={palette.accent}>then a stroll</T>
      </div>
    </>
  );
};

export const scenes = [Surf, Row, Saved, Steps, Month, Repeat, Stroll];
