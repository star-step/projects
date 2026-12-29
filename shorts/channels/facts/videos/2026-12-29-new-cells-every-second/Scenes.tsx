import { useId, type CSSProperties, type ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import script from "./script.json";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";

const { bg, ink, accent, muted } = script.palette;
const pale = "#F3FBF8", dent = "#8E0A2B";
const PER_FRAME = 330e9 / 86400 / 30;

/** Cells an average body has made since the first frame of the video. */
const useCellsMade = () => {
  const frame = useCurrentFrame();
  return Math.round(((useTiming().from + frame) * PER_FRAME) / 1000) * 1000;
};

const RedCell = ({ x, y, r, color = accent, core = dent }: { x: number; y: number; r: number; color?: string; core?: string }) => (
  <g transform={`translate(${x} ${y})`}><circle r={r} fill={color} /><circle r={r * 0.45} fill={core} /></g>
);

const Label = ({ x, y, w, size, color = ink, align = "center", opacity = 1, weight = 800, children }: {
  x: number; y: number; w: number; size: number; color?: string; align?: CSSProperties["textAlign"]; opacity?: number; weight?: number; children: ReactNode;
}) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, fontSize: size, fontWeight: weight, lineHeight: 1.05, textAlign: align, color, opacity, fontVariantNumeric: "tabular-nums" }}>{children}</div>
);

/** One cell pinches in two, again and again, until the frame is full. */
const Multiply = () => {
  const frame = useCurrentFrame();
  const made = useCellsMade();
  const p = useProgress();
  const step = 15;
  const generation = Math.min(6, Math.floor(frame / step));
  const t = generation === 6 ? 1 : p(generation * step, step);
  // Halve the box along its longer side each generation; a cell glides to its half.
  const place = (index: number, depth: number) => {
    let [x, y, w, h] = [90, 540, 900, 690];
    for (let d = depth - 1; d >= 0; d--) {
      const second = (index >> d) & 1;
      if (w > h) { w /= 2; x += second * w; } else { h /= 2; y += second * h; }
    }
    return { x: x + w / 2, y: y + h / 2, r: Math.min(w, h) * 0.42 };
  };
  const depth = Math.min(6, generation + 1);
  return (
    <>
      <Canvas>
        {Array.from({ length: 2 ** depth }, (_, i) => {
          const from = depth > generation ? place(i >> 1, depth - 1) : place(i, depth);
          const to = place(i, depth);
          const wobble = Math.sin(frame / 7 + i * 1.7) * 4;
          return <RedCell key={i} x={from.x + (to.x - from.x) * t} y={from.y + (to.y - from.y) * t + wobble} r={from.r + (to.r - from.r) * t} />;
        })}
      </Canvas>
      <Label x={40} y={255} w={1000} size={136}>{made.toLocaleString("en-US")}</Label>
      <Label x={70} y={410} w={940} size={50} weight={500}>new cells since you pressed play</Label>
    </>
  );
};

/** Kitchen scale; the pan is at y, the needle turns with the load. */
const KitchenScale = ({ x, y, load }: { x: number; y: number; load: number }) => (
  <g transform={`translate(${x} ${y + load * 12})`}>
    <path d="M-190 0 H190 C180 46 130 60 90 60 H-90 C-130 60 -180 46 -190 0 Z" fill={ink} />
    <g transform={`translate(0 ${-load * 12})`}>
      <rect x={-26} y={50} width={52} height={60} fill={ink} />
      <path d="M-130 100 H130 L175 420 H-175 Z" fill={ink} stroke={ink} strokeWidth={20} strokeLinejoin="round" />
      <circle cy={255} r={118} fill={pale} />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={-4} y={-108} width={8} height={22} fill={ink} transform={`translate(0 255) rotate(${-120 + i * 30})`} />)}
      <path d="M-9 0 L0 -88 L9 0 Z" fill={accent} transform={`translate(0 255) rotate(${-120 + load * 160})`} />
      <circle cy={255} r={16} fill={accent} />
    </g>
  </g>
);

const Kiwi = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse rx={122} ry={102} fill="#7A5230" />
    <ellipse rx={108} ry={89} fill="#86B83C" />
    <ellipse rx={36} ry={27} fill="#F2F3CF" />
    {Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return <ellipse key={i} cx={Math.cos(a) * 56} cy={Math.sin(a) * 44} rx={9} ry={4.5} fill={ink} transform={`rotate(${(a * 180) / Math.PI} ${Math.cos(a) * 56} ${Math.sin(a) * 44})`} />;
    })}
  </g>
);

const Weigh = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const pan = 840;
  const rows = [9, 8, 7, 6, 5, 4];
  const spots = rows.flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ x: 290 + (i - (n - 1) / 2) * 38, y: pan - 18 - row * 32 })));
  const pour = cue("day");
  const poured = p(0, pour + 10);
  const drop = Math.min(1, Math.max(0, (frame - cue("kiwi") + 12) / 12)) ** 2;
  const landed = frame - cue("kiwi");
  const load = landed < 0 ? 0 : 1 + 0.18 * Math.exp(-landed / 8) * Math.cos(landed / 2.5) - Math.exp(-landed / 3);
  return (
    <>
      <Canvas>
        <KitchenScale x={290} y={pan} load={poured} />
        <KitchenScale x={790} y={pan} load={load} />
        {spots.map((s, i) => {
          const start = (i / spots.length) * pour;
          const fall = Math.min(1, Math.max(0, (frame + 8 - start) / 11)) ** 2;
          return fall > 0 && <RedCell key={i} x={s.x} y={560 + (s.y + poured * 12 - 560) * fall} r={18} />;
        })}
        {drop > 0 && <Kiwi x={790} y={480 + (pan - 98 + load * 12 - 480) * drop} />}
      </Canvas>
      <Line at={cue("330")} y={330} size={140} color={accent}>330 billion</Line>
      <Line at={cue("billion")} y={450} size={56} weight={500}>new cells a day</Line>
    </>
  );
};

/** First 100 new cells, 86 of them blood; then the marrow that makes them. */
const Marrow = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const turn = cue("A");
  const out = p(turn - 4, 12), into = p(turn, 16);
  const blood = p(cue("nine"), 20);
  return (
    <>
      <Canvas>
        {out < 1 && (
          <g opacity={1 - out}>
            {Array.from({ length: 100 }, (_, i) => {
              const x = 153 + (i % 10) * 86, y = 440 + Math.floor(i / 10) * 86;
              const order = i / 100;
              const red = i < 86 && blood > order;
              return <RedCell key={i} x={x} y={y + Math.sin(frame / 7 + i) * 3} r={36} color={red ? accent : muted} core={red ? dent : bg} />;
            })}
          </g>
        )}
        {into > 0 && (
          <g opacity={into}>
            {Array.from({ length: 34 }, (_, i) => {
              const life = ((frame + random(`t${i}`) * 90) % 90) / 90;
              const x = 540 + (random(`x${i}`) - 0.5) * 460 + (random(`d${i}`) - 0.5) * 420 * life;
              return <g key={i} opacity={Math.min(1, (1 - life) * 4)}><RedCell x={x} y={1050 - life * 520} r={14 + 18 * Math.min(1, life * 3)} /></g>;
            })}
            <g fill={pale}>
              <rect x={210} y={975} width={660} height={170} />
              {[[200, 975], [200, 1145], [880, 975], [880, 1145]].map(([cx, cy]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={95} />)}
            </g>
            <rect x={250} y={1010} width={580} height={100} rx={50} fill={accent} />
            {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={292 + i * 50} cy={1060 + Math.sin(frame / 5 + i * 2) * 16} r={15} fill={dent} />)}
          </g>
        )}
      </Canvas>
      <div style={{ opacity: 1 - out }}>
        <Line at={cue("nine")} y={305} size={86} color={accent}>almost 9 in 10: blood</Line>
      </div>
      <div style={{ opacity: into }}>
        <Line at={turn} y={280} size={58} weight={500}>a red blood cell lasts</Line>
        <Line at={cue("four")} y={390} size={120} color={accent}>≈ 4 months</Line>
      </div>
    </>
  );
};

const BODY = "M-62 -640 C-62 -735 62 -735 62 -640 C62 -590 40 -560 34 -540 C120 -528 168 -500 172 -420 L186 -110 C188 -60 128 -60 126 -110 L112 -360 L104 -60 L98 330 C96 385 22 385 20 330 L6 0 H-6 L-20 330 C-22 385 -96 385 -98 330 L-104 -60 L-112 -360 L-126 -110 C-128 -60 -188 -60 -186 -110 L-172 -420 C-168 -500 -120 -528 -34 -540 C-40 -560 -62 -590 -62 -640 Z";

/** A body's worth of cells piles up over three months. */
const Refill = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const clip = useId();
  const top = 270, floor = 1240, s = 0.905;
  const fill = Math.min(1, 0.04 + (frame / (cue("entire") + 6)) * 0.96);
  const level = floor - (floor - top) * fill;
  return (
    <>
      <Canvas>
        <clipPath id={clip}><path d={BODY} transform={`translate(640 ${floor - 372 * s}) scale(${s})`} /></clipPath>
        <path d={BODY} transform={`translate(640 ${floor - 372 * s}) scale(${s})`} fill={muted} />
        <g clipPath={`url(#${clip})`}>
          <rect x={400} y={level + 14} width={480} height={1100} fill={dent} />
          {Array.from({ length: 13 * 32 }, (_, i) => {
            const row = Math.floor(i / 13), y = floor - row * 32;
            const x = 440 + (i % 13) * 34 + (row % 2) * 17;
            return y > level - 10 && <RedCell key={i} x={x} y={y + Math.sin(frame / 6 + i) * 3} r={17} />;
          })}
        </g>
        <rect x={300} y={top} width={10} height={floor - top} rx={5} fill={muted} />
        <rect x={300} y={level} width={10} height={floor - level} rx={5} fill={accent} />
        {[1, 2, 3].map((m) => <circle key={m} cx={305} cy={floor - ((floor - top) * m) / 3} r={20} fill={fill >= m / 3 ? accent : muted} />)}
      </Canvas>
      {[1, 2, 3].map((m) => (
        <Label key={m} x={45} y={floor - ((floor - top) * m) / 3 - 26} w={225} align="right" size={52} color={fill >= m / 3 ? accent : ink}>month&nbsp;{m}</Label>
      ))}
    </>
  );
};

const HEAD = "M350 1270 C350 1130 330 1050 280 960 C180 830 160 640 240 490 C330 340 520 285 670 330 C800 370 858 480 858 600 C858 650 878 690 912 770 C924 800 906 815 872 820 C876 850 880 860 866 882 C876 900 870 915 854 925 C860 995 834 1035 770 1035 C720 1035 690 1045 682 1085 L692 1270 Z";
const lobes = (cx: number, cy: number, rx: number, ry: number, n: number, depth: number) =>
  Array.from({ length: 181 }, (_, i) => {
    const a = (i / 180) * Math.PI * 2;
    const k = 1 - depth + depth * Math.abs(Math.sin((a * n) / 2));
    return `${i ? "L" : "M"}${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`;
  }).join(" ") + " Z";
const FOLDS = [
  "M330 560 C390 530 400 600 450 570 C480 550 470 500 510 480", "M560 455 C560 520 610 520 600 570 C592 610 540 600 530 640",
  "M700 540 C660 560 690 610 650 630 C620 645 610 690 650 710", "M340 660 C390 640 410 690 460 670 C500 655 500 720 560 712",
];

/** `lit` 0 to 1 colours the cortex. */
const Brain = ({ lit }: { lit: number }) => {
  const frame = useCurrentFrame();
  const outline = lobes(520, 595, 262, 192, 15, 0.1);
  const strokes = (color: string, width: number) => (
    <g fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <path d={outline} />{FOLDS.map((d) => <path key={d} d={d} />)}
    </g>
  );
  return (
    <g>
      <path d="M500 740 C510 850 480 900 470 1000 L540 1000 C550 900 570 830 580 740 Z" fill={muted} />
      <ellipse cx={400} cy={810} rx={105} ry={66} fill={muted} />
      <path d={outline} fill={pale} />
      {strokes(muted, 34)}
      <g opacity={lit}>{strokes(accent, 34)}</g>
      <g fill={pale} opacity={lit}>
        {Array.from({ length: 30 }, (_, i) => {
          const a = (i / 30) * Math.PI * 2 + 0.1, k = 0.9 + 0.1 * Math.abs(Math.sin((a * 15) / 2));
          return <circle key={i} cx={520 + Math.cos(a) * 262 * k} cy={595 + Math.sin(a) * 192 * k} r={5 + 4 * Math.max(0, Math.sin(frame / 5 + i * 2.4))} />;
        })}
      </g>
    </g>
  );
};

const Cortex = () => {
  const cue = useCue();
  const p = useProgress();
  const nod = 1 - p(0, 20);
  return (
    <>
      <Canvas>
        <g transform={`translate(0 ${nod * 40})`}><path d={HEAD} fill={ink} /><Brain lit={p(cue("nerve"), 20)} /></g>
      </Canvas>
      <Line at={cue("cortex")} y={245} size={72} color={accent}>cortex</Line>
      <Label x={330} y={1120} w={380} size={62} color={pale} opacity={p(cue("old"))}>as old<br />as you</Label>
    </>
  );
};

/** Carbon-14 in northern air, as a multiple of the level before the tests; the axis starts at zero. */
const AIR = [[1950, 1], [1955, 1], [1957, 1.08], [1959, 1.22], [1961, 1.23], [1962, 1.4], [1963.6, 1.83], [1965, 1.72], [1967, 1.62], [1970, 1.53], [1975, 1.38], [1980, 1.27], [1985, 1.2], [1990, 1.15], [1995, 1.11], [2000, 1.09]];
const X = (year: number) => 110 + ((year - 1950) / 50) * 860;
const Y = (level: number) => 1190 - level * 290;

const Bomb = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const clip = useId();
  const draw = p(cue("Cold"), Math.max(20, cue("stamp") - cue("Cold")));
  const up = p(cue("Cold") - 14, 16);
  const show = p(cue("Cold") - 4, 10);
  const squash = (2.6 - 1.6 * up) / (1.15 - 0.15 * up);
  const stamp = p(cue("stamp") - 5, 7);
  const line = AIR.map(([year, level], i) => `${i ? "L" : "M"}${X(year)} ${Y(level)}`).join(" ");
  return (
    <>
      <Canvas>
        <g transform={`translate(540 ${740 - 410 * up}) scale(${1.15 - 0.15 * up} ${2.6 - 1.6 * up}) translate(-540 -330)`}>
        {Array.from({ length: 27 }, (_, i) => {
          const x = 150 + i * 30, a = i * 0.5 + frame / 12, h = Math.sin(a) * 75;
          const front = Math.cos(a) > 0;
          return (
            <g key={i}>
              <line x1={x} x2={x} y1={330 - h} y2={330 + h} stroke={muted} strokeWidth={8} />
              <ellipse cx={x} cy={330 - h} rx={front ? 17 : 13} ry={(front ? 17 : 13) / squash} fill={accent} /><ellipse cx={x} cy={330 + h} rx={front ? 13 : 17} ry={(front ? 13 : 17) / squash} fill={ink} />
            </g>
          );
        })}
        </g>
        <g opacity={show}>
        <clipPath id={clip}><rect x={100} y={500} width={880 * Math.max(0.03, draw)} height={760} /></clipPath>
        <g clipPath={`url(#${clip})`}>
          <path d={`${line} L970 1190 L110 1190 Z`} fill={muted} />
          <path d={line} fill="none" stroke={ink} strokeWidth={12} strokeLinejoin="round" />
        </g>
        <rect x={100} y={1186} width={880} height={8} rx={4} fill={ink} />
        {stamp > 0 && (
          <g opacity={stamp}>
            <line x1={X(1975)} x2={X(1975)} y1={Y(1.38)} y2={1186} stroke={accent} strokeWidth={8} strokeDasharray="4 18" strokeLinecap="round" />
            <circle cx={X(1975)} cy={Y(1.38)} r={24} fill={accent} />
          </g>
        )}
        </g>
      </Canvas>
      <Label x={70} y={470} w={940} size={54} opacity={show}>carbon-14 in the air</Label>
      {[1950, 1975, 2000].map((year) => <Label key={year} x={X(year) - (year === 2000 ? 110 : year === 1950 ? 10 : 60)} y={1208} w={120} size={44} weight={500} opacity={show}>{year}</Label>)}
      <Label x={X(1963) - 260} y={590} w={560} size={46} weight={500} opacity={p(cue("tests"))}>1963: almost double</Label>
      <div style={{ position: "absolute", left: 640, top: 665, width: 340, padding: "16px 0", border: `9px solid ${accent}`, borderRadius: 16, color: accent, fontSize: 58, fontWeight: 800, textAlign: "center", lineHeight: 1, opacity: stamp, transform: `rotate(-6deg) scale(${1.7 - 0.7 * stamp})` }}>born 1975</div>
    </>
  );
};

/** The same life at four ages; the thread through the heads never breaks. */
const Lifetime = () => {
  const frame = useCurrentFrame();
  const made = useCellsMade();
  const cue = useCue();
  const p = useProgress();
  const people = [{ x: 150, s: 0.2, r: 46 }, { x: 360, s: 0.36, r: 50 }, { x: 625, s: 0.52, r: 54 }, { x: 895, s: 0.51, r: 54 }];
  const floor = 1010;
  const heads = people.map((q) => ({ x: q.x, y: floor - 1000 * q.s - (q.r - 62 * q.s) }));
  const thread = p(cue("thinking"), 45);
  const clip = useId();
  return (
    <>
      <Canvas>
        {people.map(({ x, s, r }, i) => {
          const body = <path d={BODY} transform={`translate(${x} ${floor - 370 * s}) scale(${s})`} fill={muted} />;
          return (
            <g key={x}>
              <clipPath id={`${clip}${i}`}>{body}</clipPath>
              {body}
              <g clipPath={`url(#${clip}${i})`}>
                {Array.from({ length: Math.round(170 * s) }, (_, j) => {
                  const life = (frame / 80 + random(`l${i}${j}`)) % 1;
                  return <RedCell key={j} x={x + (random(`a${i}${j}`) - 0.5) * 360 * s} y={floor - random(`b${i}${j}`) * 900 * s} r={(6 + 14 * s) * Math.sin(life * Math.PI)} />;
                })}
              </g>
              <circle cx={x} cy={heads[i].y} r={r} fill={ink} />
              <path d={lobes(x, heads[i].y - 4, r * 0.72, r * 0.56, 9, 0.14)} fill={thread > 0 && thread >= i / 3 - 0.02 ? accent : muted} />
            </g>
          );
        })}
        <path d={heads.map((q, i) => `${i ? "L" : "M"}${q.x} ${q.y - 4}`).join(" ")} pathLength={1} strokeDasharray={`${thread} 2`} fill="none" stroke={accent} strokeWidth={12} strokeLinejoin="round" opacity={thread > 0 ? 1 : 0} />
        <rect x={70} y={floor + 6} width={940} height={10} rx={5} fill={ink} />
      </Canvas>
      <Line at={cue("blood")} y={260} size={62}>blood: a few months old</Line>
      <Line at={cue("thinking")} y={345} size={62} color={accent}>cortex: as old as you</Line>
      <Label x={40} y={1060} w={1000} size={106}>{made.toLocaleString("en-US")}</Label>
      <Label x={70} y={1185} w={940} size={48} weight={500}>new cells since you pressed play</Label>
    </>
  );
};

export const scenes = [Multiply, Weigh, Marrow, Refill, Cortex, Bomb, Lifetime];
