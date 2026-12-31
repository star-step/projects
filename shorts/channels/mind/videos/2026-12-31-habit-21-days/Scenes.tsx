import type { CSSProperties, ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

const SHEET = "#FBF9FF", TINT = "#CDC2EA";
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = (t: number) => t * t * (3 - 2 * t);
type P = [number, number];
type Mouth = "smile" | "oh" | "flat" | "none";

const ink = { get stroke() { return palette.ink; }, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Ease from 0 to 1 between two frames. */
const useRamp = () => {
  const f = useCurrentFrame();
  return (a: number, b: number) => smooth(interpolate(f, [a, b], [0, 1], clamp));
};

/** Feet at (x, y). `run` swings arms and legs; `over` is drawn on the head, in units of its radius. */
const Figure = ({ id, x, y, h, dir = 1, l, r, mouth = "smile", run = 0, pace = 4, tilt = 0, head = SHEET, over }: {
  id: string; x: number; y: number; h: number; dir?: 1 | -1; l?: P; r?: P; mouth?: Mouth; run?: number; pace?: number; tilt?: number; head?: string; over?: ReactNode;
}) => {
  const f = useCurrentFrame(), step = Math.floor(f / 6);
  const w = (i: number) => (random(`${id}-${step}-${i}`) - 0.5) * 4;
  const R = 0.12 * h, sw = 9 * Math.sqrt(h / 400), ph = f / pace;
  const lift = Math.abs(Math.sin(ph)) * 0.03 * h * run;
  const hip = y - 0.41 * h - lift, neck = y - 0.75 * h - lift + Math.sin(f / 11 + random(id) * 6) * h * 0.005, sh = neck + 0.06 * h;
  const lean = 0.05 * h * run * dir;
  const leg = (s: number) => {
    const c = Math.sin(ph + (s > 0 ? Math.PI : 0)), u = Math.max(0, Math.cos(ph + (s > 0 ? Math.PI : 0)));
    const fx = x + mix(s * 0.075 * h, c * 0.17 * h * dir, run), fy = y - u * 0.1 * h * run;
    return `M${x} ${hip} Q${(x + fx) / 2 + dir * 0.06 * h * run + w(s + 1)} ${(hip + fy) / 2} ${fx} ${fy}`;
  };
  const arm = (hand: P | undefined, s: number) => {
    const c = Math.sin(ph + (s > 0 ? 0 : Math.PI));
    const [hx, hy] = hand ?? [x + mix(s * 0.11 * h, lean + c * 0.16 * h * dir, run), mix(y - 0.4 * h, sh + 0.17 * h - Math.abs(c) * 0.05 * h, run)];
    return `M${x + lean} ${sh} Q${(x + lean + hx) / 2 + s * 0.03 * h + w(s + 5)} ${(sh + hy) / 2 + 0.09 * h} ${hx} ${hy}`;
  };
  return (
    <g {...ink} strokeWidth={sw} fill="none">
      <path d={leg(-1)} /><path d={leg(1)} />
      <path d={`M${x} ${hip} Q${x + w(3)} ${(hip + neck) / 2} ${x + lean} ${neck}`} />
      <path d={arm(l, -1)} /><path d={arm(r, 1)} />
      <g transform={`translate(${x + lean} ${neck}) rotate(${tilt}) translate(0 ${-R}) scale(${(dir * R) / 50} ${R / 50})`} strokeWidth={(sw * 50) / R}>
        <circle r={50} fill={head} />
        {mouth !== "none" && <>
          <circle cx={6} cy={-9} r={5.5} fill={palette.ink} stroke="none" /><circle cx={31} cy={-9} r={5.5} fill={palette.ink} stroke="none" />
          {mouth === "oh" ? <ellipse cx={20} cy={20} rx={8} ry={11} fill={palette.ink} stroke="none" />
            : <path d={mouth === "smile" ? "M4 15 Q20 34 36 12" : "M8 20 H32"} strokeWidth={6} />}
        </>}
        {over}
      </g>
    </g>
  );
};

const Text = ({ x, y, size, p = 1, color = palette.ink, weight = 800, align = "left", children }: {
  x: number; y: number; size: number; p?: number; color?: string; weight?: 500 | 800; align?: "left" | "center" | "right"; children: ReactNode;
}) => {
  const style: CSSProperties = {
    position: "absolute", left: x, top: y, fontSize: size, fontWeight: weight, color, lineHeight: 1, whiteSpace: "nowrap",
    letterSpacing: size > 90 ? "-0.03em" : 0, opacity: p, fontVariantNumeric: "tabular-nums",
    transform: `translate(${{ left: "0", center: "-50%", right: "-100%" }[align]}, ${(1 - p) * 22}px)`,
  };
  return <div style={style}>{children}</div>;
};

const Ground = ({ y, a = 0, b = 1080 }: { y: number; a?: number; b?: number }) =>
  <path d={`M${a} ${y} H${b}`} stroke={palette.muted} strokeWidth={6} strokeLinecap="round" />;

/** Bandage strips wound round a head, one after another. */
const STRIPS = ["M-46 -20 Q0 -44 46 -20", "M-50 2 Q0 -16 50 2", "M-47 22 Q0 6 47 22", "M-34 38 Q0 24 34 38", "M-26 -44 Q10 0 44 28"];
const Bandage = ({ t }: { t: number }) => (
  <>{STRIPS.map((d, i) => {
    const k = Math.max(0, Math.min(1, t * STRIPS.length - i));
    return k > 0 && <g key={i} fill="none">
      <path d={d} pathLength={1} strokeDasharray={`${k} 2`} strokeWidth={21} strokeLinecap="butt" />
      <path d={d} pathLength={1} strokeDasharray={`${k} 2`} strokeWidth={14} stroke={SHEET} strokeLinecap="butt" />
    </g>;
  })}</>
);

/** The rule hangs on the wall; then the person under it gets bandaged. */
const Rule = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const day = Math.round(interpolate(f, [0, cue("21") + 8], [12, 21], clamp));
  const wrap = ramp(cue("plastic") - 4, cue("surgery,") + 10), doc = ramp(cue("started") - 6, cue("plastic") + 2);
  const flip = f < cue("21") + 8 ? (f % 3) / 3 : 1, dx = mix(1230, 655, doc);
  return (
    <>
      <Canvas>
        <g {...ink} strokeWidth={10} transform={`rotate(${Math.sin(f / 14) * 1.2} 540 240)`}>
          <rect x={322} y={392} width={436} height={330} rx={14} fill={TINT} />
          <rect x={310} y={376} width={436} height={330} rx={14} fill={SHEET} />
          <rect x={310} y={330} width={436} height={76} rx={14} fill={palette.accent} />
          <path d="M410 305 V360 M646 305 V360" strokeWidth={14} />
        </g>
        <Ground y={1270} />
        <Figure id="patient" x={330} y={1270} h={470} mouth={wrap > 0.15 ? "none" : "smile"} tilt={Math.sin(f / 5) * 3 * wrap * (1 - wrap) * 4}
          over={<><Bandage t={wrap} />{wrap > 0.95 && <><circle cx={6} cy={-9} r={6} fill={palette.ink} stroke="none" /><circle cx={31} cy={-9} r={6} fill={palette.ink} stroke="none" /></>}</>}
          l={[235, mix(1000, 1075, wrap)]} r={[425, mix(1000, 1075, wrap)]} />
        <Figure id="doc" x={dx} y={1270} h={500} dir={-1} run={doc > 0.01 && doc < 0.97 ? 0.6 : 0} head={SHEET}
          l={doc > 0.95 ? [mix(590, 402, Math.sin(wrap * Math.PI)), mix(1085, 900 + Math.sin(f / 2) * 14, Math.sin(wrap * Math.PI))] : undefined}
          over={<><path d="M-50 -14 Q-52 -62 0 -62 Q52 -62 50 -14 Z" fill={TINT} /><path d="M-10 6 H46 Q44 42 20 46 Q-6 42 -10 6 Z" fill={TINT} /></>} mouth="flat" />
      </Canvas>
      <Text x={70} y={210} size={74} p={p(-14)}>The “21-day” habit rule</Text>
      <div style={{ position: "absolute", left: 0, top: 0, transform: `translateY(${(1 - flip) * -10}px)` }}>
        <Text x={528} y={440} size={250} align="center" color={palette.accent}>{day}</Text>
      </div>
    </>
  );
};

/** A patient meets the mirror; below, the story is handed down a line of people. */
const Retold = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const days = Math.round(interpolate(f, [cue("about") - 6, cue("days") + 6], [1, 21], clamp));
  const off = ramp(cue("patients"), cue("21") + 6), calm = f > cue("new");
  const at = interpolate(f, [cue("Retelling"), cue("habits.") + 4], [0, 3], clamp);
  const row = p(cue("Retelling") - 16, 14), xs = [165, 415, 665, 915], bx = mix(200, 800, at / 3);
  const now = Math.floor(at), changed = at > 1.7;
  return (
    <>
      <Canvas>
        <Ground y={850} a={70} b={1010} />
        <g {...ink} strokeWidth={10}>
          <path d="M640 850 L690 790 M930 850 L880 790" />
          <ellipse cx={785} cy={610} rx={165} ry={215} fill={SHEET} />
          <path d="M690 560 L760 470 M705 640 L745 588" stroke={TINT} strokeWidth={12} />
        </g>
        <Figure id="pat" x={370} y={850} h={430} mouth={off < 0.9 ? "none" : calm ? "smile" : "oh"} over={<Bandage t={1 - off} />}
          r={[mix(480, 470, off), calm ? 690 : 560 + Math.sin(f / 5) * 10]} />
        <clipPath id="glass"><ellipse cx={785} cy={610} rx={160} ry={210} /></clipPath>
        <g clipPath="url(#glass)"><Figure id="refl" x={800} y={930} h={470} dir={-1} mouth={off < 0.9 ? "none" : calm ? "smile" : "oh"} over={<Bandage t={1 - off} />}
          l={[690, calm ? 750 : 610 + Math.sin(f / 5) * 10]} /></g>
        <g>
          <Ground y={1272} a={70} b={1010} />
          {xs.map((x, i) => <Figure key={x} id={`r${i}`} x={x} y={1272} h={225} mouth={now === i && at < 3 ? "oh" : "smile"} head={changed && i >= 2 ? palette.accent : SHEET}
            tilt={now === i ? Math.sin(f / 3) * 5 : 0} />)}
          <g {...ink} strokeWidth={7} fill={changed ? palette.accent : SHEET} opacity={row} transform={`translate(${bx} ${965 - Math.abs(Math.sin(at * Math.PI)) * 16})`}>
            <path d="M-20 32 L-35 62 L14 34" /><rect x={-130} y={-45} width={260} height={80} rx={34} />
            <path d="M-22 31 H12" stroke={changed ? palette.accent : SHEET} strokeWidth={9} />
          </g>
        </g>
      </Canvas>
      <Text x={70} y={210} size={110} p={p(-14)}>1960</Text>
      <Text x={1010} y={218} size={96} p={p(cue("about") - 6)} align="right" color={palette.accent}>{days} {days === 1 ? "day" : "days"}</Text>
      <Text x={1010} y={322} size={48} p={p(cue("new") - 4)} align="right" weight={500}>to get used to a new face</Text>
      <div style={{ position: "absolute", left: bx, top: 937 - Math.abs(Math.sin(at * Math.PI)) * 16, transform: "translateX(-50%)", fontSize: 44, fontWeight: 800, lineHeight: 1, whiteSpace: "nowrap", opacity: row, color: changed ? SHEET : palette.ink }}>
        {changed ? "a new habit" : "a new face"}
      </div>
    </>
  );
};

/** 96 people, each with a score that climbs at its own speed. */
const Volunteers = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const start = cue("96") - 10, n = Math.round(interpolate(f, [start, cue("people") + 12], [0, 96], clamp));
  const acts = 1;
  const score = Math.max(0, f - cue("scored") + 4);
  const sip = (Math.sin(f / 9) + 1) / 2;
  return (
    <>
      <Canvas>
        {Array.from({ length: 96 }, (_, i) => {
          const x = 110 + (i % 16) * 57.3, y = 520 + Math.floor(i / 16) * 82, on = i < n, line = on ? palette.ink : TINT;
          const fill = 1 - Math.exp(-score / (14 + random(`v${i}`) * 60));
          return (
            <g key={i} {...ink} stroke={line} strokeWidth={4.5} fill="none">
              <path d={`M${x} ${y - 38} V${y - 18} M${x} ${y - 18} L${x - 8} ${y} M${x} ${y - 18} L${x + 8} ${y} M${x - 11} ${y - 22} L${x} ${y - 34} L${x + 11} ${y - 22}`} />
              <circle cx={x} cy={y - 48} r={10} fill={on ? SHEET : "none"} />
              <path d={`M${x + 19} ${y} v${-56 * fill}`} stroke={palette.accent} strokeWidth={8} strokeLinecap="butt" />
            </g>
          );
        })}
        <Ground y={1262} />
        <g opacity={Math.min(1, acts * 1.5 + 0.0)}>
          <Figure id="drink" x={210} y={1262} h={270} tilt={-14 * sip} mouth={sip > 0.6 ? "none" : "smile"} r={[262, mix(1130, 1050, sip)]} />
          <g transform={`translate(${mix(276, 268, sip)} ${mix(1118, 1040, sip)}) rotate(${-55 * sip})`} {...ink} strokeWidth={6}><path d="M-14 -24 L-10 22 H12 L16 -24 Z" fill={SHEET} /><path d="M-11 0 L-9 19 H11 L13 0 Z" fill={palette.muted} stroke="none" /></g>
          <Figure id="eat" x={530} y={1262} h={270} mouth={Math.sin(f / 4) > 0 ? "oh" : "flat"} r={[592, 1085]} />
          <g transform={`translate(604 ${1064 + Math.sin(f / 6) * 3})`} {...ink} strokeWidth={6}><path d="M0 -14 C-10 -26 -30 -18 -26 4 C-24 24 -8 28 0 22 C8 28 24 24 26 4 C30 -18 10 -26 0 -14 Z" fill={palette.muted} /><path d="M0 -14 Q2 -26 10 -32" fill="none" /></g>
          <Figure id="run" x={850} y={1262} h={270} run={1} pace={3} />
        </g>
      </Canvas>
      <Text x={70} y={215} size={62} p={p(-14) * (1 - p(start - 4, 8))}>Testing real habits, in London</Text>
      <Text x={66} y={205} size={190} p={p(start, 8)} color={palette.accent}>{n}</Text>
      <Text x={330} y={225} size={62} p={p(cue("people") - 4)}>people, one daily</Text>
      <Text x={330} y={300} size={62} p={p(cue("picked") - 4)}>habit each</Text>
      <Text x={330} y={377} size={40} p={p(cue("scored") - 4)} color={palette.accent}>bars: how automatic (illustration)</Text>
    </>
  );
};

/** Three runners on one scale of days. */
const DAY = 3.5, X0 = 90;
const Tracks = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const lanes = [
    { d: 66, y: 610, a: cue("middle") - 6, b: cue("66") + 6, name: "middle", c: palette.accent },
    { d: 18, y: 870, a: cue("quickest") - 4, b: cue("18.") + 2, name: "quickest", c: palette.ink },
    { d: 254, y: 1130, a: cue("slowest") - 4, b: cue("254.") + 4, name: "slowest", c: palette.ink },
  ];
  const end = X0 + 84 * DAY, rule = X0 + 21 * DAY, late = p(cue("course") - 6);
  return (
    <>
      <Canvas>
        <path d={`M${rule} 372 V1230`} stroke={palette.muted} strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" />
        <path d={`M${end} 972 V1230`} stroke={palette.muted} strokeWidth={6} opacity={late} strokeLinecap="round" />
        {lanes.map(({ d, y, a, b, c }, i) => {
          const t = ramp(a, b), x = X0 + d * DAY * t, solid = Math.min(x, end);
          return (
            <g key={d}>
              <path d={`M${X0} ${y} H${X0 + 254 * DAY}`} stroke={TINT} strokeWidth={20} strokeLinecap="round" />
              {t > 0 && <path d={`M${X0} ${y} H${solid}`} stroke={c} strokeWidth={20} strokeLinecap="round" />}
              {x > end && <path d={`M${end + 18} ${y} H${x}`} stroke={c} strokeWidth={20} strokeDasharray="22 16" />}
              <Figure id={`k${i}`} x={x} y={y - 12} h={170} run={t > 0.01 && t < 0.99 ? 1 : 0} pace={[3, 2.2, 3.4][i]} mouth={t >= 0.99 ? "smile" : i === 2 && t > 0.5 ? "oh" : "flat"} head={t >= 0.99 && i === 0 ? palette.accent : SHEET}
                l={t >= 0.99 ? [x - 34, y - 175 + Math.sin(f / 4) * 6] : undefined} r={t >= 0.99 ? [x + 34, y - 175 - Math.sin(f / 4) * 6] : undefined} />
            </g>
          );
        })}
      </Canvas>
      <Text x={70} y={215} size={70} p={p(-14)}>Days until it felt automatic</Text>
      <Text x={rule} y={318} size={46} align="center" p={p(-6)} color={palette.muted}>21</Text>
      <Text x={400} y={430} size={150} p={p(cue("66") - 4, 9)} color={palette.accent}>66</Text>
      <Text x={606} y={505} size={56} p={p(cue("66") + 2, 9)}>middle result</Text>
      <Text x={250} y={722} size={120} p={p(cue("18.") - 4, 9)}>18</Text>
      <Text x={418} y={772} size={56} p={p(cue("18.") + 2, 9)}>quickest</Text>
      <Text x={890} y={985} size={120} p={p(cue("254.") - 4, 9)} align="right">254</Text>
      <Text x={660} y={1035} size={56} p={p(cue("slowest") + 2, 9)} align="right">slowest</Text>
      <Text x={end + 16} y={1168} size={42} p={late} weight={500} color={palette.ink}>after day 84: an estimate</Text>
    </>
  );
};

/** Two piles of calendar pages, one page a day, drawn to the same scale. */
const Piles = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const G = 1265, H = 8.4, grow = ramp(cue("came") - 12, cue("59") + 4), top1 = G - 66 * H, n = 59 * grow;
  const top2 = G - n * H, done = p(cue("59") + 2, 10);
  const pile = (x: number, count: number, c: string, id: string) => Array.from({ length: Math.ceil(count) }, (_, i) =>
    <rect key={i} x={x + (random(`${id}${i}`) - 0.5) * 12} y={G - (i + 1) * H} width={290} height={H - 2.4} rx={2} fill={c} />);
  return (
    <>
      <Canvas>
        <Ground y={G + 4} />
        {pile(130, 66, palette.muted, "a")}{pile(660, n, palette.accent, "b")}
        <path d={`M70 ${G - 21 * H} H1010`} stroke={palette.ink} strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" />
        <Figure id="first" x={275} y={top1} h={250} mouth={done > 0.5 ? "smile" : "flat"} r={done > 0 ? [mix(302, 372, done), mix(top1 - 100, top1 - 195 + Math.sin(f / 4) * 12, done)] : undefined} />
        <Figure id="second" x={805} y={top2} h={250} dir={-1} mouth={grow < 1 ? "oh" : "smile"} l={done > 0 ? [mix(778, 708, done), mix(top2 - 100, top2 - 195 - Math.sin(f / 4) * 12, done)] : undefined} />
      </Canvas>
      <Text x={275} y={283} size={48} align="center" p={p(-14)} weight={500}>first study</Text>
      <Text x={275} y={338} size={96} align="center" p={p(-14)} color={palette.muted}>66</Text>
      <Text x={805} y={238} size={48} align="center" p={p(cue("trial") - 4)} weight={500}>later trial</Text>
      <Text x={805} y={293} size={48} align="center" p={p(cue("192") - 4)} weight={500}>192 people</Text>
      <Text x={805} y={350} size={150} align="center" p={p(cue("59") - 4, 9)} color={palette.accent}>59</Text>
      <Text x={540} y={G - 21 * H - 62} size={46} align="center" p={p(-14)}>21</Text>
    </>
  );
};

/** Soap above, treadmill below. */
const Matter = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp();
  const gym = ramp(cue("Going") - 6, cue("Going") + 8), belt = Math.max(0, f - cue("Going")), rub = Math.sin(f / 2.5) * 12, water = p(cue("hand") - 6, 8);
  return (
    <>
      <Canvas>
        <Ground y={720} a={70} b={1010} />
        <g {...ink} strokeWidth={9}>
          <path d="M440 545 H650 Q640 622 575 622 H515 Q450 622 440 545 Z" fill={SHEET} /><path d="M528 622 V718 M562 622 V718" fill="none" />
          <path d="M625 545 V445 Q625 405 580 405 Q545 405 545 440" fill="none" strokeWidth={16} />
          {water > 0 && [0, 1, 2].map((i) => <path key={i} d={`M${534 + i * 11} 455 v${72 * water}`} stroke={palette.muted} strokeWidth={6} strokeDasharray="16 10" strokeDashoffset={-f * 5} />)}
        </g>
        <Figure id="wash" x={360} y={720} h={420} l={[525 + rub, 505]} r={[545 - rub, 512]} />
        {water > 0 && Array.from({ length: 7 }, (_, i) => {
          const t = ((f + i * 9) % 60) / 60;
          return <circle key={i} cx={535 + (random(`s${i}`) - 0.5) * 120 + Math.sin(t * 6 + i) * 10} cy={500 - t * 190} r={8 + random(`q${i}`) * 13} fill={SHEET} {...ink} strokeWidth={4} opacity={1 - t} />;
        })}
        <g>
          <Ground y={1272} a={70} b={1010} />
          <g {...ink} strokeWidth={9} fill="none">
            <path d="M610 1235 L650 985 M610 1000 L690 970" strokeWidth={13} />
            <rect x={170} y={1212} width={460} height={44} rx={22} fill={SHEET} />
            <path d="M195 1212 H605" stroke={palette.muted} strokeWidth={8} strokeDasharray="34 22" strokeDashoffset={belt * 11} />
          </g>
          <Figure id="gym" x={390} y={1206} h={370} run={gym} pace={2.6} mouth={gym > 0.5 ? "oh" : "flat"} />
          {[0, 1].map((i) => { const t = ((f + i * 11) % 22) / 22; return <path key={i} d={`M${345 - t * 70} ${860 - Math.sin(t * 3) * 40} q-9 13 0 18 q9 -5 0 -18`} fill={palette.muted} stroke="none" opacity={(1 - t) * gym} />; })}
        </g>
      </Canvas>
      <Text x={70} y={215} size={62} p={p(-14)}>No single magic number</Text>
      <Text x={1010} y={430} size={104} align="right" p={p(cue("weeks.") - 4, 9)}>weeks</Text>
      <Text x={1010} y={545} size={46} align="right" p={p(cue("washing") - 4)} weight={500}>hand washing</Text>
      <Text x={1010} y={845} size={104} align="right" p={p(cue("months.") - 4, 9)} color={palette.accent}>months</Text>
      <Text x={1010} y={785} size={46} align="right" p={p(cue("gym") - 2)} weight={500}>going to the gym</Text>
    </>
  );
};

/** The road to 66, one post a day, and a finish line put up too soon. */
const Road = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress(), ramp = useRamp(), { frames } = useTiming();
  const px = (d: number) => 90 + d * 13.4, G = 1240;
  const walk = ramp(0, cue("22,") + 8), go = interpolate(f, [cue("Subscribe,") + 14, frames], [0, 1], clamp);
  const x = px(mix(mix(15, 22, walk), 34, go)), fall = ramp(cue("22,"), cue("late.") + 4), early = p(cue("early.") - 5, 10);
  const roll = ramp(cue("Subscribe,") - 7, cue("Subscribe,") + 6), out = 1 - p(cue("Subscribe,") - 9, 7);
  const moving = (walk > 0.02 && walk < 0.98) || go > 0;
  return (
    <>
      <Canvas>
        <Ground y={G} />
        {Array.from({ length: 67 }, (_, d) => <path key={d} d={`M${px(d)} ${G} v${d % 7 === 0 ? 34 : 20}`} stroke={px(d) <= x ? palette.accent : palette.muted} strokeWidth={5} strokeLinecap="round" />)}
        <g {...ink} strokeWidth={9} transform={`rotate(${-82 * fall} ${px(21) - 70} ${G})`}>
          <path d={`M${px(21) - 70} ${G} V${G - 440}`} fill="none" />
          <rect x={px(21) - 215} y={G - 480} width={290} height={110} rx={12} fill={SHEET} />
          <text x={px(21) - 70} y={G - 404} textAnchor="middle" fontSize={62} fontWeight={800} fill={palette.ink} stroke="none">21: done</text>
        </g>
        <g {...ink} strokeWidth={10}>
          <path d={`M${px(66)} ${G} V${mix(G - 330, 470, roll)}`} fill="none" />
          {roll < 0.05 && <path d={`M${px(66)} ${G - 325} Q${px(66) - 60} ${G - 335 + Math.sin(f / 5) * 10} ${px(66) - 130} ${G - 285} Q${px(66) - 60} ${G - 262 + Math.sin(f / 5) * 10} ${px(66)} ${G - 245} Z`} fill={palette.accent} />}
          {roll >= 0.05 && <path d={`M${px(66)} 480 Q${px(66) - 440 * roll} ${480 + Math.sin(f / 7) * 22} ${px(66) - 880 * roll} 480 V740 Q${px(66) - 440 * roll} ${740 + Math.sin(f / 7) * 22} ${px(66)} 740 Z`} fill={palette.accent} />}
        </g>
        <Figure id="walker" x={x} y={G - 6} h={330} run={moving ? 0.55 : 0} pace={5} mouth={early > 0.5 || roll > 0 ? "smile" : fall > 0.1 ? "oh" : "flat"}
          l={early > 0.2 && !moving ? [x - 70, G - 335 + Math.sin(f / 4) * 8] : undefined} r={early > 0.2 && !moving ? [x + 70, G - 335 - Math.sin(f / 4) * 8] : undefined} />
      </Canvas>
      <Text x={70} y={215} size={170} p={p(-14) * out} color={palette.accent}>Day 22</Text>
      <Text x={74} y={410} size={84} p={p(cue("late.") - 6) * out}>not late</Text>
      <Text x={74} y={510} size={84} p={early * out}>early</Text>
      <Text x={px(66)} y={G - 385} size={56} align="center" p={p(-10) * out}>66</Text>
      <Text x={534} y={548} size={150} align="center" p={p(cue("Subscribe,") + 2, 9)} color={SHEET}>Subscribe</Text>
    </>
  );
};

export const scenes = [Rule, Retold, Volunteers, Tracks, Piles, Matter, Road];
