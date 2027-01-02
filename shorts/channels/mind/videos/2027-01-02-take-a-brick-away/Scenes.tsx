import type { ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import script from "./script.json";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const { ink, accent, muted } = script.palette;
const PAPER = "#FFF3E6", SAND = "#FFD3A8", G = 1250;
type P = [number, number];
type Mood = "happy" | "flat" | "oh" | "worry";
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

const Note = ({ y = 1232, x = 1005 }: { y?: number; x?: number }) => <T x={x} y={y} size={38} at="end" weight={500}>illustration</T>;
const Ground = () => <path d={`M70 ${G} H1010`} stroke={muted} strokeWidth={6} strokeLinecap="round" />;

/** Hand-drawn person, feet at (x, y); l and r are the hands, on the canvas. */
const Fig = ({ x, y, h, l, r, mood = "flat", face = 0, lean = 0 }: { x: number; y: number; h: number; l?: P; r?: P; mood?: Mood; face?: number; lean?: number }) => {
  const f = useCurrentFrame(), R = h * 0.135, w = Math.max(4, h * 0.023);
  const hip: P = [x + lean * 0.3, y - h * 0.38], neck: P = [x + lean, y - h * 0.73], sh: P = [x + lean * 0.92, y - h * 0.66];
  const arm = (to: P, s: number) => `M${sh[0]} ${sh[1]} Q${(sh[0] + to[0]) / 2 + s * h * 0.05} ${(sh[1] + to[1]) / 2 + h * 0.07} ${to[0]} ${to[1]}`;
  const lips = { happy: "M-17 13 Q0 33 17 13", flat: "M-13 19 H13", oh: "M0 10 a8 10 0 1 0 .1 0 Z", worry: "M-15 24 Q0 8 15 24" }[mood];
  const shut = (f + Math.floor(random(`b${x}${h}`) * 90)) % 90 < 4;
  return (
    <g {...pen} strokeWidth={w}>
      {[-1, 1].map((s) => <path key={s} d={`M${hip[0]} ${hip[1]} Q${x + s * h * 0.085} ${y - h * 0.2} ${x + s * h * 0.09} ${y}`} />)}
      <path d={`M${hip[0]} ${hip[1]} Q${x + lean * 0.5} ${y - h * 0.56} ${neck[0]} ${neck[1]}`} />
      <path d={arm(l ?? [x - h * 0.14, y - h * 0.36], -1)} /><path d={arm(r ?? [x + h * 0.14, y - h * 0.36], 1)} />
      <g transform={`translate(${neck[0] + lean * 0.1} ${neck[1] - R}) scale(${R / 50})`} strokeWidth={(w * 50) / R}>
        <circle r={50} fill={PAPER} />
        <g transform={`translate(${face * 13} 0)`}>
          {[-14, 14].map((e) => shut ? <path key={e} d={`M${e - 5} -8 h10`} strokeWidth={6} /> : <circle key={e} cx={e} cy={-8} r={5.5} fill={ink} stroke="none" />)}
          <path d={lips} strokeWidth={6} fill={mood === "oh" ? ink : "none"} />
        </g>
      </g>
    </g>
  );
};

/** Toy brick: top-left corner at (x, y), with studs on top. */
const Brick = ({ x, y, w, h = 70, n = Math.max(1, Math.round(w / 60)), fill = PAPER, sw = 8 }: { x: number; y: number; w: number; h?: number; n?: number; fill?: string; sw?: number }) => (
  <g {...pen} strokeWidth={sw}>
    {Array.from({ length: n }, (_, i) => <rect key={i} x={x + (w / n) * (i + 0.24)} y={y - h * 0.2} width={(w / n) * 0.52} height={h * 0.24} style={{ fill }} />)}
    <rect x={x} y={y} width={w} height={h} rx={5} style={{ fill }} />
  </g>
);

/** The test, seen from the side; (0, 0) is the middle of the base. `out` slides the lone brick away, `fill` adds the others. */
const Tower = ({ tilt = 0, out = 0, drop = 0, fill = 0, load = 1, mood = "worry" }: { tilt?: number; out?: number; drop?: number; fill?: number; load?: number; mood?: Mood }) => (
  <g>
    <Brick x={-300} y={-50} w={600} h={50} />
    {[0, 1, 2, 3].map((i) => <Brick key={i} x={40} y={-122 - i * 72} w={240} h={70} fill={SAND} />)}
    <Fig x={-140} y={-62} h={225} mood={mood} l={[-190, mood === "happy" ? -240 : -212]} r={[-90, mood === "happy" ? -240 : -212]} />
    {[0, 1, 2].map((i) => { const k = Math.max(0, Math.min(1, fill * 3 - i)); return k > 0 && <g key={i} opacity={k}><Brick x={100 + i * 60 + (1 - k) * 200} y={-410} w={58} h={70} /></g>; })}
    {out < 1 && <g opacity={Math.min(1, (1 - out) * 3)}><Brick x={40 - out * 20} y={-410 - 0 * out} w={58} h={70} fill={accent} /></g>}
    <g transform={`translate(0 ${drop * 72}) rotate(${tilt} 69 -410)`}>
      <Brick x={-240} y={-462} w={520} h={50} />
      <g transform={`translate(0 ${(1 - load) * -110})`} opacity={load}>
        <rect x={-50} y={-572} width={240} height={98} rx={10} {...pen} strokeWidth={8} style={{ fill: muted }} />
      </g>
    </g>
  </g>
);

const Coin = ({ x, y, p = 1 }: { x: number; y: number; p?: number }) => (
  <g opacity={p} transform={`translate(${x} ${y})`}><circle r={44} {...pen} strokeWidth={7} style={{ fill: PAPER }} /><T x={0} y={15} size={42}>10¢</T></g>
);

/** Left: paying to add. Right: the free way. Same tower, two endings. */
const Open = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const away = cue("taking"), second = f >= away - 3, out = ramp(cue("away"), cue("brick") + 6), drop = ramp(cue("away") + 5, cue("brick") + 8);
  const fill = ramp(cue("paid") - 4, cue("wobbly")), sway = Math.sin(f / 5) * 5;
  const reach = ramp(away, cue("away")), pull = out * 190;
  return (
    <Canvas>
      {!second ? <T x={70} y={330} size={120} at="start">Add bricks?</T> : <T x={70} y={330} size={120} at="start" color={accent} p={p(away - 3, 10)}>Or take one?</T>}
      <Ground />
      <g transform={`translate(600 ${G - 8}) scale(1.16)`}>
        {second ? <Tower tilt={sway * (1 - out)} out={out > 0 ? 1 : 0} drop={drop} mood={drop > 0.8 ? "happy" : "worry"} /> : <Tower tilt={sway * (1 - fill)} fill={fill} mood={fill > 0.9 ? "flat" : "worry"} />}
      </g>
      {!second && [0, 1, 2].map((i) => { const u = interpolate(f, [cue("paid") - 4 + i * 6, cue("paid") + 20 + i * 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); return <Coin key={i} x={mix(262, 440 + i * 120, u)} y={mix(900, 480, u) - Math.sin(u * 3.14) * 50} p={u > 0 ? 1 : 0} />; })}
      {second && out > 0 && <g><Brick x={646 - pull * 2.33} y={766 - out * 180} w={67} h={81} fill={accent} /></g>}
      <Fig x={145} y={G} h={430} face={1} mood={second && drop > 0.5 ? "happy" : "flat"} l={second ? [95, mix(1095, 870, drop)] : [85, 1095]}
        r={second ? [mix(mix(205, 240, reach), 232, out), mix(1095, out > 0.7 ? 670 : 890, reach)] : [232, 965 + Math.sin(f / 5) * 12]} />
      <T x={430} y={600} size={100} at="start" color={accent} p={p(cue("free.") - 3, 10)}>free!</T>
      <Note y={415} />
    </Canvas>
  );
};

const Rules = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const load = ramp(cue("heavy") - 8, cue("weight") + 2), hit = f > cue("weight") ? Math.exp(-(f - cue("weight")) / 22) : 0;
  const one = p(cue("single") - 4), who = p(cue("hold") - 4), cost = cue("10") - 4;
  const roof = mix(-420, 0, ramp(4, cue("roof") + 6));
  return (
    <Canvas>
      <T x={70} y={300} size={100} at="start" p={f < cost ? p(-14) : 0}>The test</T>
      <T x={70} y={300} size={100} at="start" p={p(cost)}>10 cents a brick</T>
      <Ground />
      <g transform={`translate(560 ${G - 8 + roof * 0}) scale(1.28)`}><Tower tilt={Math.sin(f / 6) * (2 + load * 2 + hit * 5)} load={load} mood={load > 0.4 ? "worry" : "flat"} /></g>
      <g opacity={one}>
        <T x={215} y={835} size={60} color={accent}>one brick</T>
        <path d="M365 815 C440 805 500 790 590 772 m-32 -14 l32 14 l-24 24" {...pen} stroke={accent} strokeWidth={9} />
      </g>
      <g opacity={who}><T x={72} y={975} size={50} at="start">don't</T><T x={72} y={1027} size={50} at="start">squash</T><path d={`M${266 + Math.sin(f / 5) * 4} 1000 h34 m-16 -16 l16 16 l-16 16`} {...pen} strokeWidth={8} /></g>
      <Note y={290} />
      {[0, 1, 2].map((i) => <Coin key={i} x={130 + i * 110} y={410 + Math.sin(f / 6 + i) * 6} p={p(cost + i * 4, 10)} />)}
    </Canvas>
  );
};

/** 100 bricks a wall; blue bricks are the people who took one away. */
const Walls = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const a = Math.round(41 * ramp(cue("41") - 8, cue("took") + 6)), b = Math.round(61 * ramp(cue("61") - 10, cue("did.") + 2)), hint = p(cue("Told") - 4);
  const wall = (x0: number, n: number, o: number) => Array.from({ length: 100 }, (_, i) => {
    const r = Math.floor(i / 10), c = i % 10, k = ramp(-10 + r * 3, r * 3 + 2) * o;
    return <rect key={`${x0}-${i}`} x={x0 + c * 42} y={G - 38 - r * 38 - (1 - k) * 60} width={39} height={35} rx={4} {...pen} strokeWidth={4} style={{ fill: i < n ? accent : PAPER }} opacity={k} />;
  });
  return (
    <Canvas>
      <T x={70} y={290} size={96} at="start" p={p(-14)}>197 people</T>
      <T x={280} y={845} size={130} color={accent} p={p(cue("41") - 4)}>41%</T><T x={800} y={845} size={130} color={accent} p={p(cue("61") - 4)}>61%</T>
      <T x={1005} y={280} size={42} at="end" weight={500} color={accent} p={p(cue("took") - 4)}>blue = took it away</T>
      {wall(70, a, 1)}{wall(590, b, 1)}
      <Fig x={280} y={720} h={300} mood={f > cue("41") ? "happy" : "flat"} l={[225, 590 + Math.sin(f / 7) * 8]} r={[335, 590 - Math.sin(f / 7) * 8]} />
      <Fig x={800} y={720} h={300} mood={hint > 0.5 ? "happy" : "flat"} l={[mix(745, 700, hint), mix(590, 402, hint)]} r={[mix(855, 900, hint), mix(590, 402, hint)]} />
      <T x={280} y={370} size={56} p={p(cue("no") - 4)}>no hint</T>
      <g opacity={hint} transform={`translate(0 ${Math.sin(f / 7) * 4})`}><rect x={600} y={315} width={400} height={86} rx={12} {...pen} strokeWidth={8} style={{ fill: PAPER }} /><T x={800} y={376} size={48}>removing is free</T></g>
    </Canvas>
  );
};

/** Nine people with an idea each; one of the nine is 11 percent. */
const Ideas = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const go = cue("ideas,") - 10, minus = f > cue("11") - 4, big = p(cue("11") - 4);
  const spots = [[190, 1010], [365, 1010], [540, 1010], [715, 1010], [890, 1010], [277, G], [452, G], [627, G], [802, G]] as const;
  return (
    <Canvas>
      <g transform={`translate(${mix(0, 0, big)} 0)`}>
        <Fig x={250} y={620} h={380} mood={minus ? "oh" : "happy"} face={0.4} l={[195, 470]} r={[345, mix(470, 330, ramp(cue("asked") - 6, cue("asked") + 6)) + Math.sin(f / 5) * 8]} />
        <path d="M150 632 V475 H350 V632 Z M125 475 H375" {...pen} strokeWidth={10} style={{ fill: SAND }} /><T x={250} y={570} size={36}>president</T>
      </g>
      {!minus && <g opacity={p(cue("asked") - 4)}><path d="M430 260 H960 V420 H500 L420 455 L430 400 Z" {...pen} strokeWidth={8} style={{ fill: PAPER }} /><T x={697} y={365} size={74}>Any ideas?</T></g>}
      <T x={1005} y={400} size={210} at="end" color={accent} p={big}>11%</T><T x={1005} y={490} size={56} at="end" p={p(cue("removing") - 6)}>said: take away</T>
      <path d="M70 1010 H1010" stroke={muted} strokeWidth={6} /><Ground />
      {spots.map(([x, y], i) => {
        const k = p(go + i * 3, 12), is = i === 3, bob = Math.sin(f / 6 + i * 1.3) * 5 - (is && minus ? 14 : 0), sy = y - 262 + bob;
        return <g key={i}>
          <Fig x={x} y={y} h={185} mood={is && minus ? "happy" : "flat"} l={k > 0 ? [x - 34, mix(y - 66, sy + 62, k)] : undefined} r={k > 0 ? [x + 34, mix(y - 66, sy + 62, k)] : undefined} />
          <g opacity={k}><rect x={x - 46} y={sy - 8} width={92} height={72} rx={8} {...pen} strokeWidth={6} style={{ fill: is && minus ? accent : PAPER }} />
            <path d={`M${x - 20} ${sy + 28} h40 ${is ? "" : `M${x} ${sy + 8} v40`}`} {...pen} stroke={is && minus ? PAPER : ink} strokeWidth={10} opacity={is && !minus ? 0 : 1} /></g>
        </g>;
      })}
    </Canvas>
  );
};

/** Two stacks of idea slips; heights are to scale. */
const Stacks = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const S = 0.5, A = ramp(cue("1,155") - 6, cue("add,") + 10), B = ramp(cue("297") - 8, cue("take") + 12), ha = 1155 * S * A, hb = 297 * S * B;
  const stack = (x: number, h: number, fill: string) => <g>
    <rect x={x} y={G - h} width={330} height={h} {...pen} strokeWidth={8} style={{ fill }} />
    {Array.from({ length: Math.max(0, Math.floor(h / 22)) }, (_, i) => <path key={i} d={`M${x + 12} ${G - (i + 1) * 22 + 6} h${306}`} stroke={fill === accent ? PAPER : muted} strokeWidth={3} opacity={0.6} />)}
  </g>;
  const look = A > 0.3, ramp2 = (v: number) => Math.max(0, Math.min(1, (v - 205) / 50));
  return (
    <Canvas>
      <T x={1005} y={290} size={96} at="end" p={p(-14)}>477 people</T>
      <Ground />
      {stack(110, ha, PAPER)}{stack(640, hb, accent)}
      <Fig x={275} y={G - ha} h={290} mood={look ? "happy" : "flat"} face={look ? 0.8 : 0} l={[215, G - ha - (A > 0.9 ? 250 : 100) + Math.sin(f / 5) * 8]} r={[335, G - ha - (A > 0.9 ? 250 : 100) - Math.sin(f / 5) * 8]} />
      <Fig x={805} y={G - hb} h={290} mood={look ? (B > 0.9 ? "worry" : "oh") : "flat"} face={look ? -0.8 : 0} l={[755, G - hb - 105 + Math.sin(f / 7) * 5]} r={[855, G - hb - 105]} />
      {[275, 805].map((x, i) => { const k = p(cue(i ? "people" : "French") - 4, 12) * (1 - ramp(cue("1,155") - 12, cue("1,155") - 4)), y = 720 + Math.sin(f / 9 + i * 2) * 10; return <g key={x} opacity={k} transform={`translate(${x} ${y}) scale(${0.7 + k * 0.3})`}>
        <ellipse rx={165} ry={125} {...pen} strokeWidth={9} style={{ fill: PAPER }} /><circle cx={-20} cy={160} r={17} {...pen} strokeWidth={7} style={{ fill: PAPER }} />
        <path d={i ? "M-55 0 H55" : "M-55 0 H55 M0 -55 V55"} {...pen} stroke={i ? accent : ink} strokeWidth={24} /></g>; })}
      {A > 0 && <><rect x={140} y={G - 190} width={270} height={165} rx={10} fill={PAPER} opacity={ha > 205 ? 1 : 0} /><T x={275} y={G - 100} size={100} p={ramp2(ha)}>1,155</T><T x={275} y={G - 45} size={48} p={p(cue("add,") - 4)}>add</T></>}
      <T x={805} y={700} size={150} color={accent} p={p(cue("297") - 2)}>297</T><T x={805} y={765} size={56} p={p(cue("take") - 2)}>take away</T>
    </Canvas>
  );
};

/** A dial that will not settle. */
const Dial = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const c = [cue("age,"), cue("country"), cue("task.")], h = cue("habit,");
  const ang = -58 * ramp(0, 14) + 100 * ramp(c[0] - 6, c[0] + 8) - 78 * ramp(c[1] - 6, c[1] + 8) + 50 * ramp(c[2] - 6, c[2] + 8) + Math.sin(f / 4) * 5;
  const tip = [540 + Math.sin((ang * Math.PI) / 180) * 290, 690 - Math.cos((ang * Math.PI) / 180) * 290];
  const settle = p(h - 4);
  return (
    <Canvas>
      <path d="M180 690 A360 360 0 0 1 900 690 Z" {...pen} strokeWidth={11} style={{ fill: PAPER }} />
      {[-60, -30, 0, 30, 60].map((d) => <path key={d} d="M540 345 V380" transform={`rotate(${d} 540 690)`} {...pen} strokeWidth={8} />)}
      <T x={290} y={655} size={46}>strong</T><T x={790} y={655} size={46}>weak</T>
      <path d={`M540 690 L${tip[0]} ${tip[1]}`} {...pen} stroke={accent} strokeWidth={16} /><circle cx={540} cy={690} r={30} fill={accent} />
      <T x={540} y={275} size={76} p={p(cue("mixed") - 6)}>mixed results</T>
      {["age", "country", "task"].map((w, i) => { const k = p(c[i]! - 4, 12) * (1 - ramp(h - 12, h - 5)); return <g key={w} opacity={k} transform={`translate(${220 + i * 320} ${815 + (1 - k) * 30})`}><rect x={-135} y={-55} width={270} height={105} rx={14} {...pen} strokeWidth={8} style={{ fill: SAND }} /><T x={0} y={18} size={62}>{w}</T></g>; })}
      <g opacity={settle}><T x={540} y={845} size={100} color={accent}>a habit, not a law</T></g>
      <Ground />
      <Fig x={290} y={G} h={330} mood={settle > 0.5 ? "happy" : "flat"} face={0.5} l={[225, 1120 - Math.sin(f / 6) * 20]} r={[355, 1120 + Math.sin(f / 6) * 20]} />
      <Fig x={540} y={G} h={240} mood={f > c[0] ? "oh" : "flat"} l={[490, f > c[0] ? 1060 : 1160]} r={[590, f > c[0] ? 1060 : 1160]} />
      <Fig x={790} y={G} h={350} mood="flat" face={-0.5} l={[725, 1110 + Math.sin(f / 7) * 20]} r={[855, 1110 - Math.sin(f / 7) * 20]} />
      <Note y={740} />
    </Canvas>
  );
};

/** Pull one brick, the wall comes down, and the word behind it shows. */
const Reveal = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const s = cue("Subscribe,"), pull = ramp(cue("remove.") - 10, cue("remove.") + 6), t = Math.max(0, f - (s - 12)), think = f < cue("forgot");
  const done = p(s + 4, 14), hx = mix(770, 830, pull);
  return (
    <Canvas>
      <g opacity={p(s - 10, 8)}><rect x={90} y={420} width={900} height={290} rx={20} fill={accent} /><T x={540} y={618 + Math.sin(f / 8) * 4} size={176} color={PAPER}>Subscribe</T></g>
      <Ground />
      {Array.from({ length: 48 }, (_, i) => {
        const r = Math.floor(i / 6), c = i % 6, key = r === 0 && c === 4, x = 100 + c * 110, y = G - 82 - r * 84 - 210 * 0;
        const wait = random(`w${i}`) * 5 + r, u = Math.max(0, t - wait), dx = ((random(`x${i}`) - 0.5) * 6 + (2 - c) * 1.5) * u, dy = r === 0 ? 0 : 0.95 * u * u;
        if (key || (r > 1 && u > 34)) return null;
        const low = r < 2, turn = (random(`r${i}`) - 0.5) * (low ? 1.2 : 5) * Math.min(u, 12);
        return <g key={i} opacity={low ? 1 : Math.min(1, (34 - u) / 8)} transform={`translate(${low ? 0 : dx} ${low ? 0 : Math.min(dy, G - 82 - y)}) rotate(${turn} ${x + 52} ${y + 40})`}><Brick x={x} y={y} w={106} h={80} n={2} fill={(r + c) % 3 === 0 ? SAND : PAPER} sw={7} /></g>;
      })}
      <g transform={`translate(${mix(540, 690, pull)} ${mix(G - 82, done > 0 ? mix(G - 82, 890, done) : G - 82, 1)})`}><Brick x={0} y={0} w={106} h={80} n={2} fill={accent} sw={7} /></g>
      <Fig x={mix(890, 900, pull)} y={G} h={370} face={done > 0.5 ? -0.3 : -1} lean={-18 * (1 - done)} mood={done > 0.3 ? "happy" : think ? "flat" : "oh"}
        l={done > 0 ? [mix(hx, 800, done), mix(1210, 925, done)] : [think ? 830 : mix(800, hx, pull), think ? 1120 : 1205]} r={[mix(950, 965, done), mix(1110, 930, done) + Math.sin(f / 6) * 8]} />
    </Canvas>
  );
};

export const scenes = [Open, Rules, Walls, Ideas, Stacks, Dial, Reveal];
