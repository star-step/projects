import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const PINK = "#FFB8D2", GREEN = "#06352B", RED = "#B00F3A", ROSE = "#E58BAE", WHITE = "#FFFFFF"; // the palette in script.json
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (k: number) => Math.min(1, Math.max(0, k));

/** Big type that lands slightly too big at frame `at` and is gone at `to`. */
const Type = ({ at = 0, to = Infinity, x = 64, y, size, fill = GREEN, anchor = "start", children }: {
  at?: number; to?: number; x?: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; children: ReactNode;
}) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f >= to - at) return null;
  return <text transform={`translate(${x} ${y}) scale(${[1.08, 1.03][f] ?? 1})`} fontSize={size} fontWeight={800} textAnchor={anchor}
    letterSpacing={size > 90 ? "-0.04em" : "-0.01em"} fill={fill}>{children}</text>;
};
const Field = ({ fill }: { fill: string }) => <rect width={1080} height={1300} fill={fill} />;

/** A dart seen from the side, its tip at the origin, pointing right. 300 units long at scale 1. */
const Dart = ({ x, y, s = 1, turn = 0, fill = RED, metal = GREEN }: { x: number; y: number; s?: number; turn?: number; fill?: string; metal?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
    <path d="M0 0 L-50 -4 V4 Z" fill={metal} />
    <rect x={-142} y={-11} width={94} height={22} rx={7} fill={metal} />
    <path d="M-128 -11 V11 M-112 -11 V11 M-96 -11 V11 M-80 -11 V11" stroke={PINK} strokeWidth={4} />
    <rect x={-212} y={-5} width={72} height={10} fill={metal} />
    <path d="M-196 0 L-232 -44 H-300 L-284 0 L-300 44 H-232 Z" fill={fill} />
    <path d="M-200 0 H-286" stroke={metal} strokeWidth={4} />
  </g>
);

/** One gust: a long line that ends in a curl, drawn on and blown off again. */
const Gust = ({ x, y, s = 1, flip = false, t, color = WHITE, width = 16 }: { x: number; y: number; s?: number; flip?: boolean; t: number; color?: string; width?: number }) => {
  const k = ((t % 1) + 1) % 1;
  return <path d="M0 0 C140 -46 260 46 400 0 C520 -38 560 -130 480 -152 C420 -166 388 -108 430 -84" pathLength={100} fill="none" stroke={color} strokeWidth={width}
    strokeLinecap="round" strokeDasharray="55 200" strokeDashoffset={lerp(54, -99, k)} transform={`translate(${x} ${y}) scale(${s} ${flip ? -s : s})`} />;
};

/** The board, face on, drawn to its real measurements in millimetres (wires left out). */
const sector = (r0: number, r1: number, i: number) => {
  const a = ((i * 18 - 99) * Math.PI) / 180, b = a + Math.PI / 10;
  const at = (r: number, t: number) => `${r * Math.cos(t)} ${r * Math.sin(t)}`;
  return `M${at(r0, a)} L${at(r1, a)} A${r1} ${r1} 0 0 1 ${at(r1, b)} L${at(r0, b)} A${r0} ${r0} 0 0 0 ${at(r0, a)} Z`;
};
const NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const Board = ({ hot }: { hot?: string }) => (
  <g>
    <circle r={225.5} fill={GREEN} />
    {NUMBERS.map((n, i) => {
      const dark = i % 2 === 0, t = ((i * 18 - 90) * Math.PI) / 180;
      return <g key={n}>
        <path d={sector(0, 170, i)} fill={dark ? "#0E4A3D" : WHITE} />
        <path d={sector(99, 107, i)} fill={dark ? (i === 0 && hot) || RED : "#4FA083"} />
        <path d={sector(162, 170, i)} fill={dark ? RED : "#4FA083"} />
        <text x={197 * Math.cos(t)} y={197 * Math.sin(t) + 11} fontSize={31} fontWeight={800} textAnchor="middle" fill={PINK}>{n}</text>
      </g>;
    })}
    <circle r={15.9} fill="#4FA083" /><circle r={6.35} fill={RED} />
  </g>
);

const Breeze = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const say = cue("say"), breeze = cue("breeze"), inside = cue("Indoors");
  const blown = frame >= breeze, k = blown ? p(breeze, 26) : 0;
  const fly = clamp(frame / breeze);
  return (
    <Canvas>
      <Field fill={blown && frame < inside ? GREEN : PINK} />
      <g transform="translate(900 860) scale(1.75)"><Board /></g>
      <Type to={say} x={54} y={440} size={282}>DARTS</Type>
      <Type at={say} to={breeze} x={54} y={440} size={196}>THERE'S A</Type>
      <Type at={breeze} to={inside} x={54} y={440} size={255} fill={PINK}>BREEZE</Type>
      <Type at={inside} x={54} y={440} size={212} fill={RED}>INDOORS</Type>
      <Dart x={lerp(360, 520, fly) + 40 * k} y={lerp(900, 850, fly) + 210 * k + Math.sin(frame / 5) * 8} s={1.05} turn={lerp(-9, 0, fly) + 34 * k + Math.sin(frame / 4) * 3 * (1 - k)} metal={frame >= breeze && frame < inside ? WHITE : GREEN} />
      {blown && [[20, 740, 1.3], [160, 760, 1.6], [-60, 1180, 1.5], [330, 1230, 1.2]].map(([x, y, s], i) =>
        <Gust key={i} x={x} y={y} s={s} flip={i === 1} t={(frame - breeze) / 44 + i * 0.13} color={frame < inside ? ROSE : WHITE} />)}
    </Canvas>
  );
};

/** One dot for 50 people. */
const Crowd = ({ n, cols, x, y, gap, r = 15, shown, fill }: { n: number; cols: number; x: number; y: number; gap: number; r?: number; shown: number; fill: string }) => {
  const frame = useCurrentFrame();
  return <>{Array.from({ length: n }, (_, i) => i < shown &&
    <circle key={i} cx={x + (i % cols) * gap} cy={y + Math.floor(i / cols) * gap + Math.sin(frame / 4 + i * 1.7) * 4} r={r} fill={fill} />)}</>;
};

const FullHall = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const fill = cue("fill"), london = cue("London"), num = cue("3,000"), far = cue("Far"), want = cue("wanted");
  return (
    <Canvas>
      <Field fill={GREEN} />
      <clipPath id="street"><rect width={1080} height={1300} /></clipPath>
      <Type to={fill} x={54} y={350} size={200} fill={PINK}>WORLD</Type>
      <Type to={fill} x={54} y={490} size={126} fill={WHITE}>CHAMPIONSHIP</Type>
      <Type at={fill} to={london} x={54} y={450} size={300} fill={PINK}>FULL</Type>
      <Type at={london} to={num} x={54} y={450} size={232} fill={PINK}>LONDON</Type>
      <Type at={num} to={far} x={54} y={450} size={350} fill={PINK}>3,000</Type>
      <Type at={far} to={want} x={54} y={450} size={300} fill={WHITE}>MORE</Type>
      <Type at={want} x={54} y={450} size={215} fill={WHITE}>LET US IN</Type>
      <rect x={250} y={560} width={580} height={360} fill={PINK} />
      <rect x={485} y={906} width={110} height={28} fill={frame >= far ? RED : PINK} />
      <Crowd n={60} cols={10} x={301} y={606} gap={53} r={17} shown={Math.ceil(lerp(8, 60, clamp(frame / num)))} fill={GREEN} />
      <g clipPath="url(#street)">{frame >= far && Array.from({ length: 84 }, (_, i) => {
        const row = Math.floor(i / 14), col = i % 14, k = p(far + row * 4 + (col % 3), 12), push = Math.abs(Math.sin(frame / 5 + i)) * 7;
        return <circle key={i} cx={130 + col * 63} cy={lerp(1400, 975 + row * 52, k) - push} r={17} fill={WHITE} opacity={k > 0 ? 1 : 0} />;
      })}</g>
      <Type at={num} x={1010} y={1270} size={44} anchor="end" fill={frame < far ? PINK : GREEN}>{frame < far ? "1 dot = 50 people" : ""}</Type>
    </Canvas>
  );
};

// Floor plans, 7.7 px to the metre. Old hall 62.8 x 43 m, new hall 116.6 x 55.11 m.
const M = 7.7, OLD = { w: 62.8 * M, h: 43 * M }, NEW = { w: 116.6 * M, h: 55.11 * M };
const Move = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const moved = cue("moved"), bigger = cue("bigger"), same = cue("same"), num = cue("5,000"), twice = cue("twice");
  const go = p(moved, 16), n = Math.ceil(100 * clamp((frame - num + 6) / 30));
  const x = 91, oldY = 500, newY = 850;
  return (
    <Canvas>
      <Field fill={PINK} />
      <Type to={moved} x={54} y={430} size={162}>THIS WINTER</Type>
      <Type at={moved} to={bigger} x={54} y={430} size={272}>MOVED</Type>
      <Type at={bigger} to={same} x={54} y={430} size={268} fill={RED}>BIGGER</Type>
      <Type at={same} to={num} x={54} y={430} size={170}>SAME ROOF</Type>
      <Type at={num} to={twice} x={54} y={430} size={350} fill={RED}>5,000</Type>
      <Type at={twice} x={54} y={430} size={220} fill={RED}>OVER 2×</Type>
      <rect x={x} y={oldY} width={OLD.w} height={OLD.h} fill={go > 0.5 ? ROSE : GREEN} />
      <rect x={x + 4} y={newY - 20 + 24} width={NEW.w - 8} height={NEW.h - 8} fill={GREEN} stroke={GREEN} strokeWidth={8} opacity={p(0, 10) * lerp(0.35, 1, go)} />
      {Array.from({ length: frame >= num - 6 ? 100 : 60 }, (_, i) => {
        const from = { x: x + 36 + (i % 10) * 45.5, y: oldY + 48 + Math.floor(i / 10) * 47 };
        const to = { x: x + 60 + (i % 20) * 40.9, y: newY + 72 + Math.floor(i / 20) * 72 };
        const old = i < 60;
        if (!old && i >= n) return null;
        const k = old ? p(moved + (i % 10), 20) : 1;
        return <circle key={i} cx={lerp(from.x, to.x, k)} cy={lerp(from.y, to.y, k) + Math.sin(frame / 4 + i * 1.7) * 4} r={15} fill={k < 0.4 ? PINK : old ? WHITE : PINK} />;
      })}
      <Type at={twice} x={x + 26} y={oldY + 150} size={96} fill={GREEN}>2,700 m²</Type>
      <Type at={twice} x={x + 26} y={oldY + 220} size={50} fill={GREEN}>old hall</Type>
      <Type at={twice} x={x + OLD.w + 30} y={oldY + 255} size={96} fill={RED}>6,426 m²</Type>
      <Type at={twice} x={x + OLD.w + 30} y={oldY + 320} size={50} fill={RED}>new hall</Type>
    </Canvas>
  );
};

// Cross-sections, 16 px to the metre: width, wall height and peak of each hall.
const hall = (w: number, wall: number, peak: number, cx: number, y: number, s = 16) =>
  `M${cx - (w * s) / 2} ${y} V${y - wall * s} Q${cx} ${y - (2 * peak - wall) * s} ${cx + (w * s) / 2} ${y - wall * s} V${y} Z`;
const Tall = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const tall = cue("tall"), twice = cue("twice"), air = cue("air"), still = cue("still");
  const up = lerp(0.42, 1, p(twice, 16)), base = 1130;
  return (
    <Canvas>
      <Field fill={GREEN} />
      <Type to={twice} x={54} y={430} size={330} fill={PINK}>PEAK</Type>
      <Type at={twice} to={tall} x={54} y={430} size={300} fill={PINK}>TWICE</Type>
      <Type at={tall} to={air} x={54} y={430} size={228} fill={PINK}>AS TALL</Type>
      <Type at={air} to={still} x={54} y={450} size={420} fill={WHITE}>AIR</Type>
      <Type at={still} x={54} y={430} size={196} fill={WHITE}>NOT STILL</Type>
      <clipPath id="big"><path d={hall(55.11, 14, 25, 540, base)} /></clipPath>
      <g transform={`translate(0 ${base}) scale(1 ${up}) translate(0 ${-base})`}><path d={hall(55.11, 14, 25, 540, base)} fill={PINK} /></g>
      {frame < air && <>
        <path d={hall(43, 7.6, 10.5, 540, base)} fill={ROSE} stroke={GREEN} strokeWidth={6} />
        <Type x={540} y={base - 62} size={56} anchor="middle">old hall</Type>
        <Type at={twice + 8} x={540} y={base - 250} size={64} anchor="middle" fill={RED}>new hall</Type>
      </>}
      {frame >= air && <g clipPath="url(#big)">
        {[[60, 940, 1.1], [420, 860, 1], [240, 1060, 1.3], [520, 1080, 1], [90, 1120, 1.2], [330, 960, 0.8]].map(([x, y, s], i) =>
          <Gust key={i} x={x + Math.sin(frame / 14 + i) * 20} y={y} s={s} flip={i % 2 === 1} t={(frame - air) / 52 + 0.3 + i * 0.17} color={i % 2 ? RED : GREEN} width={13} />)}
      </g>}
      <rect x={60} y={base} width={960} height={10} fill={PINK} />
      <Type x={70} y={1215} size={46} fill={PINK}>{frame < air ? "drawn to scale" : "illustration"}</Type>
    </Canvas>
  );
};

const Target = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const triple = cue("triple"), eight = cue("8"), one = cue("One"), darts = cue("darts"), side = cue("sideways");
  if (frame < one) {
    const k = p(triple, 26), s = lerp(1.6, 20, k), fy = lerp(0, 103, k);
    return (
      <Canvas>
        <Field fill={PINK} />
        <clipPath id="view"><rect y={530} width={1080} height={770} /></clipPath>
        <g clipPath="url(#view)"><g transform={`translate(540 ${915}) scale(${s}) translate(0 ${fy}) rotate(${(1 - k) * Math.sin(frame / 12) * 4})`}><Board hot={RED} /></g></g>
        <Type to={triple} x={54} y={440} size={360} fill={RED}>TINY</Type>
        <Type at={triple} to={eight} x={54} y={440} size={196}>TRIPLE 20</Type>
        <Type at={eight} x={54} y={440} size={360} fill={RED}>8 mm</Type>
        {frame >= eight && <g>
          <path d={`M540 ${lerp(915, 835, p(eight, 10))} V${lerp(915, 995, p(eight, 10))}`} stroke={WHITE} strokeWidth={16} />
          <path d="M500 835 H580 M500 995 H580" stroke={WHITE} strokeWidth={14} opacity={p(eight + 6, 6)} />
        </g>}
      </Canvas>
    );
  }
  const shake = Math.sin((frame - side) / 2.2) * Math.max(0, 7 - (frame - side) / 5);
  return (
    <Canvas>
      <Field fill={GREEN} />
      <Type at={one} to={darts} x={54} y={430} size={196} fill={PINK}>ONE SAID</Type>
      <Type at={darts} to={side} x={54} y={440} size={282} fill={PINK}>DARTS</Type>
      <Type at={side} x={54} y={430} size={188} fill={WHITE}>SIDEWAYS</Type>
      <rect x={900} y={540} width={110} height={620} rx={10} fill={PINK} />
      <rect x={884} y={540} width={16} height={620} fill={RED} />
      {[[660, -32], [820, 27], [970, -24]].map(([y, turn], i) => {
        const at = one + i * 9, k = p(at, 9), hit = k >= 1;
        return frame >= at && <Dart key={i} x={lerp(360, 906, k)} y={y} s={1.5} turn={hit && frame >= side ? turn + shake : lerp(0, turn, k) * 0.6 + (hit ? Math.sin(frame / 3 + i) : 0)} metal={WHITE} fill={i === 1 ? PINK : ROSE} />;
      })}
      <Type at={one} x={70} y={1278} size={46} fill={PINK}>illustration, seen from the side</Type>
    </Canvas>
  );
};

/** A ribbon on a pole: `wind` 1 blows it out flat, 0 lets it hang. */
const Ribbon = ({ x, y, wind, fill }: { x: number; y: number; wind: number; fill: string }) => {
  const f = useCurrentFrame();
  const pts = Array.from({ length: 15 }, (_, i) => {
    const u = i / 14;
    return { x: u * 350 * wind + (1 - wind) * 30, y: u * 400 * (1 - wind) + Math.sin(u * 8 - f / 3.2) * 34 * u * wind };
  });
  const top = pts.map((q) => `${q.x + (1 - wind) * 55} ${q.y}`), low = [...pts].reverse().map((q) => `${q.x - (1 - wind) * 25} ${q.y + 100 * wind}`);
  return <g transform={`translate(${x} ${y})`}><rect x={-16} y={-30} width={16} height={590} fill={GREEN} /><path d={`M${top.join(" L")} L${low.join(" L")} Z`} fill={fill} /></g>;
};

const Disagree = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const some = cue("Some"), org = cue("organizers"), good = cue("good"), they = cue("They"), cur = cue("curtain");
  if (frame < they) return (
    <Canvas>
      <Field fill={PINK} />
      <rect x={540} y={500} width={540} height={800} fill={frame >= some ? WHITE : PINK} />
      <Type to={some} x={54} y={420} size={166}>NOT AGREED</Type>
      <Type at={some} to={org} x={54} y={420} size={196}>NOTHING</Type>
      <Type at={org} to={good} x={54} y={420} size={154}>ORGANIZERS</Type>
      <Type at={good} x={54} y={420} size={142} fill={RED}>MOSTLY GOOD</Type>
      <Ribbon x={110} y={610} wind={1} fill={RED} />
      <g opacity={p(0, 6)}><Ribbon x={700} y={610} wind={lerp(1, 0.02, p(some, 20)) * (frame < some ? 0.8 : 1)} fill={GREEN} /></g>
      <Type x={100} y={1265} size={58} fill={RED}>felt it</Type>
      <Type at={some} x={610} y={1265} size={58}>felt nothing</Type>
    </Canvas>
  );
  const shut = p(cur - 4, 22);
  const Half = ({ dir }: { dir: 1 | -1 }) => <g transform={`translate(${540 + dir * lerp(470, 0, shut)} 0) scale(${dir} 1)`}>
    <rect y={590} width={490} height={596} fill="#8E0A2E" />
    {Array.from({ length: 8 }, (_, i) => {
      const w = 62, sway = Math.sin(frame / 7 + i * 0.9) * 10;
      return <path key={i} d={`M${i * w} 590 H${i * w + w + 1} L${i * w + w + 1 + sway} 1190 Q${i * w + w / 2 + sway} 1215 ${i * w + sway} 1190 Z`} fill={i % 2 ? RED : "#8E0A2E"} />;
    })}
  </g>;
  return (
    <Canvas>
      <Field fill={GREEN} />
      <Type at={they} to={cur} x={54} y={420} size={156} fill={PINK}>REPORTEDLY</Type>
      <Type at={cur} x={54} y={420} size={228} fill={PINK}>CURTAIN</Type>
      <clipPath id="door"><rect x={60} y={560} width={960} height={680} /></clipPath>
      <rect x={60} y={590} width={960} height={610} fill={PINK} />
      <g clipPath="url(#door)">
        {[[180, 790, 1.2], [260, 980, 1.3], [160, 1130, 1.2]].map(([x, y, s], i) => <Gust key={i} x={x} y={y} s={s} flip={i === 1} t={frame / 44 + i * 0.3} color={WHITE} />)}
        <Half dir={-1} /><Half dir={1} />
      </g>
      <rect x={40} y={560} width={1000} height={32} rx={16} fill={WHITE} />
    </Canvas>
  );
};

const Cloud = ({ x, y, s }: { x: number; y: number; s: number }) => <g transform={`translate(${x} ${y}) scale(${s})`} fill={WHITE}>
  <circle cx={-110} cy={10} r={75} /><circle cx={0} cy={-45} r={110} /><circle cx={115} cy={5} r={85} /><rect x={-170} y={5} width={350} height={82} rx={41} />
</g>;

const Weather = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const bigger = cue("bigger"), it = cue("It"), own = cue("own"), weather = cue("weather"), sub = cue("Subscribe"), small = cue("small"), huge = cue("huge");
  if (frame < sub) {
    const g = lerp(0.48, 1, p(bigger, 14)), c = p(own, 12);
    return (
      <Canvas>
        <Field fill={PINK} />
        <Type to={bigger} x={54} y={430} size={282}>DARTS</Type>
        <Type at={bigger} to={it} x={54} y={430} size={268}>BIGGER</Type>
        <Type at={it} to={weather} x={54} y={430} size={210}>AND ITS</Type>
        <Type at={weather} x={54} y={430} size={196} fill={RED}>WEATHER</Type>
        <g transform={`translate(540 1230) scale(${g}) translate(-540 -1230)`}><path d={hall(55.11, 14, 25, 540, 1230, 17)} transform="translate(0 -250)" fill={GREEN} /><rect x={71.5} y={970} width={937} height={260} fill={GREEN} /></g>
        <g transform="translate(540 1110) scale(0.42)"><Board /></g>
        {frame >= own && <>
          {Array.from({ length: 12 }, (_, i) => {
            const k = (frame / 24 + i * 0.37) % 1;
            return <path key={i} d="M0 0 l-14 44" transform={`translate(${390 + (i % 6) * 62 - k * 30} ${860 + k * 300})`} stroke={PINK} strokeWidth={10} strokeLinecap="round" opacity={c * (1 - k * k)} />;
          })}
          <Cloud x={540 + Math.sin(frame / 10) * 14} y={790} s={c} />
        </>}
      </Canvas>
    );
  }
  const grow = lerp(0.35, 0.6, p(small, 10)) + (frame >= huge - 4 ? lerp(0, 2.5, p(huge - 4, 14)) : 0);
  return (
    <Canvas>
      <Field fill={RED} />
      <Type at={sub} x={54} y={400} size={204} fill={WHITE}>Subscribe</Type>
      <Type at={sub + 10} x={62} y={510} size={48} fill={PINK}>See what changes when small goes huge.</Type>
      {[[40, 790, 1.2], [300, 1010, 1.1]].map(([x, y, s], i) => <Gust key={i} x={x} y={y} s={s} flip={i === 1} t={(frame - sub) / 48 + i * 0.4} color={PINK} />)}
      <Dart x={540 + 150 * grow + Math.sin(frame / 9) * 10} y={900 + Math.sin(frame / 7) * 14} s={grow} turn={-12 + Math.sin(frame / 8) * 4} fill={PINK} metal={WHITE} />
    </Canvas>
  );
};

export const scenes = [Breeze, FullHall, Move, Tall, Target, Disagree, Weather];
