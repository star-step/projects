import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const ORANGE = "#FF7F2A", NAVY = "#0B1636", BLUE = "#0A2C80", RUST = "#C9530A", WHITE = "#FFFFFF"; // the palette in script.json
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** A colour field. It stops above the captions, which stay on the orange. */
const Field = ({ fill }: { fill: string }) => <rect width={1080} height={1315} fill={fill} />;
/** Type stretched to an exact width and height, like rubber. `y` is its baseline. */
const Rubber = ({ x = 70, y, w, h, fill = NAVY, anchor = "left", children }: { x?: number; y: number; w: number; h: number; fill?: string; anchor?: "left" | "centre"; children: string }) => (
  <svg x={anchor === "left" ? x : x - w / 2} y={y - h} width={w} height={h} viewBox="0 0 1000 100" preserveAspectRatio="none" overflow="visible">
    <text x={0} y={100} fontSize={138} fontWeight={800} textLength={1000} lengthAdjust="spacingAndGlyphs" fill={fill}>{children}</text>
  </svg>
);
const Text = ({ x = 70, y, size, fill = NAVY, anchor = "start", children }: { x?: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; children: ReactNode }) =>
  <text x={x} y={y} fontSize={size} fontWeight={800} letterSpacing={size > 90 ? "-0.03em" : 0} textAnchor={anchor} fill={fill}>{children}</text>;
const pen = document.createElement("canvas").getContext("2d")!;
/** The largest size, up to `size`, at which the words stay inside the margins. */
const fit = (text: string, size: number) => {
  pen.font = `800 100px ${FONT}`;
  return Math.min(size, (890 / pen.measureText(text).width) * 100);
};
/** The word whose time has come, hitting the frame slightly too big for two frames. */
const Hit = ({ list, y, size, fill = NAVY }: { list: [number, string][]; y: number; size: number; fill?: string }) => {
  const frame = useCurrentFrame(), now = list.filter(([at]) => at <= frame).pop();
  if (!now) return null;
  const s = [1.08, 1.03][frame - now[0]] ?? 1;
  return <g transform={`translate(70 ${y}) scale(${s})`}><Text x={0} y={0} size={fit(now[1], size)} fill={fill}>{now[1]}</Text></g>;
};

/** A shuttlecock. The cork leads, pointing down when `turn` is 0. */
const Shuttle = ({ x, y, s = 1, turn = 0, cork = NAVY, line = NAVY }: { x: number; y: number; s?: number; turn?: number; cork?: string; line?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
    {range(7).map((i) => { const a = (i - 3) * 11; return <g key={i} transform={`rotate(${a} 0 62)`}>
      <path d="M-3 40 L-15 -62 Q0 -96 15 -62 L3 40 Z" fill={WHITE} stroke={line} strokeWidth={4} strokeLinejoin="round" /><path d="M0 40 V-66" stroke={line} strokeWidth={3} />
    </g>; })}
    <path d="M-24 0 Q0 9 24 0 M-32 -28 Q0 -17 32 -28" stroke={line} strokeWidth={4} fill="none" />
    <path d="M-25 32 H25 V50 A25 27 0 0 1 -25 50 Z" fill={cork} stroke={line} strokeWidth={4} />
  </g>
);
/** A racket, head centred on the origin, handle downwards. */
const Racket = ({ x, y, s = 1, turn = 0, color }: { x: number; y: number; s?: number; turn?: number; color: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} stroke={color} fill="none">
    {range(7).map((i) => { const d = (i - 3) * 20, h = Math.sqrt(1 - (d / 80) ** 2) * 100, w = Math.sqrt(1 - (d / 100) ** 2) * 80; return <g key={i} strokeWidth={3}><path d={`M${d} ${-h} V${h}`} /><path d={`M${-w} ${d} H${w}`} /></g>; })}
    <ellipse rx={80} ry={100} strokeWidth={14} /><path d="M0 104 V250" strokeWidth={12} /><path d="M0 250 V350" strokeWidth={30} strokeLinecap="round" />
  </g>
);

const GrewBack = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const cut = cue("short"), y06 = cue("2006"), grew = cue("grew"), back = cue("back");
  const w = 940 - 560 * p(cut, 7) + 560 * p(grew - 2, 24);
  return (
    <Canvas>
      <Field fill={ORANGE} />
      <Rubber y={690} w={w} h={330}>MATCH</Rubber>
      <rect x={70} y={750} width={w} height={36} fill={WHITE} />
      <Shuttle x={Math.min(900, w + 10)} y={960 + Math.sin(frame / 7) * 12} s={1.35} turn={(frame >= cut && frame < grew ? 70 : -70) + Math.sin(frame / 8) * 5} />
      {frame >= y06 && frame < grew && <Text x={70} y={1250} size={210}>2006</Text>}
      {frame >= grew && <Hit list={[[grew, "GREW"], [back, "GREW BACK"]]} y={1230} size={172} fill={BLUE} />}
      <Text x={1010} y={1300} size={32} anchor="end">illustration</Text>
    </Canvas>
  );
};

const Server = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const only = cue("only"), drag = cue("drag"), fix = cue("fix"), every = cue("Every"), first = cue("First"), t21 = cue("21");
  const after = frame >= fix, f = after ? frame - fix : frame, beat = after ? 9 : 22;
  const n = Math.floor(f / beat), k = (f % beat) / beat, right = n % 2 === 0;
  const x = lerp(250, 830, right ? k : 1 - k), y = 890 - Math.sin(k * Math.PI) * 190;
  const count = frame < every ? 0 : Math.min(21, Math.floor(((frame - every) / (t21 - every)) * 21));
  const fg = after ? NAVY : WHITE;
  if (frame >= t21) return (
    <Canvas>
      <Field fill={WHITE} />
      <g transform={`translate(540 760) scale(${[1.1, 1.03][frame - t21] ?? 1 + (frame - t21) * 0.0008}) translate(-540 -760)`}><Rubber y={1060} w={940} h={620} fill={BLUE}>21</Rubber></g>
      <Text y={1230} size={92}>FIRST TO 21</Text>
    </Canvas>
  );
  return (
    <Canvas>
      <Field fill={after ? ORANGE : NAVY} />
      <Hit list={[[0, "BEFORE"], [only, "ONLY THE"], [cue("server"), "SERVER"], [cue("score"), "SCORES"], [drag - 8, "DRAAAG"], [fix, "THE FIX"], [every, "EVERY"], [cue("rally"), "RALLY"], [cue("wins"), "WINS"], [first, "FIRST TO"]]} y={420} size={205} fill={after ? NAVY : ORANGE} />
      <Racket x={190} y={910} s={0.8} turn={-18 + (right ? 26 * (1 - k) : 0)} color={fg} />
      <Racket x={890} y={910} s={0.8} turn={18 - (right ? 0 : 26 * (1 - k))} color={after ? fg : "#6A7BB5"} />
      <path d="M540 900 V1190" stroke={fg} strokeWidth={14} /><path d="M70 1190 H1010" stroke={fg} strokeWidth={8} />
      <Shuttle x={x} y={y - 60} s={0.6} turn={(right ? -1 : 1) * lerp(125, 55, k)} line={NAVY} cork={ORANGE} />
      {after ? <Text x={540} y={1290} size={80} anchor="middle">{count} {count === 1 ? "point" : "points"}</Text>
        : <g opacity={p(only, 8)}><Text x={190} y={1275} size={52} fill={WHITE} anchor="middle">can score</Text><Text x={890} y={1275} size={52} fill="#A9B7E8" anchor="middle">can't</Text></g>}
    </Canvas>
  );
};

/** Two bars from one edge: 2006 as 100, and 2017. 1 percent = 5.6 units. */
const Bars = ({ grow, y, more, fill, old, text }: { grow: number; y: number; more: number; fill: string; old: string; text: string }) => {
  const u = 5.6;
  return <g>
    <rect x={70} y={y} width={100 * u} height={110} fill={old} /><Text x={95} y={y + 76} size={56} fill={text}>2006</Text>
    {grow > 0 && <rect x={70} y={y + 130} width={(100 + more) * grow * u} height={110} fill={fill} />}{grow > 0.5 && <Text x={95} y={y + 206} size={56} fill={text}>2017</Text>}
    <path d={`M${70 + 100 * u} ${y - 20} V${y + 260}`} stroke={fill} strokeWidth={6} strokeDasharray="14 12" />
  </g>;
};

const Rallies = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const st = cue("stretched"), y17 = cue("2017"), at = cue("62"), worlds = cue("world");
  if (frame < worlds) {
    const w = lerp(360, 940, p(st - 4, 16)), k = (frame % 20) / 20;
    return <Canvas>
      <Field fill={BLUE} />
      {frame < cue("Then") ? <Hit list={[[0, "IT"], [cue("worked"), "WORKED."]]} y={600} size={225} fill={WHITE} /> : <Rubber y={600} w={w} h={250} fill={ORANGE}>RALLY</Rubber>}
      <path d={`M110 1080 Q540 640 970 1080`} stroke={ORANGE} strokeWidth={8} strokeDasharray="4 26" strokeLinecap="round" fill="none" />
      <path d="M540 1000 V1200 M70 1200 H1010" stroke={WHITE} strokeWidth={10} />
      <Shuttle x={lerp(110, 970, Math.floor(frame / 20) % 2 ? 1 - k : k)} y={1080 - 440 * 2 * k * (1 - k)} s={0.85} turn={(Math.floor(frame / 20) % 2 ? 1 : -1) * lerp(125, 55, k)} cork={ORANGE} />
    </Canvas>;
  }
  return (
    <Canvas>
      <Field fill={ORANGE} />
      <Hit list={[[worlds, "WORLDS"], [y17, "BY 2017"], [cue("mens"), "MEN'S"], [at, "+62%"]]} y={500} size={frame >= at ? 350 : 225} />
      <Text y={640} size={56}>average time per rally</Text>
      <g opacity={p(worlds, 6)}><Bars y={800} more={62.2} grow={p(at - 10, 18)} fill={NAVY} old={BLUE} text={WHITE} /></g>
      <Shuttle x={lerp(630, 938, p(at - 10, 18))} y={1130 + Math.sin(frame / 5) * 8} s={0.6} turn={-90 + Math.sin(frame / 6) * 8} />
      <Text y={1280} size={34}>{frame >= y17 ? "men's singles, world championships, 2006 to 2017" : "men's singles, world championships"}</Text>
    </Canvas>
  );
};

const Rests = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const at = cue("49"), but = cue("But"), points = cue("points"), no = cue("No");
  if (frame < but) return (
    <Canvas>
      <Field fill={WHITE} />
      <Hit list={[[0, "RESTS"], [cue("grew"), "GREW"], [cue("too"), "TOO"], [at, "+49%"]]} y={500} size={frame >= at ? 350 : 280} fill={BLUE} />
      <Text y={640} size={56}>average rest between rallies</Text>
      <Bars y={800} more={49.3} grow={p(at - 10, 18)} fill={RUST} old={ORANGE} text={NAVY} />
      {/* a shuttle lying on the floor, waiting */}
      <Shuttle x={915} y={1210 - Math.abs(Math.sin(frame / 9)) * 16} s={0.6} turn={-100} />
      <Text y={1280} size={34}>same matches, 2006 to 2017</Text>
    </Canvas>
  );
  return (
    <Canvas>
      <Field fill={NAVY} />
      <Hit list={[[but, "BUT THE"], [cue("number"), "NUMBER"], [points, "POINTS?"], [no, "NO CLEAR"], [cue("change"), "CHANGE"]]} y={470} size={222} fill={ORANGE} />
      {[620, 950].map((y, r) => <g key={y}>
        <Text y={y + 10} size={56} fill={WHITE}>{r ? "2017" : "2006"}</Text>
        {range(21).map((i) => <circle key={i} cx={105 + (i % 11) * 87} cy={y + 90 + Math.floor(i / 11) * 92} r={32 * p(but + i + r * 4, 8) * (1 + 0.07 * Math.sin(frame / 5 - i * 0.6))} fill={r ? ORANGE : WHITE} />)}
      </g>)}
      <Text x={1010} y={1290} size={32} fill={WHITE} anchor="end">points per game, illustration</Text>
    </Canvas>
  );
};

/** A clock: 2006 is one full turn, and 2017 is one turn and 54 percent of another. */
const Clock = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const slow = cue("slower"), game = cue("game"), at = cue("54");
  const turns = Math.min(1, p(0, Math.max(20, game))) + 0.54 * p(at - 8, 22);
  const tip = (t: number, r: number) => [540 + Math.sin(t * 2 * Math.PI) * r, 890 - Math.cos(t * 2 * Math.PI) * r];
  const extra = Math.max(0, turns - 1), [hx, hy] = tip(turns, 250), [ex, ey] = tip(extra, 320);
  return (
    <Canvas>
      <Field fill={frame < at - 2 ? ORANGE : WHITE} />
      <Hit list={[[0, "SAME"], [slow, "SLOWER"], [cue("So"), "SO 1"], [game, "GAME"], [at, "+54%"]]} y={450} size={frame >= at ? 300 : 235} />
      <circle cx={540} cy={890} r={320} fill={NAVY} />
      {turns < 1 ? <path d={`M540 890 V570 A320 320 0 ${turns > 0.5 ? 1 : 0} 1 ${tip(turns, 320).join(" ")} Z`} fill={BLUE} /> : <circle cx={540} cy={890} r={320} fill={BLUE} />}
      {extra > 0 && <path d={`M540 890 V570 A320 320 0 ${extra > 0.5 ? 1 : 0} 1 ${ex} ${ey} Z`} fill={ORANGE} />}
      {range(12).map((i) => <path key={i} d="M540 585 V620" stroke={WHITE} strokeWidth={10} transform={`rotate(${i * 30} 540 890)`} />)}
      <path d={`M540 890 L${hx} ${hy}`} stroke={WHITE} strokeWidth={20} strokeLinecap="round" /><circle cx={540} cy={890} r={26} fill={WHITE} />
      <Text x={540} y={1290} size={42} anchor="middle">{frame < at ? "1 full turn = a game in 2006" : "a game in 2017: 1 turn, plus 54%"}</Text>
    </Canvas>
  );
};

const Target = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const jan = cue("January"), drops = cue("drops"), not = cue("Not"), t15 = cue("15"), f = Math.max(0, frame - t15 + 6);
  return (
    <Canvas>
      <Field fill={frame < jan ? BLUE : frame < t15 ? WHITE : ORANGE} />
      {frame < t15
        ? <Hit list={[[0, "WANTED"], [cue("shorter"), "SHORTER"], [cue("close"), "CLOSER"], [jan, "JAN 4"], [cue("target"), "TARGET"], [drops, "DROPS"], [not, "NOT 21"]]} y={470} size={220} fill={frame < jan ? WHITE : NAVY} />
        : <g transform={`translate(70 560) scale(${[1.1, 1.03][frame - t15] ?? 1})`}><Rubber x={0} y={0} w={560} h={350}>15</Rubber></g>}
      {/* one shuttle a point: the last six go */}
      <clipPath id="court"><rect width={1080} height={1310} /></clipPath>
      <g clipPath="url(#court)">{range(21).map((i) => {
        const gone = i >= 15, d = gone ? Math.max(0, f - (i - 15) * 2) : 0, row = Math.floor(i / 7);
        return <Shuttle key={i} x={138 + (i % 7) * 134 + d * 3} y={700 + row * 185 + d * d * 2.6 + Math.sin(frame / 6 - i * 0.5) * 7 + (1 - p(i, 8)) * 60} s={0.72 * p(i, 8)} turn={Math.sin(frame / 9 + i) * 6 + d * 9} cork={frame >= t15 ? NAVY : ORANGE} />;
      })}</g>
      {frame >= t15 + 20 && <Text y={1280} size={38}>win by 2 points, limit 21</Text>}
    </Canvas>
  );
};

const While = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const did = cue("did"), forA = cue("For"), sub = cue("Subscribe"), slow = cue("slow"), sudden = cue("sudden");
  if (frame < sub) {
    const w = 380 + 560 * Math.max(0, Math.min(1, (frame - forA) / (sub - forA)));
    return <Canvas>
      <Field fill={NAVY} />
      <Hit list={[[0, "WILL IT?"], [did, "IT DID"], [cue("last"), "LAST TIME"], [forA, "FOR A"], [cue("while"), "WHILE"]]} y={450} size={185} fill={WHITE} />
      <Rubber y={960} w={w} h={330} fill={ORANGE}>MATCH</Rubber>
      <rect x={70} y={1020} width={w} height={36} fill={WHITE} />
      <Shuttle x={Math.min(900, w + 10)} y={1190 + Math.sin(frame / 7) * 10} s={0.95} turn={-70 + Math.sin(frame / 8) * 6} cork={ORANGE} />
    </Canvas>;
  }
  const fly = p(sudden - 6, 16), creep = (frame - slow) * 1.2;
  return (
    <Canvas>
      <Field fill={ORANGE} />
      <Hit list={[[sub, "Subscribe"]]} y={430} size={196} />
      <Text y={540} size={50}>The slow change, then the headline.</Text>
      <path d="M70 1220 H1010" stroke={NAVY} strokeWidth={10} />
      <Shuttle x={lerp(300 + Math.max(0, creep), 640, fly)} y={lerp(1030, 900, fly) + Math.sin(frame / 7) * 10} s={lerp(1.1, 2.5, fly)} turn={lerp(-95, -140, fly) + Math.sin(frame / 8) * 4} />
    </Canvas>
  );
};

export const scenes = [GrewBack, Server, Rallies, Rests, Clock, Target, While];
