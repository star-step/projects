import type { ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import script from "./script.json";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const { bg, ink, accent, muted } = script.palette; // from the script, because src/current imports this file
const SILVER = "#DCE6E0", DARK = "#16302B", G = 1250;
type P = [number, number];
const pen = { stroke: ink, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const useRamp = () => {
  const f = useCurrentFrame();
  return (a: number, b: number) => {
    const t = interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return t * t * (3 - 2 * t);
  };
};

const T = ({ x, y, size, p = 1, color = ink, weight = 800, at = "middle", children }: {
  x: number; y: number; size: number; p?: number; color?: string; weight?: 500 | 800; at?: "start" | "middle" | "end"; children: ReactNode;
}) => <text x={x} y={y + (1 - p) * 22} fontSize={size} fontWeight={weight} fill={color} opacity={p} textAnchor={at} letterSpacing={size > 90 ? -3 : 0}>{children}</text>;

/** A stick monarch in profile, about 200 units tall round (0, 0). `dir` 1 looks right, -1 left, between is a turn. */
const Royal = ({ dir, crown = true, color = DARK }: { dir: number; crown?: boolean; color?: string }) => (
  <g transform={`scale(${dir} 1)`} {...pen} stroke={color} strokeWidth={9}>
    <path d="M-20 52 C-18 78 -30 92 -58 104 M22 50 C22 74 26 90 44 104" />
    <path d="M44 -14 L68 14 L45 18 C46 40 30 54 4 54 C-30 54 -50 28 -50 0 C-50 -30 -28 -50 0 -50 C26 -50 42 -34 44 -14 Z" />
    <circle cx={22} cy={-6} r={6} fill={color} stroke="none" /><path d="M22 32 h16" />
    {crown ? <><circle cx={-60} cy={18} r={19} /><path d="M-44 -46 L-54 -98 L-24 -72 L-2 -106 L18 -72 L48 -94 L38 -44 Z" fill={color} /></>
      : <path d="M-50 0 C-60 -40 -30 -70 8 -62 C30 -60 42 -44 42 -30 C20 -44 -10 -38 -20 -14" fill={color} />}
  </g>
);

const Coin = ({ x, y, r, dir, crown, fill = SILVER, sx = 1, sy = 1, rot = 0 }: {
  x: number; y: number; r: number; dir: number; crown?: boolean; fill?: string; sx?: number; sy?: number; rot?: number;
}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${(sx * r) / 150} ${(sy * r) / 150})`}>
    <circle r={150} fill={fill} /><circle r={134} fill="none" stroke={DARK} strokeWidth={5} strokeDasharray="1 13" strokeLinecap="round" />
    <Royal dir={dir} crown={crown} />
  </g>
);

/** One pen line, feet at (x, y). The nose shows which way it looks. */
const Fig = ({ x, y, h, l, r, dir = 1, mood = "flat", lean = 0, color = ink }: {
  x: number; y: number; h: number; l?: P; r?: P; dir?: number; mood?: "flat" | "happy" | "oh" | "sad"; lean?: number; color?: string;
}) => {
  const f = useCurrentFrame(), R = h * 0.13, w = Math.max(4, h * 0.024), bob = Math.sin((f + x) / 11) * h * 0.006;
  const hip: P = [x + lean * 0.3, y - h * 0.4], neck: P = [x + lean, y - h * 0.74 + bob], sh: P = [x + lean * 0.9, y - h * 0.67 + bob];
  const arm = (to: P, s: number) => `M${sh[0]} ${sh[1]} Q${(sh[0] + to[0]) / 2 + s * h * 0.06} ${(sh[1] + to[1]) / 2 + h * 0.08} ${to[0]} ${to[1]}`;
  const lips = { flat: "M8 22 H28", happy: "M0 14 Q14 34 30 14", oh: "M18 14 a8 9 0 1 0 .1 0 Z", sad: "M4 28 Q16 14 30 28" }[mood];
  return (
    <g {...pen} stroke={color} strokeWidth={w}>
      {[-1, 1].map((s) => <path key={s} d={`M${hip[0]} ${hip[1]} Q${x + s * h * 0.09} ${y - h * 0.2} ${x + s * h * 0.09} ${y}`} />)}
      <path d={`M${hip[0]} ${hip[1]} Q${x + lean * 0.5} ${y - h * 0.58} ${neck[0]} ${neck[1]}`} />
      <path d={arm(l ?? [x - h * 0.14, y - h * 0.38], -1)} /><path d={arm(r ?? [x + h * 0.14, y - h * 0.38], 1)} />
      <g transform={`translate(${neck[0]} ${neck[1] - R}) scale(${(R / 50) * dir} ${R / 50})`} strokeWidth={(w * 50) / R}>
        <path d="M48 -12 L68 8 L48 14 A50 50 0 1 1 48 -12 Z" fill={bg} />
        <circle cx={20} cy={-10} r={6} fill={color} stroke="none" /><path d={lips} strokeWidth={6} fill={mood === "oh" ? color : "none"} />
      </g>
    </g>
  );
};

const Ground = () => <path d={`M70 ${G} H1010`} stroke={muted} strokeWidth={6} strokeLinecap="round" />;
const Arrow = ({ x, y, s, k, color = ink }: { x: number; y: number; s: 1 | -1; k: number; color?: string }) => k > 0 ? (
  <path d={`M${x - s * 75} ${y} h${s * 150 * k} m${-s * 40} -36 l${s * 40} 36 l${-s * 40} 36`} {...pen} stroke={color} strokeWidth={15} opacity={k} />
) : null;
const Tick = ({ x, y, k }: { x: number; y: number; k: number }) => <path d={`M${x - 34} ${y} l24 28 l46 -58`} {...pen} strokeWidth={16} opacity={k} />;
const Cross = ({ x, y, k }: { x: number; y: number; k: number }) => <path d={`M${x - 30} ${y - 30} l60 60 m0 -60 l-60 60`} {...pen} stroke={accent} strokeWidth={16} opacity={k} />;

const Remembered = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const wrong = p(cue("wrong") - 4), real = p(cue("British") - 6), t = Math.max(0, f - cue("flip") + 10), air = Math.min(1, t / 46), up = Math.sin(air * Math.PI);
  return (
    <Canvas>
      <path d="M130 480 C80 380 160 270 280 285 C360 205 520 250 525 345 C610 400 590 560 500 590 C450 680 290 690 240 625 C140 640 90 560 130 480 Z" {...pen} strokeWidth={9} />
      <circle cx={400} cy={735} r={22} {...pen} strokeWidth={8} /><circle cx={425} cy={800} r={13} {...pen} strokeWidth={8} />
      <Coin x={335} y={450} r={150} dir={-1} fill={accent} rot={Math.sin(f / 13) * 4} />
      <T x={200} y={740} size={52} color={accent}>memory</T><Cross x={120} y={810} k={wrong} />
      <g opacity={real}><Coin x={810} y={450} r={mix(110, 160, real)} dir={1} /><T x={810} y={700} size={52}>real coin</T><Tick x={810} y={770} k={real} /></g>
      <Ground />
      <Fig x={460} y={G} h={400} mood={t > 8 ? "oh" : "happy"} dir={1} r={[580, 1085 - (t > 0 && t < 14 ? 30 : 0)]} />
      <Coin x={600} y={1055 - up * 190} r={48} dir={1} sy={t > 0 && air < 1 ? Math.cos(air * Math.PI * 6) : 1} />
      <T x={1005} y={1060} size={52} at="end" p={p(cue("better.") - 12)}>coin flip</T><T x={1005} y={1160} size={100} at="end" p={p(cue("better.") - 12)}>50%</T>
    </Canvas>
  );
};

/** The real head, then the sheets people hand in. */
const Drawn = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const d = ramp(cue("draw") - 6, cue("heads")), sheets = [-1, -1, 1, -1];
  return (
    <Canvas>
      <Coin x={260} y={400} r={165} dir={1} rot={Math.sin(f / 15) * 3} />
      <Arrow x={560} y={360} s={1} k={p(cue("right.") - 8)} /><T x={475} y={480} size={58} at="start" p={p(cue("right.") - 8)}>faces right</T>
      <T x={1005} y={290} size={92} at="end" p={p(cue("1990,") - 4)}>1990</T>
      <Ground />
      {sheets.map((s, i) => {
        const x = 185 + i * 237, k = p(cue("draw") - 20 + i * 5, 16), y = 810 + (1 - k) * 40, turned = s < 0 ? p(cue("left.") - 10 + i * 2) : 0;
        return (
          <g key={i}>
            <Fig x={x} y={G} h={330} dir={s} l={[x - 62, mix(1125, 916, k)]} r={[x + 62, mix(1125, 916, k)]} mood={k > 0.5 ? "happy" : "flat"} />
            <g opacity={k}>
            <rect x={x - 98} y={y - 125} width={196} height={236} rx={8} fill={turned > 0.5 ? accent : ink} />
            <g transform={`translate(${x} ${y}) scale(0.84)`}><defs><clipPath id={`w${i}`}><rect x={-110} y={-125} width={220} height={240 * d} /></clipPath></defs><g clipPath={`url(#w${i})`}><Royal dir={s} /></g></g></g>
          </g>
        );
      })}
      <Arrow x={540} y={615} s={-1} k={p(cue("left.") - 10)} color={accent} /><T x={650} y={636} size={58} at="start" color={accent} p={p(cue("left.") - 10)}>most: left</T>
      <T x={70} y={636} size={38} at="start" weight={500} p={p(cue("draw"))}>illustration</T>
    </Canvas>
  );
};

/** 125 people; 89 of them (71 percent) turn left. */
const Crowd = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  return (
    <Canvas>
      <Coin x={190} y={330} r={120} dir={1} rot={Math.sin(f / 14) * 4} />
      <T x={350} y={320} size={110} at="start" p={p(cue("125") - 4)}>125</T><T x={350} y={395} size={52} at="start" p={p(cue("125") - 4)}>people, Canada</T>
      {Array.from({ length: 125 }, (_, i) => {
        const c = i % 14, r = Math.floor(i / 14), x = 105 + c * 67, y = 530 + r * 72, k = p(i * 0.35 - 6, 10);
        const t = i < 89 ? p(cue("71") + i * 0.22, 12) : 0, dir = mix(1, -1, t), col = t > 0.5 ? accent : muted;
        return (
          <g key={i} transform={`translate(${x} ${y + Math.sin(f / 9 + i) * 2}) scale(${k})`} {...pen} stroke={col} strokeWidth={5}>
            <path transform={`scale(${dir} 1)`} d="M15 -5 L24 3 L15 6 A16 16 0 1 1 15 -5 Z" fill={t > 0.5 ? accent : "none"} /><path d="M-20 38 C-20 16 20 16 20 38 Z" fill={t > 0.5 ? accent : "none"} />
          </g>
        );
      })}
      <T x={70} y={1262} size={120} at="start" color={accent} p={p(cue("71") - 2)}>71%</T><T x={350} y={1250} size={62} at="start" color={accent} p={p(cue("left.") - 6)}>said “left”</T>
    </Canvas>
  );
};

const Stamp = ({ x, y, front, dir = -1 }: { x: number; y: number; front?: boolean; dir?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-122} y={-146} width={244} height={292} fill={ink} stroke={ink} strokeWidth={20} strokeDasharray="0.1 29" strokeLinecap="round" />
    <rect x={-98} y={-122} width={196} height={244} fill={muted} />
    {front ? (
      <g {...pen} stroke={DARK} strokeWidth={9}>
        <circle r={50} /><circle cx={-17} cy={-6} r={6} fill={DARK} stroke="none" /><circle cx={17} cy={-6} r={6} fill={DARK} stroke="none" />
        <path d="M0 0 v12 M-14 28 Q0 36 14 28 M-20 50 C-20 78 -32 92 -56 104 M20 50 C20 78 32 92 56 104" />
        <path d="M-44 -46 L-52 -94 L-24 -72 L0 -106 L24 -72 L52 -94 L44 -46 Z" fill={DARK} />
      </g>
    ) : <Royal dir={dir} />}
  </g>
);

const Stamps = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const st = p(-8), l = p(cue("left.") - 8), dk = p(cue("Denmark's") - 6), fr = p(cue("front,") - 10), w = p(cue("wrong") - 4), sway = Math.sin(f / 14) * 6;
  return (
    <Canvas>
      <T x={70} y={265} size={60} at="start">Britain</T>
      <g opacity={st}><Stamp x={230} y={470 + sway} /></g><Coin x={570} y={470 - sway} r={135} dir={1} />
      <T x={230} y={690} size={46}>stamp</T><T x={570} y={690} size={46}>coin</T>
      <Arrow x={870} y={420} s={-1} k={l} color={accent} /><T x={870} y={525} size={50} color={accent} p={l}>a stamp</T><T x={870} y={580} size={50} color={accent} p={l}>mix-up?</T>
      <g opacity={dk}>
        <path d="M70 740 H1010" {...pen} stroke={muted} strokeWidth={5} strokeDasharray="2 18" />
        <T x={70} y={825} size={60} at="start">Denmark</T>
        <Stamp x={230} y={1020 - sway} front={true} /><Coin x={570} y={1020 + sway} r={135} dir={1} />
        <T x={230} y={1240} size={46} p={fr}>from the front</T><T x={570} y={1240} size={46}>coin</T>
        <Fig x={860} y={G} h={350} dir={-1} mood={w > 0.4 ? "sad" : "flat"} l={[mix(811, 745, w), mix(1117, 1010, w)]} r={[mix(909, 975, w), mix(1117, 1010, w)]} />
        <T x={860} y={855} size={52} color={accent} p={w}>still wrong</T>
      </g>
    </Canvas>
  );
};

/** Bars share one scale: full height is everyone in that group. */
const Hands = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const H = 560, B = 940, a = ramp(cue("59") - 6, cue("correct.")), b = ramp(cue("right-handers") - 8, cue("not.")), wave = Math.sin(f / 5) * 12;
  const bar = (x: number, v: number, k: number, c: string, n: string) => (
    <g>
      <rect x={x - 100} y={B - H} width={200} height={H} rx={10} {...pen} stroke={muted} strokeWidth={6} />
      <rect x={x - 100} y={B - H * v * k} width={200} height={H * v * k} rx={10} fill={c} />
      <T x={x} y={B - H * v + 95} size={84} color={DARK} p={k}>{n}</T>
    </g>
  );
  return (
    <Canvas>
      <T x={540} y={290} size={72} p={p(-12)}>Who was correct?</T>
      {bar(300, 0.59, a, accent, "59%")}{bar(780, 0.38, b, SILVER, "38%")}
      <Ground />
      <Fig x={300} y={G} h={260} dir={1} mood="happy" l={[205 + wave, 1010]} /><Fig x={780} y={G} h={260} dir={-1} mood={b > 0.5 ? "sad" : "flat"} r={[875 - wave * (1 - b), 1010]} />
      <T x={420} y={1115} size={46} at="start" color={accent}>left-</T><T x={420} y={1165} size={46} at="start" color={accent}>handed</T>
      <T x={1005} y={1115} size={46} at="end">right-</T><T x={1005} y={1165} size={46} at="end">handed</T>
    </Canvas>
  );
};

const Turned = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const king = ramp(0, cue("Charles") + 4), l = p(cue("left.") - 8), yes = p(cue("true.") - 8), sub = p(cue("Subscribe,") - 6, 14);
  const s = Math.cos(king * Math.PI), jump = yes * (1 - sub) * Math.abs(Math.sin(f / 5)) * 36;
  const spin = Math.cos(ramp(cue("turned") - 6, cue("around.") + 6) * Math.PI * 2);
  return (
    <Canvas>
      <Coin x={540} y={mix(470, 400, sub)} r={mix(225, 170, sub)} dir={king > 0.5 ? -1 : 1} crown={king <= 0.5} sx={Math.max(0.04, Math.abs(s)) * (sub > 0 ? Math.max(0.04, Math.abs(spin)) : 1)} fill={king > 0.5 ? accent : SILVER} />
      <g opacity={1 - sub}>
        <Arrow x={185} y={470} s={-1} k={l} color={accent} /><T x={540} y={768} size={64} p={l}>new coin: faces left</T>
      </g>
      {sub > 0 && <g transform={`translate(540 740) rotate(${-3 + Math.sin(f / 12)}) scale(${mix(0.7, 1, sub)})`} opacity={sub}>
        <T x={0} y={0} size={176} color={accent}>Subscribe</T><path d="M-370 44 Q-100 20 90 42 T380 34" {...pen} strokeWidth={12} />
      </g>}
      <Ground />
      <g transform={`translate(0 ${-jump})`}>
        <Fig x={540} y={G} h={330} dir={-1} mood={yes > 0.3 ? "happy" : "flat"} l={[mix(470, 430, yes), mix(1105, 960, yes)]} r={[mix(660, 632, yes), mix(1040, 960, yes)]} />
        <g transform={`translate(${mix(720, 690, yes)} ${mix(1010, 935, yes)}) rotate(${Math.sin(f / 9) * 5}) scale(0.62)`} opacity={1}>
          <rect x={-98} y={-125} width={196} height={236} rx={8} fill={ink} /><g transform="scale(.84)"><Royal dir={-1} /></g>
        </g>
      </g>
      <T x={640} y={1130} size={56} at="start" p={yes * (1 - sub)}>finally!</T>
    </Canvas>
  );
};

export const scenes = [Remembered, Drawn, Crowd, Stamps, Hands, Turned];
