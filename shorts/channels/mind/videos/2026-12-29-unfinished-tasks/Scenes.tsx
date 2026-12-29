import type { CSSProperties, ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Point = [number, number];
type FigureProps = {
  id: string; x: number; y: number; h: number; dir?: number; walk?: number; tilt?: number; lean?: number;
  /** Hands, in fractions of the height, from the feet. Without them the arms swing. */
  hands?: [Point, Point]; head?: string; knees?: number;
};

/** Feet at (x, y). Legs follow x, so the feet do not slide. */
const Figure = ({ id, x, y, h, dir = 1, walk = 0, tilt = 0, lean = 0, hands, head = palette.bg, knees = 0 }: FigureProps) => {
  const frame = useCurrentFrame();
  const step = Math.floor(frame / 6);
  const w = (i: number) => (random(`${id}-${step}-${i}`) - 0.5) * h * 0.008;
  const phase = x / (0.12 * h);
  const hip = -0.43 * h + Math.abs(Math.cos(phase)) * 0.015 * h * walk + knees * 0.03 * h;
  const nx = lean * h, ny = hip - 0.33 * h + Math.sin(frame / 12 + random(id) * 6) * h * 0.004;
  const r = 0.1 * h;
  const leg = (at: number, rest: number, k: number) => {
    const fx = Math.sin(at) * 0.13 * h * walk + rest * (1 - walk);
    const up = Math.max(0, Math.cos(at)) * 0.05 * h * walk;
    return `M0 ${hip} Q${fx / 2 + (0.04 * walk + 0.07 * knees * Math.sign(rest)) * h + w(k)} ${hip / 2 - up} ${fx} ${-up}`;
  };
  const arm = (hand: Point, k: number) => {
    const sx = nx, sy = ny + 0.05 * h, hx = hand[0] * h, hy = hand[1] * h;
    const bend = 0.09 * h * (hand[0] < 0 ? -1 : 1);
    return `M${sx} ${sy} Q${(sx + hx) / 2 + bend + w(k)} ${(sy + hy) / 2 + 0.05 * h} ${hx} ${hy}`;
  };
  const swing = Math.sin(phase) * 0.14 * walk;
  const [a, b] = hands ?? [[-0.09 * (1 - walk) - swing, -0.41], [0.09 * (1 - walk) + swing, -0.41]] as [Point, Point];
  return (
    <g transform={`translate(${x} ${y}) scale(${dir < 0 ? -1 : 1} 1)`} stroke={palette.ink} strokeWidth={8.5 * Math.sqrt(h / 380)} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={leg(phase, -0.06 * h, 1)} /><path d={leg(phase + Math.PI, 0.06 * h, 2)} />
      <path d={`M0 ${hip} Q${nx * 0.3 + w(3)} ${(hip + ny) / 2} ${nx} ${ny}`} />
      <path d={arm(a, 4)} /><path d={arm(b, 5)} />
      <g transform={`translate(${nx} ${ny}) rotate(${tilt})`}>
        <circle cx={0} cy={-r} r={r} fill={head} />
        <circle cx={r * 0.5} cy={-r * 1.15} r={r * 0.14} fill={head === palette.bg ? palette.ink : palette.bg} stroke="none" />
      </g>
    </g>
  );
};

const PIECE = "M100 100 H135 A18 18 0 1 1 165 100 H200 V200 H100 V165 A18 18 0 1 1 100 135 Z";
/** A four-piece jigsaw. `gap` 1 has the last piece far away, 0 has it in place. */
const Puzzle = ({ x, y, size, color = palette.ink, gap = 0, piece = true, flip = false, turn = 0 }: {
  x: number; y: number; size: number; color?: string; gap?: number; piece?: boolean; flip?: boolean; turn?: number;
}) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${(flip ? -1 : 1) * size / 200} ${size / 200}) translate(-100 -100)`} stroke={color} strokeWidth={1400 / size} strokeLinejoin="round" strokeLinecap="round" fill="none">
    <path d="M0 0 H200 V100 H165 A18 18 0 1 0 135 100 H100 V135 A18 18 0 1 0 100 165 V200 H0 Z" fill="#FFF7DF" />
    <path d="M100 0 V35 A18 18 0 1 1 100 65 V100 M0 100 H35 A18 18 0 1 0 65 100 H100" />
    {piece && <g transform={`translate(${gap * 90} ${gap * -20}) rotate(${gap * 14} 150 150)`}><path d={PIECE} fill={gap > 0.02 ? "#FFF7DF" : color} /></g>}
    {!piece && <path d={PIECE} strokeDasharray="7 11" />}
  </g>
);

const Ground = ({ y, from = 0, to = 1080 }: { y: number; from?: number; to?: number }) => (
  <path d={`M${from} ${y} H${to}`} stroke={palette.muted} strokeWidth={5} strokeLinecap="round" />
);

const Text = ({ x, y, size, p, color, weight = 800, align = "left", children }: {
  x: number; y: number; size: number; p: number; color?: string; weight?: 500 | 800; align?: "left" | "center" | "right"; children: ReactNode;
}) => {
  const shift = { left: "0", center: "-50%", right: "-100%" }[align];
  const style: CSSProperties = {
    position: "absolute", left: x, top: y, fontSize: size, fontWeight: weight, color, lineHeight: 1, whiteSpace: "nowrap",
    letterSpacing: size > 90 ? "-0.03em" : 0, opacity: p, transform: `translate(${shift}, ${(1 - p) * 24}px)`, fontVariantNumeric: "tabular-nums",
  };
  return <div style={style}>{children}</div>;
};

const Bubble = ({ x, y, rx, ry }: { x: number; y: number; rx: number; ry: number }) => {
  const frame = useCurrentFrame();
  const n = 11;
  const at = (i: number): Point => [x + rx * Math.cos((i / n) * Math.PI * 2), y + ry * Math.sin((i / n) * Math.PI * 2) + Math.sin(frame / 15 + i) * 3];
  const d = Array.from({ length: n }, (_, i) => {
    const [ax, ay] = at(i), [bx, by] = at((i + 1) % n);
    const r = Math.hypot(bx - ax, by - ay) * 0.56;
    return `${i ? "" : `M${ax} ${ay}`} A${r} ${r} 0 0 1 ${bx} ${by}`;
  }).join(" ");
  return <path d={d} fill={palette.bg} stroke={palette.ink} strokeWidth={7} strokeLinejoin="round" />;
};

/** A drawing of a house on an easel. `done` 0 to 1 is how much of it is drawn. */
const Easel = ({ x, y, s = 1, done, color = palette.ink, board = 0 }: { x: number; y: number; s?: number; done: number; color?: string; board?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth={9} stroke={palette.ink}>
    <path d="M-60 -170 L-95 0 M60 -170 L95 0 M0 -170 V-20 M-95 -165 H95" />
    <g transform={`translate(${board} ${-Math.min(1, board / 60) * 25}) rotate(${Math.min(10, board / 12)} 0 -270)`}>
      <rect x={-115} y={-385} width={230} height={215} fill="#FFF7DF" />
      <path d="M-65 -200 V-285 L0 -345 L65 -285 V-200 Z M-18 -200 V-250 H18 V-200" pathLength={1} strokeDasharray={`${done} 2`} stroke={color} opacity={done > 0 ? 1 : 0} />
    </g>
  </g>
);

/** The big unfinished puzzle in the head shrinks to the size of the finished one. */
const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue(), p = useProgress();
  const drop = p(cue("not") - 2, 16), other = p(cue("finished"), 12), rule = p(cue("famous") - 8, 24);
  const nod = Math.sin(frame / 5) * 5 * rule;
  return (
    <>
      <Canvas>
        <Bubble x={550} y={445} rx={395} ry={185} />
        <circle cx={330} cy={715} r={24} fill={palette.bg} stroke={palette.ink} strokeWidth={7} />
        <circle cx={292} cy={775} r={13} fill={palette.bg} stroke={palette.ink} strokeWidth={6} />
        <Puzzle x={mix(550, 350, drop)} y={440 + Math.sin(frame / 9) * 5} size={mix(265, 205, drop)} color={palette.accent} piece={false} turn={Math.sin(frame / 14) * 3} />
        {other > 0 && <g opacity={other}><Puzzle x={750} y={440 - Math.sin(frame / 9) * 5} size={205} /><path d="M525 422 H575 M525 458 H575" stroke={palette.ink} strokeWidth={12} strokeLinecap="round" /></g>}
        <Ground y={1240} />
        <Figure id="thinker" x={240} y={1240} h={470} tilt={mix(-14, nod, rule)} hands={[[-0.1, -0.4], [mix(0.1, 0.13, rule), mix(-0.74, -0.42, rule)]]} />
        {rule > 0 && (
          <g transform={`translate(${(1 - rule) * 480} ${Math.sin(frame / 4) * 5 * p(cue("says"), 10)})`}>
            <Figure id="ruler" x={760} y={1240} h={360} dir={-1} head={palette.ink} hands={[[-0.32, -1.03], [0.32, -1.03]]} />
            <rect x={540} y={738} width={440} height={128} rx={10} fill="#FFF7DF" stroke={palette.ink} strokeWidth={8} />
          </g>
        )}
      </Canvas>
      {rule > 0 && <div style={{ position: "absolute", inset: 0, transform: `translate(${(1 - rule) * 480}px, ${Math.sin(frame / 4) * 5 * p(cue("says"), 10)}px)` }}>
        <Text x={760} y={757} size={40} p={1} weight={500} align="center">The famous rule:</Text>
        <Text x={760} y={803} size={46} p={1} align="center" color={palette.accent}>unfinished sticks</Text>
      </div>}
    </>
  );
};

/** Halfway through a drawing, the paper is taken away. */
const Interrupted = () => {
  const frame = useCurrentFrame();
  const cue = useCue(), p = useProgress();
  const cut = cue("interrupted"), deal = cue("20");
  const enter = p(cue("gave"), 55), pull = p(cut + 4, 30);
  const done = interpolate(frame, [0, cut], [0.08, 0.6], clamp);
  const shock = p(cut + 6, 7);
  const draw: Point = [0.36 + Math.sin(frame / 3) * 0.035, -0.67 + Math.cos(frame / 4) * 0.04];
  const boss = mix(1180, 885, enter) + pull * 75;
  return (
    <>
      <Canvas>
        {Array.from({ length: 20 }, (_, i) => {
          const s = p(deal + i * 1.4 - 6, 8), cutOff = i % 2 === 1 ? p(cue("half") - 6 + i * 0.4, 7) : 0;
          const x = 120 + (i % 10) * 93, y = 555 + Math.floor(i / 10) * 112;
          return s > 0 && (
            <g key={i} transform={`translate(${x} ${y + (1 - s) * 20}) scale(${1 + Math.sin(cutOff * Math.PI) * 0.15})`} opacity={s} fill="none" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" stroke={cutOff > 0.3 ? palette.accent : palette.ink}>
              <rect x={-36} y={-44} width={72} height={88} rx={6} fill="#FFF7DF" strokeDasharray={cutOff > 0.3 ? "9 12" : undefined} />
              <path d={cutOff > 0.3 ? "M-17 2 L-5 15" : "M-17 2 L-5 15 L18 -15"} />
            </g>
          );
        })}
        <Ground y={1240} />
        <Easel x={590} y={1240} done={done} board={pull * 145} color={cut + 4 <= frame ? palette.accent : palette.ink} />
        <Figure id="artist" x={330} y={1240} h={410} tilt={-10 * shock} lean={mix(0.03, -0.04, shock)}
          hands={[[mix(-0.1, -0.2, shock), mix(-0.4, -0.85, shock)], [mix(draw[0], 0.24, shock), mix(draw[1], -0.88, shock)]]} />
        {shock > 0 && [-40, 0, 40].map((a) => <path key={a} d={`M0 ${-60 - shock * 10} V${-82 - shock * 22}`} transform={`translate(310 865) rotate(${a})`} stroke={palette.accent} strokeWidth={9} strokeLinecap="round" />)}
        <Figure id="boss" x={boss} y={1240} h={400} dir={-1} walk={enter > 0 && enter < 0.97 ? 1 : 0} head={palette.ink}
          hands={frame > cut - 6 ? [[0.1, -0.41], [mix(0.36, 0.08, pull), -0.62]] : undefined} />
      </Canvas>
      <Text x={74} y={225} size={170} p={p(cue("1927") - 6)}>1927</Text>
      <Text x={82} y={400} size={60} weight={500} p={p(cue("Bluma") - 12)}>Bluma Zeigarnik</Text>
      <Text x={1000} y={300} size={50} align="right" p={p(cue("half") - 6, 8)} color={palette.accent}>half interrupted</Text>
    </>
  );
};

/** Two people carry what was remembered: stacks of 10 and 19 cards. */
const Stacks = () => {
  const frame = useCurrentFrame();
  const cue = useCue(), p = useProgress();
  const start = cue("recalled") - 8, end = cue("many");
  const grown = interpolate(frame, [start, end], [0, 1], clamp);
  const lift = p(start - 16, 14), heavy = p(end - 14, 16);
  const sway = Math.sin(frame / 5) * heavy;
  const stack = (x: number, n: number, color: string, wobble: number) => Array.from({ length: Math.ceil(n * grown) }, (_, i) => (
    <rect key={i} x={x - 125 + (random(`s${color}${i}`) - 0.5) * 16 + wobble * i * 1.3} y={890 - (i + 1) * 33} width={250} height={29} rx={5} fill={color === palette.accent ? palette.accent : "#FFF7DF"} stroke={color === palette.accent ? palette.bg : color} strokeWidth={5} />
  ));
  const scratch = Math.sin(frame / 2.5) * 0.02;
  const hands = (side: number): [Point, Point] => [
    [mix(-0.1, -0.28, lift), mix(-0.4, -1.02, lift)],
    [mix(0.13 + scratch * side, 0.28, lift), mix(-0.95, -1.02, lift)],
  ];
  return (
    <>
      <Canvas>
        <Ground y={1200} />
        {stack(280, 10, palette.ink, 0)}
        {stack(790, 19, palette.accent, sway)}
        <Figure id="light" x={280} y={1200} h={304} hands={hands(1)} tilt={-10 * (1 - lift)} />
        <Figure id="heavy" x={790 + sway * 5} y={1200} h={304} hands={hands(-1)} knees={heavy} tilt={-10 * (1 - lift)} />
      </Canvas>
      {[280, 790].map((x, i) => <Text key={x} x={x} y={745} size={120} align="center" p={p(cue("asked") + i * 8, 8) * (1 - lift)} color={palette.accent}>?</Text>)}
      <Text x={74} y={225} size={88} p={p(cue("32") - 4)}>32 people</Text>
      <Text x={70} y={345} size={185} p={p(cue("twice"), 10)} color={palette.accent}>1.9×</Text>
      <Text x={280} y={1220} size={50} align="center" p={p(start)}>finished</Text>
      <Text x={790} y={1220} size={50} align="center" p={p(start + 5)} color={palette.accent}>unfinished</Text>
    </>
  );
};

/** The same two stacks on a seesaw, as shares of 100 remembered jobs. */
const Balance = () => {
  const frame = useCurrentFrame();
  const cue = useCue(), p = useProgress();
  const from = cue("pooled"), to = cue("gone.") + 4;
  const t = interpolate(frame, [from, to], [0, 1], { ...clamp, easing: (v) => v * v * (3 - 2 * v) });
  const unfinished = mix(65.5, 49.16, t), finished = 100 - unfinished;
  const tilt = (unfinished - finished) * 0.27 + Math.sin(frame / 7) * (1.2 - t * 0.7);
  const papers = Math.round(interpolate(frame, [cue("37") - 10, to], [1, 37], clamp));
  const pile = (x: number, n: number, color: string) => (
    <g>
      <rect x={x - 110} y={-14 - n * 8} width={220} height={n * 8} fill={color === palette.accent ? palette.accent : "#FFF7DF"} stroke={color} strokeWidth={6} strokeLinejoin="round" />
      {Array.from({ length: Math.floor((n - 1) / 5) }, (_, i) => <path key={i} d={`M${x - 107} ${-14 - (i + 1) * 40} H${x + 107}`} stroke={color === palette.accent ? palette.bg : palette.ink} strokeWidth={3} />)}
    </g>
  );
  const arms = Math.sin(frame / 7) * 0.06 + tilt * 0.012;
  return (
    <>
      <Canvas>
        <Ground y={1190} />
        <path d="M540 1065 L480 1187 H600 Z" fill={palette.bg} stroke={palette.ink} strokeWidth={8} strokeLinejoin="round" />
        <g transform={`translate(540 1060) rotate(${tilt})`}>
          <path d="M-415 0 H415" stroke={palette.ink} strokeWidth={20} strokeLinecap="round" />
          {pile(-285, finished, palette.ink)}
          {pile(285, unfinished, palette.accent)}
        </g>
        <Figure id="balancer" x={540} y={1048} h={330} lean={-tilt * 0.006} tilt={-tilt} hands={[[-0.36, -0.72 + arms], [0.36, -0.72 - arms]]} />
      </Canvas>
      <Text x={74} y={225} size={130} p={p(cue("2025") - 8)}>2025</Text>
      <Text x={1006} y={225} size={130} align="right" p={p(cue("37") - 10, 8)}>{papers}</Text>
      <Text x={1006} y={360} size={50} weight={500} align="right" p={p(cue("other"), 8)}>other publications</Text>
      <Text x={250} y={505} size={130} align="center" p={p(cue("51"), 9)}>51</Text>
      <Text x={830} y={505} size={130} align="center" p={p(cue("49"), 9)} color={palette.accent}>49</Text>
      <Text x={230} y={1212} size={50} align="center" p={p(-14)}>finished</Text>
      <Text x={850} y={1212} size={50} align="center" p={p(-14)} color={palette.accent}>unfinished</Text>
    </>
  );
};

/** Three people leave a half-done drawing. Two turn round. */
const Return = () => {
  const frame = useCurrentFrame();
  const cue = useCue(), p = useProgress();
  const back = cue("went") - 14, home = cue("job,") + 6;
  return (
    <>
      <Canvas>
        {[0, 1, 2].map((i) => {
          const y = 690 + i * 275, returns = i !== 1, late = i * 3;
          const out = interpolate(frame, [0, back + late], [720, 330], clamp);
          const x = returns ? interpolate(frame, [back + late, home + late], [out, 735], clamp)
            : interpolate(frame, [0, 216], [720, 100]);
          const turned = returns && frame >= back + late, arrived = returns && frame >= home + late;
          const working = p(home + late, 6);
          const done = returns ? interpolate(frame, [home + late, home + late + 45], [0.5, 1], clamp) : 0.5;
          return (
            <g key={i}>
              <Ground y={y} from={60} to={1020} />
              <Easel x={890} y={y} s={0.6} done={done} color={done >= 1 ? palette.ink : palette.accent} />
              <Figure id={`r${i}`} x={x} y={y} h={225} dir={turned ? 1 : -1} walk={arrived ? 1 - working : 1} head={turned ? palette.accent : palette.bg}
                lean={turned && !arrived ? 0.05 : 0}
                hands={arrived ? [[-0.1, -0.4], [0.38 + Math.sin(frame / 3) * 0.04, -0.68 + Math.cos(frame / 4) * 0.05]] : undefined} />
            </g>
          );
        })}
      </Canvas>
      <Text x={76} y={205} size={50} weight={500} p={p(cue("About"), 10)}>about</Text>
      <Text x={70} y={258} size={150} p={p(cue("two") - 3, 10)} color={palette.accent}>2 in 3</Text>
      <Text x={585} y={285} size={56} p={p(cue("interrupted"))}>went back</Text>
      <Text x={585} y={349} size={44} weight={500} p={p(cue("nobody"))}>on their own</Text>
    </>
  );
};

/** Walking off, pulled back by the missing piece. Then the word "Subscribe" gets its last letter. */
const Pulled = () => {
  const frame = useCurrentFrame();
  const cue = useCue(), p = useProgress();
  const snap = cue("hands.") - 4, sub = cue("Subscribe,"), next = cue("which"), last = cue("look.");
  const away = interpolate(frame, [0, snap], [470, 830], clamp);
  const pulled = p(snap, 13);
  const over = interpolate(frame, [next + 20, last - 12], [0, 1], clamp);
  const x = frame < snap ? away : frame < next ? mix(away, 440, pulled) : mix(440, 640, over);
  const fit = p(snap + 13, 6), fit2 = p(last - 4, 7);
  const y = 1240 - Math.sin(pulled * Math.PI) * 45 - Math.abs(Math.sin(p(sub + 16, 20) * Math.PI)) * 50;
  const h = 400, facingRight = frame < snap || frame >= next;
  const hand: Point = frame < snap ? [-0.3, -0.5] : frame < next ? [0.25, -0.17 - 0.3 * p(sub, 10)] : [0.2, -0.3 + 0.1 * fit2];
  const handX = x + (facingRight ? 1 : -1) * hand[0] * h, handY = y + hand[1] * h;
  const bubble = 1 - p(snap - 6, 6);
  const fade = 1 - p(cue("no"), 26);
  const second = p(cue("see"), 20);
  const carry = frame >= next + 8 && fit2 < 1;
  const drop = interpolate(frame, [sub + 4, sub + 16, sub + 20, sub + 24], [-150, 0, -16, 0], clamp);
  return (
    <>
      <Canvas>
        <Ground y={1240} />
        {bubble > 0 && (
          <g opacity={bubble}>
            <Bubble x={x + 20} y={610} rx={165} ry={95} />
            <circle cx={x + 14} cy={765} r={15} fill={palette.bg} stroke={palette.ink} strokeWidth={6} />
            <g opacity={fade}><Puzzle x={x + 20} y={610} size={120} color={palette.accent} piece={false} /></g>
          </g>
        )}
        {frame < snap + 13 && <path d={`M250 1165 Q${(250 + handX) / 2} ${1165 + 60 * (1 - (away - 470) / 360) * (1 - pulled)} ${handX} ${handY}`} stroke={palette.accent} strokeWidth={8} fill="none" strokeLinecap="round" />}
        <Puzzle x={200} y={1107} size={260} color={fit >= 1 ? palette.ink : palette.accent} piece={fit > 0} gap={1 - fit} />
        {second > 0 && <g transform={`translate(${(1 - second) * 330} 0)`}><Puzzle x={870} y={1107} size={260} color={fit2 >= 1 ? palette.ink : palette.accent} flip piece={fit2 > 0} gap={1 - fit2} /></g>}
        {(frame < snap + 13 || (carry && fit2 === 0)) && <g transform={`translate(${handX} ${handY}) scale(${facingRight && frame >= next ? -0.62 : 0.62} 0.62) translate(-150 -150)`}><path d={PIECE} fill={palette.accent} stroke={palette.accent} strokeWidth={6} strokeLinejoin="round" /></g>}
        <Figure id="hero" x={x} y={y} h={h} dir={facingRight ? 1 : -1} walk={frame < snap || (over > 0 && over < 1) ? 1 : 0}
          lean={frame < snap ? 0.03 : 0} tilt={frame >= sub && frame < next ? -16 : 0} hands={[[frame < snap ? 0.12 : -0.1, -0.41], hand]} />
      </Canvas>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, textAlign: "center", fontSize: 196, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.03em", opacity: p(sub - 6, 8) }}>
        Subscrib<span style={{ display: "inline-block", color: palette.accent, opacity: p(sub + 4, 4), transform: `translateY(${drop}px)` }}>e</span>
      </div>
      <Text x={540} y={490} size={56} weight={500} align="center" p={p(cue("ideas"))}>Famous ideas, a second look</Text>
    </>
  );
};

export const scenes = [Opening, Interrupted, Stacks, Balance, Return, Pulled];
