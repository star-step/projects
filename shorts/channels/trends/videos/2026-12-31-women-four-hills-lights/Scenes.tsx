import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const DAY = "#FF6A1F", NIGHT = "#101010", SNOW = "#FFFFFF", DIM = "#2E2E2E";
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Big type that lands slightly too big at frame `at` and is gone at `to`. */
const Card = ({ at = 0, to = Infinity, x = 64, y, size, fill = SNOW, anchor = "start", children }: {
  at?: number; to?: number; x?: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; children: ReactNode;
}) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f >= to - at) return null;
  return <text transform={`translate(${x} ${y}) scale(${[1.08, 1.03][f] ?? 1})`} fontSize={size} fontWeight={800} textAnchor={anchor}
    letterSpacing={size > 90 ? "-0.04em" : "-0.01em"} fill={fill}>{children}</text>;
};

const Sky = ({ fill = DAY }: { fill?: string }) => <rect width={1080} height={1290} fill={fill} />;

const HILL = "M40 0 H86 C180 130 260 262 380 262 V300 C520 310 620 540 800 590 L960 596 V700 H40 Z";
/** Side view of a jumping hill: run-up, take-off, landing slope. 960 x 700 units before scaling. */
const Hill = ({ x, y, s, fill = SNOW }: { x: number; y: number; s: number; fill?: string }) => (
  <path d={HILL} transform={`translate(${x} ${y}) scale(${s})`} fill={fill} />
);
const bez = (a: number, b: number, c: number, d: number, t: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
const LAND = { x: bez(380, 520, 620, 800, 0.7), y: bez(300, 310, 540, 590, 0.7) };
const flight = (k: number) => ({
  x: (1 - k) ** 2 * 380 + 2 * (1 - k) * k * 540 + k * k * LAND.x,
  y: (1 - k) ** 2 * 262 + 2 * (1 - k) * k * 235 + k * k * LAND.y,
});

/** A jumper in flight, leaning over the skis. The origin is at the boots. */
const Jumper = ({ x, y, s, turn = 0, fill = NIGHT, skis = NIGHT }: { x: number; y: number; s: number; turn?: number; fill?: string; skis?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d="M-95 22 L120 -12 Q136 -16 142 -30" stroke={skis} strokeWidth={11} />
    <path d="M0 0 L62 -46 L128 -76" stroke={fill} strokeWidth={27} />
    <path d="M122 -72 L52 -26" stroke={fill} strokeWidth={14} />
    <circle cx={158} cy={-92} r={22} fill={fill} />
  </g>
);

/** Floodlight mast standing on `y`, with a lamp panel of 12. */
const Mast = ({ x, y, h, s = 1, on, pole = SNOW }: { x: number; y: number; h: number; s?: number; on: boolean; pole?: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M${-9 * s} 0 L${-5 * s} ${-h} H${5 * s} L${9 * s} 0 Z`} fill={pole} />
    <rect x={-62 * s} y={-h - 60 * s} width={124 * s} height={92 * s} rx={6 * s} fill={on ? SNOW : DIM} stroke={pole} strokeWidth={5 * s} />
    {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={(-42 + (i % 4) * 28) * s} cy={-h + (-40 + Math.floor(i / 4) * 26) * s} r={10 * s} fill={on ? DAY : NIGHT} />)}
  </g>
);

const Opening = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const dark = cue("dark"), hill = cue("hill"), women = cue("women"), out = cue("out"), four = cue("Four");
  const night = frame >= dark;
  const slide = p(women, 18), t = Math.min(0.94, slide);
  return (
    <Canvas>
      <Sky fill={night ? NIGHT : DAY} />
      <Card to={dark} x={50} y={500} size={400} fill={NIGHT}>ONE</Card>
      <Card at={dark} to={hill} x={50} y={500} size={360} fill={DAY}>DARK</Card>
      <Card at={hill} to={women} x={50} y={500} size={400}>HILL</Card>
      <Card at={women} to={out} x={54} y={450} size={236}>WOMEN</Card>
      <Card at={out} to={four} x={50} y={500} size={400} fill={DAY}>OUT</Card>
      <Card at={four} x={56} y={400} size={236}>FOUR</Card>
      <Card at={four} x={56} y={620} size={236} fill={DAY}>HILLS</Card>
      {frame < four && <Hill x={lerp(60, 30, Math.min(1, frame / 60))} y={620} s={1} fill={night ? DIM : SNOW} />}
      {frame >= women && frame < four && <g>
        <Jumper x={lerp(150, 250, t)} y={lerp(700, 826, t)} s={0.8} turn={lerp(56, 36, t)} fill={SNOW} skis={SNOW} />
        {frame >= out && <g transform={`translate(500 770) scale(${p(out, 6)})`}>
          <circle r={105} fill={DAY} stroke={NIGHT} strokeWidth={12} /><rect x={-68} y={-20} width={136} height={40} fill={NIGHT} />
        </g>}
      </g>}
      {frame >= four && [0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${66 + i * 238} ${940 + lerp(80, 0, p(four + i * 4, 8))})`} opacity={p(four + i * 4, 4)}>
        <Hill x={0} y={-120} s={0.24} fill={i === 2 ? DIM : SNOW} />
        {i === 2 && <path d={HILL} transform="translate(0 -120) scale(0.24)" fill="none" stroke={DAY} strokeWidth={22} />}
      </g>)}
    </Canvas>
  );
};

const Flight = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const year = cue("1953"), women = cue("Women"), first = cue("first"), flew = cue("flew"), num = cue("134");
  const k = Math.min(1, Math.max(0, (frame - flew) / Math.max(18, num - flew + 8)));
  const run = Math.min(1, Math.max(0, (frame - women) / (flew - women)));
  const at = frame < flew ? { x: lerp(95, 370, run), y: bez(0, 130, 262, 262, run) + 0 } : flight(k);
  const inrun = { x: bez(86, 180, 260, 380, run), y: bez(0, 130, 262, 262, run) };
  const pos = frame < flew ? inrun : at;
  return (
    <Canvas>
      {frame < women ? <>
        <Sky fill={SNOW} />
        <Card to={year} x={50} y={520} size={420} fill={NIGHT}>MEN</Card>
        <Card at={year} x={54} y={500} size={400} fill={DAY}>1953</Card>
        <Hill x={30} y={600} s={1} fill={NIGHT} />
        <Jumper x={lerp(330, 640, frame / women)} y={lerp(780, 860, (frame / women) ** 2)} s={1.25} turn={lerp(-8, 14, frame / women)} fill={DAY} skis={DAY} />
      </> : <>
        <Sky />
        <Card at={women} to={first} x={54} y={450} size={236} fill={NIGHT}>WOMEN</Card>
        <Card at={first} to={num} x={50} y={500} size={350} fill={NIGHT}>FIRST</Card>
        <Card at={num} x={50} y={500} size={400} fill={NIGHT}>134<tspan fontSize={220}> m</tspan></Card>
        <Hill x={30} y={600} s={1} />
        {frame >= flew && <path d={`M${380 + 30} ${862} ` + Array.from({ length: 21 }, (_, i) => { const f = flight((i / 20) * k); return `L${f.x + 30} ${f.y + 600}`; }).join(" ")}
          fill="none" stroke={NIGHT} strokeWidth={10} strokeDasharray="4 22" strokeLinecap="round" />}
        <Jumper x={pos.x + 30} y={pos.y + 588} s={0.95} turn={frame < flew ? lerp(58, 8, run) : lerp(4, 38, k)} />
        {frame >= num && k >= 1 && <circle cx={LAND.x + 30} cy={LAND.y + 600} r={lerp(10, 26, p(num + 8, 10))} fill={DAY} stroke={NIGHT} strokeWidth={8} />}
      </>}
    </Canvas>
  );
};

const Map = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const two = cue("two"), de = cue("Germany"), but = cue("But"), aus = cue("Austria"), prob = cue("problem");
  const tile = (i: number) => {
    const x = i % 2 ? 550 : 70, y = i < 2 ? 520 : 910;
    const german = i < 2, bad = i === 2 && frame >= prob;
    const on = german ? frame >= two + i * 5 : frame >= aus && !bad;
    const shake = bad ? Math.sin((frame - prob) * 1.4) * 12 * Math.max(0, 1 - (frame - prob) / 16) : 0;
    return <g key={i} transform={`translate(${x + shake} ${y})`}>
      <rect width={460} height={360} fill={bad ? NIGHT : on ? DAY : DIM} stroke={bad ? DAY : "none"} strokeWidth={10} />
      <Hill x={24} y={50} s={0.42} fill={bad ? DIM : on ? SNOW : palette.muted} />
      {german && on && <Jumper x={290 + Math.sin(frame / 9 + i) * 10} y={140 + Math.cos(frame / 9 + i) * 6} s={0.62} turn={6} />}
      {bad && <text x={330} y={250} textAnchor="middle" fontSize={280} fontWeight={800} fill={DAY}>?</text>}
    </g>;
  };
  return (
    <Canvas>
      <Card to={two} x={54} y={420} size={236}>WOMEN</Card>
      <Card at={two} to={de} x={54} y={440} size={270} fill={DAY}>2 OF 4</Card>
      <Card at={de} to={but} x={54} y={420} size={190}>GERMANY</Card>
      <Card at={but} to={aus} x={54} y={440} size={320}>BUT</Card>
      <Card at={aus} to={prob} x={54} y={420} size={210}>AUSTRIA</Card>
      <Card at={prob} x={54} y={420} size={182} fill={DAY}>PROBLEM</Card>
      <g opacity={lerp(0.7, 1, p(0, 8))}>{[0, 1, 2, 3].map(tile)}</g>
    </Canvas>
  );
};

const Sunset = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const men = cue("men"), but = cue("But"), jan = cue("January"), sets = cue("sets"), half = cue("half");
  if (frame < but) return (
    <Canvas>
      <Sky />
      <Card x={54} y={400} size={190} fill={NIGHT}>SAME DAY</Card>
      <g transform={`translate(${lerp(-300, 0, p(0, 8))} 0)`}>
        <rect x={0} y={520} width={1010} height={330} fill={NIGHT} />
        <text x={64} y={762} fontSize={220} fontWeight={800} letterSpacing="-0.04em" fill={SNOW}>WOMEN</text>
      </g>
      {frame >= men && <g transform={`translate(${lerp(500, 0, p(men, 8))} 0)`}>
        <rect x={70} y={890} width={1010} height={330} fill={SNOW} />
        <text x={1010} y={1132} textAnchor="end" fontSize={220} fontWeight={800} letterSpacing="-0.04em" fill={NIGHT}>+ MEN</text>
      </g>}
    </Canvas>
  );
  const k = Math.min(1, (frame - but) / (half + 4 - but)), night = frame >= half + 4;
  return (
    <Canvas>
      <Sky fill={night ? NIGHT : SNOW} />
      {!night && <circle cx={lerp(330, 760, k)} cy={lerp(700, 1230, k * k)} r={210} fill={DAY} clipPath="url(#sky)" />}
      <clipPath id="sky"><rect width={1080} height={1200} /></clipPath>
      <path d="M0 1290 V1090 L170 930 L300 1040 L470 860 L640 1060 L790 960 L1080 1130 V1290 Z" fill={night ? DIM : NIGHT} />
      <Card at={but} to={jan} x={54} y={440} size={320} fill={NIGHT}>BUT</Card>
      <Card at={jan} to={sets} x={54} y={400} size={205} fill={NIGHT}>JANUARY</Card>
      <Card at={sets} to={half} x={54} y={400} size={186} fill={NIGHT}>SUN SETS</Card>
      {frame >= half && <Card at={half} x={50} y={560} size={400} fill={night ? DAY : NIGHT}>4:30</Card>}
      {night && [[140, 700], [420, 760], [700, 690], [930, 790], [560, 660], [860, 640]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7 + 3 * Math.sin(frame / 6 + i * 2)} fill={SNOW} />)}
    </Canvas>
  );
};

const OnlyOne = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const only = cue("only"), no = cue("no"), day = cue("There"), both = cue("both");
  if (frame < day) return (
    <Canvas>
      <Card to={only} x={54} y={420} size={236}>4 HILLS</Card>
      <Card at={only} to={no} x={54} y={410} size={160} fill={DAY}>INNSBRUCK</Card>
      <Card at={no} x={54} y={410} size={186}>NO LIGHTS</Card>
      <rect y={1230} width={1080} height={12} fill={palette.muted} />
      {[0, 1, 3, 2].map((i) => {
        const x = 165 + i * 250, on = i !== 2 && frame >= i * 4;
        return <g key={i}>
          {on && <path d={`M${x - 50} 700 L${x + 50} 700 L${x + 118} 1230 H${x - 118} Z`} fill={DAY} opacity={0.85 + 0.1 * Math.sin(frame / 4 + i)} />}
          <Mast x={x} y={1230} h={570} on={on} s={1.3} pole={i === 2 ? palette.muted : SNOW} />
          {i === 2 && frame >= only && <rect x={x - 118} y={lerp(560, 540, p(only, 6))} width={236} height={680} fill="none" stroke={DAY} strokeWidth={12} strokeDasharray="36 22" strokeDashoffset={-frame * 2} />}
        </g>;
      })}
    </Canvas>
  );
  const k = Math.min(1, (frame - day) / (both - day + 6));
  return (
    <Canvas>
      <Card at={day} to={both} x={54} y={420} size={186}>DAYLIGHT</Card>
      <Card at={both} x={54} y={420} size={176} fill={DAY}>RAN OUT</Card>
      <clipPath id="left"><rect x={0} y={520 + 700 * k * 0.86} width={1080} height={720} /></clipPath>
      <circle cx={540} cy={880} r={330} fill={DIM} />
      <circle cx={540} cy={880} r={330} fill={DAY} clipPath="url(#left)" />
    </Canvas>
  );
};

const Lights = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const seven = cue("seven"), lamps = cue("120"), cost = cue("over"), on = cue("On"), women = cue("women"), men = cue("men");
  if (frame < lamps) return (
    <Canvas>
      <Card to={seven} x={54} y={440} size={320}>UP</Card>
      <Card at={seven} x={54} y={420} size={196} fill={DAY}>7 MASTS</Card>
      <rect y={1230} width={1080} height={12} fill={palette.muted} />
      {Array.from({ length: 7 }, (_, i) => <Mast key={i} x={120 + i * 140} y={1230} h={lerp(60, 520 + (i % 2) * 70, p(i * 4, 12))} on={false} />)}
    </Canvas>
  );
  if (frame < on) return (
    <Canvas>
      <Card at={lamps} to={cost} x={50} y={470} size={400} fill={DAY}>120</Card>
      <Card at={cost} x={54} y={360} size={150}>over</Card>
      <Card at={cost} x={54} y={510} size={176} fill={DAY}>€4 MILLION</Card>
      {Array.from({ length: 120 }, (_, i) => {
        const lit = frame >= lamps + i / 5;
        return <circle key={i} cx={115 + (i % 12) * 77.3} cy={600 + Math.floor(i / 12) * 69} r={lit ? 28 + 2 * Math.sin(frame / 4 + i) : 18} fill={lit ? DAY : DIM} />;
      })}
    </Canvas>
  );
  // One afternoon, 1 pm to 7 pm, to scale.
  const X = (h: number) => 70 + ((h - 13) / 6) * 940, sunset = X(16 + 35 / 60);
  const now = frame < men ? lerp(X(13), X(15.5), p(on, Math.max(10, women - on))) : lerp(X(15.5), X(17.75), p(men, 12));
  const Flag = ({ h, y, label, time, at, fill }: { h: number; y: number; label: string; time: string; at: number; fill: string }) => frame < at ? null : <g>
    <rect x={X(h) - 6} y={y} width={12} height={880 - y} fill={fill} />
    <Card at={at} x={X(h) - 22} y={y + 60} size={84} fill={fill} anchor="end">{label}</Card>
    <Card at={at} x={X(h) - 22} y={y + 136} size={70} fill={fill} anchor="end">{time}</Card>
  </g>;
  return (
    <Canvas>
      <Card at={on} y={390} size={205} x={54}>JAN 2</Card>
      <rect x={70} y={880} width={sunset - 70} height={230} fill={DAY} />
      <rect x={sunset} y={880} width={1010 - sunset} height={230} fill={DIM} />
      <circle cx={(70 + sunset) / 2} cy={995} r={62} fill={SNOW} />
      <path d={`M935 940 a58 58 0 1 0 30 98 a48 48 0 1 1 -30 -98 Z`} fill={SNOW} />
      <Flag h={15.5} y={480} label="WOMEN" time="3:30 pm" at={women} fill={DAY} />
      <Flag h={17.75} y={660} label="MEN" time="5:45 pm" at={men} fill={SNOW} />
      <rect x={now - 9} y={860} width={18} height={270} fill={SNOW} />
      <text x={sunset} y={1210} textAnchor="middle" fontSize={62} fontWeight={800} fill={SNOW}>sunset</text>
      <path d={`M${sunset} 1112 l-18 34 h36 Z`} fill={SNOW} />
    </Canvas>
  );
};

const End = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const hill = cue("hill"), light = cue("light"), sw = cue("switch"), sub = cue("Subscribe"), change = cue("change");
  const on = frame >= sw;
  if (frame < sub) return (
    <Canvas>
      <Sky fill={on ? DAY : NIGHT} />
      <Card to={hill} x={54} y={420} size={250}>READY</Card>
      <Card at={hill} to={light} x={50} y={450} size={330}>HILL</Card>
      <Card at={light} to={sw} x={54} y={440} size={300} fill={DAY}>LIGHT</Card>
      <Card at={sw} x={54} y={420} size={240} fill={NIGHT}>SWITCH</Card>
      {frame < light ? <>
        <Hill x={30} y={600} s={1} fill={DIM} />
        <Jumper x={lerp(140, 185, Math.min(1, frame / light))} y={lerp(655, 730, Math.min(1, frame / light))} s={0.95} turn={54} fill={SNOW} skis={SNOW} />
      </> : <g transform="translate(540 880)">
        <rect x={-230} y={-340} width={460} height={680} rx={36} fill={SNOW} />
        <circle cy={-285} r={16} fill={palette.muted} /><circle cy={285} r={16} fill={palette.muted} />
        <rect x={-105} y={-210} width={210} height={420} rx={18} fill={NIGHT} />
        <rect x={-85} y={on ? lerp(0, -190, p(sw, 3)) : 0} width={170} height={190} rx={12} fill={DAY} />
      </g>}
    </Canvas>
  );
  const k = ((frame - sub) % 75) / 75, f = flight(k);
  return (
    <Canvas>
      <Card at={sub} x={54} y={400} size={200} fill={DAY}>Subscribe</Card>
      <Card at={change} x={60} y={510} size={76}>See what had to change.</Card>
      {[[815, 1290, 560], [940, 1290, 490]].map(([x, y, h], i) => <g key={i}>
        <path d={`M${x - 60} ${y - h} L${x + 40} ${y - h} L${i ? 760 : 560} 1200 L${i ? 420 : 250} ${i ? 960 : 880} Z`} fill={DAY} opacity={0.22 + 0.04 * Math.sin(frame / 5 + i)} />
      </g>)}
      <Hill x={30} y={590} s={1} />
      <Mast x={815} y={1190} h={460} on s={0.95} />
      <Mast x={945} y={1190} h={390} on s={0.95} />
      <Jumper x={f.x + 30} y={f.y + 575} s={0.9} turn={lerp(4, 38, k)} fill={DAY} skis={DAY} />
    </Canvas>
  );
};

export const scenes = [Opening, Flight, Map, Sunset, OnlyOne, Lights, End];
