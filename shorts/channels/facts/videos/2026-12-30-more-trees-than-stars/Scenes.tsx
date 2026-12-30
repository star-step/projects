import type { CSSProperties } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress } from "../../../../src/kit";

const DARK = "#1A0A2B";
const LEAF = "#5DB34A";
const PINE = "#2F8558";
const BARK = "#D98A4E";
const STAR = "#FFD86B";
const green = (i: number) => [palette.accent, LEAF, PINE][i % 3];

const text = (style: CSSProperties): CSSProperties => ({ position: "absolute", fontWeight: 800, lineHeight: 1, letterSpacing: "-0.02em", ...style });
const wobble = (frame: number, i: number) => Math.sin(frame / 14 + i * 1.7) * 1.6;

/** A tree standing on (0, 0), about 200 units high. */
const Tree = ({ kind, color }: { kind: number; color: string }) => (
  <g>
    <rect x={-9} y={-70} width={18} height={72} fill={BARK} />
    {kind === 0 && <path d="M0 -205L62 -112H34L78 -44H-78L-34 -112H-62Z" fill={color} />}
    {kind === 1 && <g fill={color}><circle cx={0} cy={-142} r={58} /><circle cx={-40} cy={-98} r={42} /><circle cx={40} cy={-98} r={42} /></g>}
    {kind === 2 && <ellipse cx={0} cy={-122} rx={46} ry={82} fill={color} />}
  </g>
);

const Star = ({ x, y, r, color = STAR, opacity = 1 }: { x: number; y: number; r: number; color?: string; opacity?: number }) => (
  <path transform={`translate(${x} ${y}) scale(${r})`} opacity={opacity} fill={color}
    d="M0 -1Q0.16 -0.16 1 0Q0.16 0.16 0 1Q-0.16 0.16 -1 0Q-0.16 -0.16 0 -1Z" />
);

/** Stars everywhere except behind the words, which fill `clear` (left, top, right, bottom). */
const Sky = ({ count, bottom, seed, clear }: { count: number; bottom: number; seed: string; clear: [number, number, number, number] }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const x = 30 + random(`${seed}x${i}`) * 1020, y = 190 + random(`${seed}y${i}`) * (bottom - 190);
        if (x > clear[0] && y > clear[1] && x < clear[2] && y < clear[3]) return null;
        return <Star key={i} x={x} y={y} r={8 + random(`${seed}r${i}`) * 15} opacity={0.7 + 0.3 * Math.sin(frame / 7 + i * 2.1)} />;
      })}
    </g>
  );
};

/** Rows of trees fill the land until it is a wall of green under the sky. */
const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const start = cue("Earth") - 6;
  return (
    <>
      <Canvas>
        <Sky count={80} bottom={660} seed="open" clear={[170, 245, 910, 560]} />
        <path d="M0 900Q540 800 1080 900V1920H0Z" fill={DARK} />
        {Array.from({ length: 5 }, (_, row) => Array.from({ length: 9 }, (_, i) => {
          const n = row * 9 + i;
          const first = n % 4 === 1;
          const s = first ? 1 : p(start + (i * 3 + row * 5), 12);
          const x = -20 + i * 140 + (row % 2) * 60 - 20;
          return (
            <g key={n} transform={`translate(${x} ${930 + row * 85}) rotate(${wobble(frame, n)}) scale(${(0.95 + row * 0.1) * s})`}>
              <Tree kind={(n * 7 + row) % 3} color={green(n * 5 + row)} />
            </g>
          );
        }))}
      </Canvas>
      <Line at={0} y={330} size={132} color={palette.accent}>more trees</Line>
      <Line at={cue("star")} y={470} size={132} color={STAR}>than stars</Line>
    </>
  );
};

/** A spiral of stars that turns slowly. */
const Galaxy = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const turn = frame / 260;
  return (
    <>
      <Canvas>
        <g transform="translate(540 620)">
          {[1, 0.72, 0.46].map((k, i) => <ellipse key={k} rx={430 * k} ry={250 * k} fill={palette.muted} opacity={0.16 + i * 0.1} />)}
          {Array.from({ length: 260 }, (_, i) => {
            const t = Math.sqrt((i + 1) / 260);
            const a = (i % 2) * Math.PI + t * 6.2 + turn + (random(`a${i}`) - 0.5) * 0.75;
            const r = 45 + t * 385 + (random(`r${i}`) - 0.5) * 30;
            return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r * 0.58} r={3 + random(`s${i}`) * 6} fill={i % 5 ? palette.ink : STAR} />;
          })}
          <ellipse rx={74} ry={50} fill={STAR} />
        </g>
      </Canvas>
      <Line at={cue("100")} y={1010} size={150} color={STAR}>100 to 400</Line>
      <Line at={cue("100") + 5} y={1135} size={92}>billion stars</Line>
      <Line at={cue("estimate")} y={1230} size={48} weight={500}>estimate for the Milky Way</Line>
    </>
  );
};

/** One symbol is 10 billion: 40 stars against 304 trees. Ten stars are the low estimate, the rest the high one. */
const Grid = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const COLS = 20, step = 46, left = 103;
  const from = cue("About") - 4;
  const shown = interpolate(frame, [from, from + 34], [0, 316], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pulse = p(cue("highest"), 10) * (1 - p(cue("highest") + 24, 14));
  return (
    <>
      <Canvas>
        {Array.from({ length: 40 }, (_, i) => (
          <Star key={i} x={left + (i % COLS) * step} y={376 + Math.floor(i / COLS) * 46 } r={(20 + 5 * pulse) * p(i * 0.4, 8)} opacity={0.85 + 0.15 * Math.sin(frame / 6 + i)} />
        ))}
        {Array.from({ length: 304 }, (_, i) => i < shown && (
          <g key={i} transform={`translate(${left + (i % COLS) * step} ${672 + Math.floor(i / COLS) * 35.5}) rotate(${wobble(frame, i) * 2}) scale(${Math.min(1, (shown - i) / 12) * 0.162})`}>
            <Tree kind={0} color={i % 3 ? palette.accent : LEAF} />
          </g>
        ))}
      </Canvas>
      <div style={text({ left: 80, top: 265, fontSize: 66, color: STAR })}>400 billion stars</div>
      <div style={text({ left: 80, top: 515, fontSize: 104, color: palette.accent, opacity: p(cue("3")) })}>3 trillion trees</div>
      <Line at={0} y={1258} size={42} weight={500}>one symbol = 10 billion</Line>
    </>
  );
};

/** A forest from above. A satellite scans it, then patches are counted on the ground. */
const Survey = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const scan = p(cue("satellite") - 6, 10);
  const swap = p(cue("Then") - 4, 12);
  const x = 540 + Math.sin((frame - cue("satellite")) / 24) * 300;
  const count = p(cue("over") - 4, 10);
  const plots = [[170, 800], [450, 930], [740, 790]];
  return (
    <>
      <Canvas>
        <clipPath id="land"><rect x={70} y={700} width={940} height={480} rx={36} /></clipPath>
        <rect x={70} y={700} width={940} height={480} rx={36} fill={DARK} />
        <g clipPath="url(#land)">
          {Array.from({ length: 126 }, (_, i) => {
            const cx = 80 + (i % 14) * 71 + (random(`px${i}`) - 0.5) * 26, cy = 715 + Math.floor(i / 14) * 58 + (random(`py${i}`) - 0.5) * 22;
            return <g key={i}><circle cx={cx} cy={cy} r={30 + random(`pr${i}`) * 9 + wobble(frame, i) * 0.6} fill={green(Math.floor(random(`pc${i}`) * 3))} /><circle cx={cx - 8} cy={cy - 8} r={9} fill={palette.ink} opacity={0.22} /></g>;
          })}
          <path d={`M${x} 480L${x - 150} 1200H${x + 150}Z`} fill={STAR} opacity={0.42 * scan} />
        </g>
        <path d={`M${x} 480L${x - 46} 700H${x + 46}Z`} fill={STAR} opacity={0.42 * scan} />
        <g transform={`translate(${x} ${450 - (1 - scan) * 90}) rotate(${Math.sin(frame / 20) * 5})`} opacity={scan}>
          <rect x={-150} y={-26} width={96} height={52} fill={palette.muted} /><rect x={54} y={-26} width={96} height={52} fill={palette.muted} />
          <path d="M-102 -26V26M102 -26V26" stroke={palette.bg} strokeWidth={6} />
          <path d="M-54 0H54" stroke={palette.ink} strokeWidth={10} />
          <rect x={-36} y={-42} width={72} height={84} rx={10} fill={palette.ink} /><circle cy={48} r={18} fill={STAR} />
        </g>
        {plots.map(([px, py], i) => {
          const s = p(cue("over") - 4 + i * 7, 10);
          return (
            <g key={px} transform={`translate(${px + 85} ${py + 85}) scale(${s})`}>
              <rect x={-85} y={-85} width={170} height={170} fill={palette.bg} fillOpacity={0.72} stroke={palette.ink} strokeWidth={10} />
              <path d="M-42 4L-12 36L44 -34" pathLength={1} fill="none" stroke={palette.accent} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 2" strokeDashoffset={1 - p(cue("over") + 6 + i * 7, 10)} opacity={s > 0.6 ? 1 : 0} />
            </g>
          );
        })}
      </Canvas>
      <div style={{ opacity: 1 - swap }}>
        <Line at={0} y={330} size={62} weight={500}>before 2015</Line>
        <Line at={cue("400")} y={450} size={128} color={STAR}>400 billion</Line>
        <Line at={cue("trees")} y={565} size={76}>trees, it was thought</Line>
      </div>
      <div style={{ opacity: count }}>
        <Line at={cue("over")} y={315} size={76} color={palette.accent}>over 400,000 counts</Line>
      </div>
      <Line at={0} y={1240} size={42} weight={500}>illustration</Line>
    </>
  );
};

/** Each tree is one billion: 15 fall, 5 grow. */
const Leak = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  return (
    <>
      <Canvas>
        {[0, 1].map((r) => <rect key={r} x={70} y={640 + r * 215} width={940} height={10} fill={palette.muted} />)}
        <rect x={70} y={1200} width={940} height={10} fill={palette.muted} />
        {Array.from({ length: 15 }, (_, i) => {
          const row = i < 8 ? 0 : 1, col = row ? i - 8 : i;
          const f = interpolate(frame, [cue("lose") + i * 2.2, cue("lose") + i * 2.2 + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => t * t });
          return (
            <g key={i} transform={`translate(${(row ? 182 : 130) + col * 104} ${640 + row * 215})`}>
              <g transform={`rotate(${f * 82 + (1 - f) * wobble(frame, i)}) scale(0.72)`} opacity={1 - 0.5 * f}>
                <Tree kind={i % 3} color={f > 0.5 ? palette.muted : green(i)} />
              </g>
              <rect x={-8} y={-16} width={16} height={17} fill={BARK} />
            </g>
          );
        })}
        {Array.from({ length: 5 }, (_, i) => (
          <g key={i} transform={`translate(${520 + i * 104} 1200) rotate(${wobble(frame, i)}) scale(${0.72 * p(cue("5") + i * 4, 14)})`}><Tree kind={i % 3} color={palette.accent} /></g>
        ))}
      </Canvas>
      <Line at={0} y={285} size={56} weight={500}>every year</Line>
      <Line at={cue("15")} y={390} size={118} color={STAR}>15 billion lost</Line>
      <div style={text({ left: 80, top: 1025, fontSize: 92, color: palette.accent, opacity: p(cue("5")) })}>5 billion</div>
      <div style={text({ left: 82, top: 1125, fontSize: 60, opacity: p(cue("new")) })}>new ones</div>
      <Line at={0} y={1262} size={42} weight={500}>one tree = 1 billion</Line>
    </>
  );
};

/** The end of a log as a pie: 46 percent of it is cut away. */
const Log = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const R = 370, cx = 540, cy = 830;
  const cut = p(cue("lost") - 6, 26);
  const a = 0.46 * 2 * Math.PI;
  const at = (t: number, r = R + 20) => `${cx + Math.sin(t) * r} ${cy - Math.cos(t) * r}`;
  const slice = `M${cx} ${cy}L${at(0)}A${R + 20} ${R + 20} 0 0 1 ${at(a)}Z`;
  const rest = `M${cx} ${cy}L${at(a)}A${R + 20} ${R + 20} 0 1 1 ${at(2 * Math.PI)}Z`;
  const mid = a / 2;
  const disc = (
    <g>
      <circle cx={cx} cy={cy} r={R} fill={BARK} />
      <circle cx={cx} cy={cy} r={R - 34} fill="#F6C98F" />
      {[290, 238, 190, 140, 92, 46].map((r, i) => <circle key={r} cx={cx} cy={cy} r={r + Math.sin(frame / 18 - i) * 3} fill="none" stroke={BARK} strokeWidth={i % 2 ? 8 : 13} />)}
      <circle cx={cx} cy={cy} r={14} fill={BARK} />
    </g>
  );
  return (
    <>
      <Canvas>
        <clipPath id="rest"><path d={rest} /></clipPath><clipPath id="slice"><path d={slice} /></clipPath>
        <circle cx={cx} cy={cy} r={R - 5} fill="none" stroke={palette.muted} strokeWidth={8} strokeDasharray="6 24" strokeLinecap="round" />
        <g clipPath="url(#rest)">{disc}</g>
        <g transform={`translate(${Math.sin(mid) * cut * 620} ${-Math.cos(mid) * cut * 120})`} opacity={1 - cut}><g clipPath="url(#slice)">{disc}</g></g>
      </Canvas>
      <Line at={0} y={330} size={76}>since farming began</Line>
      <div style={text({ left: 600, width: 270, textAlign: "center", top: 745, fontSize: 124, color: STAR, opacity: p(cue("nearly")) })}>46%</div>
      <div style={text({ left: 600, width: 270, textAlign: "center", top: 875, fontSize: 60, opacity: p(cue("half")) })}>gone</div>
    </>
  );
};

/** A sapling grows into a full tree under the stars. */
const Plant = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const hole = p(cue("hole") - 4, 10);
  const grow = p(cue("hole") + 8, 40);
  const sub = p(cue("Subscribe"), 12);
  return (
    <>
      <Canvas>
        <Sky count={60} bottom={820} seed="end" clear={[90, 215, 990, 620]} />
        <g opacity={1 - sub}><Star x={540} y={470} r={120 + Math.sin(frame / 8) * 10} /></g>
        <path d="M0 1110Q540 990 1080 1110V1290H0Z" fill={PINE} />
        <ellipse cx={540} cy={1062} rx={120 * hole} ry={26 * hole} fill={DARK} />
        <g transform={`translate(540 1066) rotate(${wobble(frame, 0)}) scale(${grow * 2.05})`}><Tree kind={1} color={palette.accent} /></g>
        {[130, 300, 790, 950].map((x, i) => (
          <g key={x} transform={`translate(${x} ${1085 + (i % 3 ? 0 : 14)}) rotate(${wobble(frame, i + 2)}) scale(${1.05 * p(cue("walk") + i * 4, 14)})`}><Tree kind={i % 2 ? 2 : 0} color={i % 2 ? LEAF : palette.accent} /></g>
        ))}
      </Canvas>
      <div style={text({ left: 0, right: 0, top: 320, textAlign: "center", fontSize: 178, letterSpacing: "-0.04em", color: palette.ink, opacity: sub, transform: `translateY(${(1 - sub) * 60}px)` })}>Subscribe</div>
      <Line at={cue("walk")} y={560} size={62} weight={500} color={palette.accent}>see what you walk past</Line>
    </>
  );
};

export const scenes = [Opening, Galaxy, Grid, Survey, Leak, Log, Plant];
