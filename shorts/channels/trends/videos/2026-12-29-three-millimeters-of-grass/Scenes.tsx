import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const SOIL = "#A9713F", SOIL_DARK = "#855429", LIGHT = "#8CC152";
/** Every grass height in the video uses this scale. */
const MM = 58;

const Cut = ({ from, to = Infinity, children }: { from: number; to?: number; children: ReactNode }) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f >= to - from) return null;
  const scale = [1.08, 1.02][f] ?? 1;
  return <div style={{ position: "absolute", inset: 0, transform: `scale(${scale})`, transformOrigin: "540px 760px" }}>{children}</div>;
};

const Type = ({ x = 70, y, size, color = palette.ink, children }: { x?: number; y: number; size: number; color?: string; children: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, fontSize: size, fontWeight: 800, lineHeight: 0.9, letterSpacing: size > 90 ? "-0.04em" : "-0.01em", color, whiteSpace: "nowrap" }}>{children}</div>
);

/** Blades seen from the side, all cut at the same height. `height` in px. */
const Grass = ({ x, w, y, height, seed = "g", step = 21, thick = 17 }: { x: number; w: number; y: number; height: number; seed?: string; step?: number; thick?: number }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      {Array.from({ length: Math.floor(w / step) }, (_, i) => {
        const bx = x + step / 2 + i * step;
        const lean = (random(`${seed}${i}`) - 0.5) * 34 + Math.sin(frame / 13 + i * 0.35) * 9;
        const tx = bx + lean * Math.min(1, height / 300);
        const t = thick / 2;
        return <path key={i} d={`M${bx - t} ${y + 4} Q${bx - t} ${y - height * 0.5} ${tx - t * 0.55} ${y - height} L${tx + t * 0.55} ${y - height} Q${bx + t} ${y - height * 0.5} ${bx + t} ${y + 4} Z`} fill={i % 3 === 1 ? LIGHT : palette.muted} />;
      })}
    </g>
  );
};

const Soil = ({ x = -40, w = 1160, y, h }: { x?: number; w?: number; y: number; h: number }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={SOIL} />
    {Array.from({ length: Math.round((w * h) / 9000) }, (_, i) => (
      <ellipse key={i} cx={x + 20 + random(`sx${i}`) * (w - 40)} cy={y + 24 + random(`sy${i}`) * (h - 40)} rx={8 + random(`sr${i}`) * 12} ry={6} fill={SOIL_DARK} />
    ))}
  </g>
);

const Ball = ({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <circle r={r} fill={palette.accent} />
    <path d={`M${-r * 0.12} ${-r * 0.98} V${r * 0.98} M${r * 0.12} ${-r * 0.98} V${r * 0.98}`} stroke={palette.bg} strokeWidth={r * 0.07} strokeDasharray={`${r * 0.12} ${r * 0.1}`} />
  </g>
);

/** Three stumps and two bails, base at y. `fall` 0 to 1. */
const Wicket = ({ x, y, h, fall = 0, color = palette.ink }: { x: number; y: number; h: number; fall?: number; color?: string }) => (
  <g stroke={color} strokeWidth={h * 0.1} strokeLinecap="round">
    {[-1, 0, 1].map((k) => <line key={k} x1={x + k * h * 0.22} y1={y} x2={x + k * h * 0.22} y2={y - h} transform={`rotate(${fall * (k * 15 + 7)} ${x + k * h * 0.22} ${y})`} />)}
    {fall > 0 && <path d={`M${x - h * 0.34} ${y - h * (1.05 + 0.2 * fall)} l${h * 0.2} ${-h * 0.1} M${x + h * 0.14} ${y - h * (1.05 + 0.24 * fall)} l${h * 0.2} ${h * 0.1}`} strokeWidth={h * 0.07} />}
    {fall === 0 && <line x1={x - h * 0.24} y1={y - h * 1.04} x2={x + h * 0.24} y2={y - h * 1.04} strokeWidth={h * 0.07} />}
  </g>
);

const Opening = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const end = cue("end"), two = cue("two");
  const h = 7 * MM + 3 * MM * p(4, 22);
  const y = 1200;
  return (
    <>
      <Cut from={0} to={end}>
        <Canvas>
          <Grass x={-20} w={1120} y={y} height={h} />
          <Soil y={y} h={110} />
          <rect x={0} y={y - 10 * MM} width={1080} height={3 * MM} fill={palette.accent} opacity={0.22} />
          <path d={`M0 ${y - 7 * MM} H1080 M0 ${y - 10 * MM} H1080`} stroke={palette.accent} strokeWidth={8} />
        </Canvas>
        <Type x={56} y={245} size={350} color={palette.accent}>3 mm</Type>
      </Cut>
      <Cut from={end}>
        <Type x={62} y={300} size={150}>{frame < two ? "A 5-DAY" : "OVER IN"}</Type>
        <Type x={62} y={440} size={frame < two ? 230 : 290} color={palette.accent}>{frame < two ? "MATCH" : "2 DAYS"}</Type>
        <Canvas>
          {[0, 1, 2, 3, 4].map((i) => {
            const t = i < 2 || frame < two ? 0 : Math.max(0, frame - two - (i - 2) * 2);
            return (
              <g key={i} transform={`translate(${155 + i * 193} ${900 + t * t * 2.4}) rotate(${t * (i - 1) * 2.5})`} opacity={Math.max(0, 1 - t / 13)}>
                <rect x={-86} y={-130} width={172} height={260} rx={18} fill={i < 2 ? palette.accent : palette.muted} />
                <text y={-58} textAnchor="middle" fontSize={44} fontWeight={800} fill={palette.bg}>DAY</text>
                <text y={88} textAnchor="middle" fontSize={150} fontWeight={800} fill={palette.bg}>{i + 1}</text>
              </g>
            );
          })}
        </Canvas>
      </Cut>
    </>
  );
};

/** Side view of a cylinder mower, pushed left to right. */
const Mower = ({ x, y }: { x: number; y: number }) => {
  const frame = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-40 -120 L-330 -420 L-400 -420" stroke={palette.ink} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M-170 -60 V-170 Q-160 -210 -110 -210 H90 Q150 -200 160 -60 Z" fill={palette.accent} />
      <rect x={-90} y={-262} width={130} height={60} rx={12} fill={palette.ink} />
      {[-120, 110].map((cx, i) => (
        <g key={cx} transform={`translate(${cx} ${i ? -48 : -72}) rotate(${frame * 9})`}>
          <circle r={i ? 48 : 72} fill={palette.ink} />
          <path d={`M${i ? -32 : -50} 0 H${i ? 32 : 50} M0 ${i ? -32 : -50} V${i ? 32 : 50}`} stroke={palette.bg} strokeWidth={10} />
        </g>
      ))}
    </g>
  );
};

const Haircut = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const fifth = cue("five"), one = cue("plan"), hair = cue("haircut");
  const mx = -80 + Math.max(0, frame - one) * 17;
  const lit = frame >= fifth ? 5 : Math.min(4, 1 + Math.floor(frame / Math.max(1, fifth / 4)));
  return (
    <>
      <Cut from={0} to={one}>
        <Canvas>
          <ellipse cx={540} cy={740} rx={470} ry={400} fill={palette.ink} />
          <ellipse cx={540} cy={740} rx={395} ry={325} fill={palette.muted} />
          {[-3, -2, -1, 0, 1, 2, 3].map((k) => <rect key={k} x={540 + k * 100 - 25} y={740 - Math.sqrt(1 - ((Math.abs(k) * 100 + 25) / 395) ** 2) * 325} width={50} height={2 * Math.sqrt(1 - ((Math.abs(k) * 100 + 25) / 395) ** 2) * 325} fill={LIGHT} opacity={0.45} />)}
          <rect x={505} y={620} width={70} height={240} fill="#E5C78F" />
          <path d="M515 640 H565 M515 840 H565" stroke={palette.ink} strokeWidth={6} />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(${180 + i * 180} 1225) scale(${i === 4 && lit === 5 ? 1 + 0.25 * (1 - p(fifth, 10)) : 1})`}>
              <circle r={62} fill={i < lit ? palette.accent : "#DCCFAE"} />
              <text y={28} textAnchor="middle" fontSize={78} fontWeight={800} fill={palette.bg}>{i + 1}</text>
            </g>
          ))}
        </Canvas>
        <Type x={70} y={215} size={110}>MELBOURNE</Type>
      </Cut>
      <Cut from={one}>
        <Canvas>
          <clipPath id="uncut"><rect x={mx + 60} y={0} width={2000} height={1920} /></clipPath>
          <clipPath id="cut"><rect x={-100} y={0} width={mx + 160} height={1920} /></clipPath>
          <g clipPath="url(#uncut)"><Grass x={-20} w={1120} y={1180} height={280} /></g>
          <g clipPath="url(#cut)"><Grass x={-20} w={1120} y={1180} height={90} /></g>
          <Soil y={1180} h={110} />
          <Mower x={mx} y={1100} />
          {Array.from({ length: 14 }, (_, i) => {
            const t = (frame * 1.3 + i * 5) % 34;
            return <rect key={i} x={mx + 130 + t * (3 + random(`c${i}`) * 9)} y={900 - t * 15 + t * t * 0.5 - random(`d${i}`) * 60} width={8} height={36} fill={LIGHT} transform={`rotate(${t * 14 + i * 40} ${mx + 130 + t * 6} ${900 - t * 10})`} />;
          })}
        </Canvas>
        {frame >= hair ? <Cut from={hair}><Type x={56} y={330} size={215} color={palette.accent}>HAIRCUT</Type></Cut> : <Type x={62} y={330} size={130}>THE PLAN</Type>}
      </Cut>
    </>
  );
};

/** The pitch from above. The ball lands, then goes straight or darts. */
const Pitch = ({ x, green, bend, t, label }: { x: number; green: boolean; bend: number; t: number; label: string }) => {
  const bounce = 0.55, top = 330, bottom = 1130;
  const at = (k: number): [number, number] => [x + (k > bounce ? ((k - bounce) / (1 - bounce)) * bend : 0), top + (bottom - top) * k];
  const [bx, by] = at(t);
  const [cx, cy] = at(bounce);
  return (
    <g>
      <rect x={x - 205} y={290} width={410} height={890} fill={green ? palette.muted : "#E5C78F"} />
      {green && Array.from({ length: 170 }, (_, i) => <rect key={i} x={x - 200 + random(`px${i}`) * 394} y={294 + random(`py${i}`) * 850} width={6} height={30} fill={LIGHT} />)}
      <path d={`M${x} ${top} L${cx} ${cy}${t > bounce ? ` L${bx} ${by}` : ""}`} stroke={palette.bg} strokeWidth={12} strokeDasharray="4 24" strokeLinecap="round" fill="none" />
      {t > bounce && <ellipse cx={cx} cy={cy} rx={34} ry={14} fill="none" stroke={palette.bg} strokeWidth={8} />}
      <g fill={palette.ink}>{[-1, 0, 1].map((k) => <circle key={k} cx={x + k * 30} cy={1150} r={11} />)}</g>
      <Ball x={bx} y={by} r={36} turn={t * 500} />
      <text x={x} y={262} textAnchor="middle" fontSize={76} fontWeight={800} fill={palette.ink}>{label}</text>
    </g>
  );
};

const Sideways = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const soil = cue("soil"), grass = cue("grass"), greener = cue("greener") - 4, ball = cue("balls"), side = cue("sideways");
  const run = Math.max(0, frame - greener);
  const slow = Math.min(1, run / (side + 8 - greener));
  const roll = -160 + frame * 13;
  return (
    <>
      <Cut from={0} to={greener}>
        <Canvas>
          <Soil x={90} w={900} y={760} h={420} />
          <Grass x={90} w={900} y={760} height={60 * p(grass - 6, 12)} step={14} thick={10} />
          <g transform={`translate(${roll} ${560 - (frame > grass - 8 ? 0 : 0)})`}>
            <path d="M0 0 L-260 -200" stroke={palette.ink} strokeWidth={22} strokeLinecap="round" />
            <circle r={200} fill={palette.accent} /><circle r={150} fill={palette.bg} />
            <path d="M-150 0 H150 M0 -150 V150" stroke={palette.accent} strokeWidth={26} transform={`rotate(${(roll / 200) * 57.3})`} />
            <circle r={34} fill={palette.ink} />
          </g>
        </Canvas>
        {frame >= soil && <Type x={300} y={900} size={190} color={palette.bg}>SOIL</Type>}
        {frame >= grass && <Cut from={grass}><Type x={90} y={560} size={150} color={palette.muted}>+ GRASS</Type></Cut>}
      </Cut>
      <Cut from={greener}>
        <Canvas>
          <Pitch x={295} green={false} bend={0} t={slow} label="less grass" />
          <Pitch x={785} green bend={150} t={slow} label="more grass" />
        </Canvas>
        {frame >= side && <Cut from={side}><Type x={580} y={1205} size={86} color={palette.accent}>SIDEWAYS</Type></Cut>}
        {frame < side && frame >= ball && <Type x={62} y={1205} size={90}>same ball</Type>}
      </Cut>
    </>
  );
};

const Fallen = ({ n, cols, x, y, dx, dy, h, at, every, color }: { n: number; cols: number; x: number; y: number; dx: number; dy: number; h: number; at: number; every: number; color: string }) => {
  const frame = useCurrentFrame();
  return <>{Array.from({ length: n }, (_, i) => {
    const t = frame - at - i * every;
    return t < 0 ? null : <Wicket key={i} x={x + (i % cols) * dx} y={y + Math.floor(i / cols) * dy} h={h} fall={Math.max(0, Math.min(1, (t - 1) / 5))} color={color} />;
  })}</>;
};

const Ruler = ({ x, y }: { x: number; y: number }) => (
  <g>
    <rect x={x} y={y - 11 * MM} width={120} height={11 * MM} fill={palette.ink} />
    {Array.from({ length: 11 }, (_, i) => <line key={i} x1={x + 120} x2={x + (i % 5 ? 85 : 60)} y1={y - i * MM} y2={y - i * MM} stroke={palette.bg} strokeWidth={6} />)}
    {[5, 10].map((n) => <text key={n} x={x + 8} y={y - n * MM + 16} fontSize={44} fontWeight={800} fill={palette.bg}>{n}</text>)}
  </g>
);

const Ten = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const seven = cue("7"), y2025 = cue("2025"), ten = cue("10"), heat = cue("heat"), many = cue("36");
  const y = 1180;
  const sun = p(heat, 20);
  return (
    <>
      <Cut from={0} to={many}>
        <Canvas>
          <g transform={`translate(890 ${290 - (1 - sun) * 520})`}>
            <circle r={95} fill="#F29F1F" />
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={-9} y={-160} width={18} height={44} rx={9} fill="#F29F1F" transform={`rotate(${i * 36 + frame})`} />)}
          </g>
          <Ruler x={70} y={y} />
          <Grass x={220} w={370} y={y} height={7 * MM * (0.35 + 0.65 * p(0, 18))} seed="a" />
          {frame >= y2025 && <Grass x={640} w={370} y={y} height={7 * MM * p(y2025, 8) + 3 * MM * p(ten - 4, 12)} seed="b" />}
          {frame >= ten && <path d={`M640 ${y - 7 * MM} H1010 M640 ${y - 10 * MM} H1010`} stroke={palette.accent} strokeWidth={8} strokeDasharray="22 14" />}
          <Soil y={y} h={110} />
          <text x={405} y={y + 78} textAnchor="middle" fontSize={76} fontWeight={800} fill={palette.bg}>2024</text>
          {frame >= y2025 && <text x={825} y={y + 78} textAnchor="middle" fontSize={76} fontWeight={800} fill={palette.bg}>2025</text>}
        </Canvas>
        {frame >= seven && <Type x={232} y={y - 7 * MM - 150} size={130}>7 mm</Type>}
        {frame >= ten && <Type x={640} y={y - 10 * MM - 140} size={130} color={palette.accent}>10 mm</Type>}
        {frame >= heat && <Type x={70} y={245} size={92}>HEAT AHEAD</Type>}
      </Cut>
      <Cut from={many}>
        <Type x={54} y={215} size={330} color={palette.accent}>36</Type>
        <Type x={470} y={270} size={110}>WICKETS</Type>
        <Type x={470} y={385} size={110}>2 DAYS</Type>
        <Canvas><Fallen n={36} cols={9} x={105} y={740} dx={108} dy={160} h={88} at={many} every={1} color={palette.ink} /></Canvas>
      </Cut>
    </>
  );
};

const Ticket = ({ x, y, turn, fill }: { x: number; y: number; turn: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <path d="M-150 -75 H150 V-24 A24 24 0 0 0 150 24 V75 H-150 V24 A24 24 0 0 0 -150 -24 Z" fill={fill} stroke={palette.bg} strokeWidth={8} />
    <line x1={70} x2={70} y1={-62} y2={62} stroke={palette.bg} strokeWidth={6} strokeDasharray="10 10" />
    <text x={-38} y={22} textAnchor="middle" fontSize={62} fontWeight={800} fill={palette.bg}>DAY 3</text>
  </g>
);

const Refund = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const back = cue("refunded"), loss = cue("The");
  const gone = Math.max(0, frame - back);
  return (
    <>
      <Cut from={0} to={loss}>
        <Canvas>
          {Array.from({ length: 24 }, (_, i) => {
            const drop = Math.max(0, 1 - frame / (6 + i * 0.7));
            return <Ticket key={i} x={212 + (i % 4) * 219 + (random(`tx${i}`) - 0.5) * 60 + gone * gone * 1.1 * (i % 4 > 1 ? 1 : -1)} y={700 + Math.floor(i / 4) * 98 - (i > 5 ? drop * 900 : 0) } turn={(random(`tt${i}`) - 0.5) * 34 + gone * 0.6} fill={i % 3 ? palette.muted : palette.accent} />;
          })}
        </Canvas>
        <Type x={56} y={245} size={236} color={palette.accent}>90,000+</Type>
        <Type x={70} y={485} size={88}>{frame >= back ? "TICKETS REFUNDED" : "TICKETS"}</Type>
      </Cut>
      <Cut from={loss}>
        <div style={{ position: "absolute", left: -60, right: -60, top: -80, height: 1370, background: palette.accent }} />
        <Type x={62} y={250} size={150} color={palette.bg}>LOST</Type>
        {frame >= cue("10") - 2 && <Cut from={cue("10") - 2}>
          <Type x={50} y={440} size={400} color={palette.bg}>A$10</Type>
          <Type x={56} y={850} size={245} color={palette.bg}>MILLION</Type>
        </Cut>}
        <Canvas><rect x={62} y={1130} width={Math.min(950, (frame - loss) * 22)} height={26} fill={palette.bg} /></Canvas>
        <Type x={62} y={1185} size={62} color={palette.bg}>about US$6.7 million</Type>
      </Cut>
    </>
  );
};

const ThisYear = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const six = cue("6"), rain = cue("Rain"), but = cue("but"), n24 = cue("24");
  const y = 1180;
  return (
    <>
      <Cut from={0} to={rain}>
        <Canvas>
          <Ruler x={70} y={y} />
          <Grass x={220} w={790} y={y} height={MM * (10 - 3 * p(six - 6, 14))} seed="c" />
          {frame >= six && <><rect x={220} y={y - 8 * MM} width={790} height={2 * MM} fill={palette.accent} opacity={0.3} />
            <path d={`M220 ${y - 6 * MM} H1010 M220 ${y - 8 * MM} H1010`} stroke={palette.accent} strokeWidth={8} /></>}
          <Soil y={y} h={110} />
        </Canvas>
        <Type x={70} y={225} size={110}>2026 PLAN</Type>
        {frame >= six && <Cut from={six}><Type x={215} y={360} size={205} color={palette.accent}>6–8 mm</Type></Cut>}
      </Cut>
      <Cut from={rain} to={but}>
        <Canvas>
          {Array.from({ length: 60 }, (_, i) => {
            const ry = 560 + ((random(`ry${i}`) * 420 + (frame - rain) * 24) % 420);
            return <line key={i} x1={210 + random(`rx${i}`) * 680} x2={196 + random(`rx${i}`) * 680} y1={ry} y2={ry + 50} stroke="#3F7FA6" strokeWidth={9} strokeLinecap="round" />;
          })}
          <g fill={palette.ink}><circle cx={360} cy={470} r={125} /><circle cx={540} cy={390} r={165} /><circle cx={730} cy={460} r={135} /><rect x={240} y={460} width={620} height={135} rx={67} /></g>
          <rect x={90} y={1080} width={900} height={90} fill="#DCCFAE" />
          <rect x={90} y={1080} width={900 * (29 / 90) * p(rain, 14)} height={90} fill={palette.accent} />
        </Canvas>
        <Type x={90} y={1195} size={62}>Day 1: 29 of 90 overs bowled</Type>
      </Cut>
      <Cut from={but}>
        <Canvas>
          <Fallen n={36} cols={9} x={125} y={450} dx={104} dy={104} h={60} at={but} every={0} color={palette.ink} />
          {frame >= n24 - 10 && <Fallen n={24} cols={9} x={125} y={1040} dx={104} dy={104} h={60} at={n24 - 10} every={0.6} color={palette.accent} />}
        </Canvas>
        <Type x={90} y={235} size={73}>2025: 36 wickets, 2 days</Type>
        <Type x={90} y={835} size={73} color={palette.accent}>{frame >= n24 ? "2026: 24 wickets, 4 days" : "2026: 4 days"}</Type>
      </Cut>
    </>
  );
};

const Late = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const hot = cue("41"), late = cue("One"), sub = cue("Subscribe");
  const temp = 15 + 26 * p(hot - 14, 22);
  const top = 1000 - ((temp - 0) / 50) * 700;
  const cutX = -200 + Math.max(0, frame - sub - 4) * 10;
  return (
    <>
      <Cut from={0} to={late}>
        <Canvas>
          <rect x={120} y={230} width={170} height={860} rx={85} fill={palette.ink} />
          <circle cx={205} cy={1110} r={150} fill={palette.ink} />
          <rect x={155} y={265} width={100} height={800} rx={50} fill={palette.bg} />
          <circle cx={205} cy={1110} r={112} fill={palette.accent} />
          <rect x={155} y={top + Math.sin(frame / 5) * 4} width={100} height={1060 - top} rx={20} fill={palette.accent} />
          {[0, 10, 20, 30, 40, 50].map((d) => <g key={d}><line x1={300} x2={345} y1={1000 - d * 14} y2={1000 - d * 14} stroke={palette.ink} strokeWidth={8} /><text x={362} y={1000 - d * 14 + 16} fontSize={46} fontWeight={800} fill={palette.ink}>{d}</text></g>)}
        </Canvas>
        {frame < hot ? <><Type x={490} y={520} size={150}>THAT</Type><Type x={490} y={660} size={170}>HEAT?</Type></>
          : <Cut from={hot}><Type x={470} y={440} size={290} color={palette.accent}>41°C</Type><Type x={480} y={740} size={80}>Melbourne</Type><Type x={480} y={835} size={80}>Dec 29, 2026</Type></Cut>}
      </Cut>
      <Cut from={late} to={sub}>
        <div style={{ position: "absolute", left: -60, right: -60, top: -80, height: 1370, background: palette.muted }} />
        <Type x={50} y={300} size={270} color={palette.bg}>1 YEAR</Type>
        <Type x={40} y={580} size={430} color={palette.bg}>LATE</Type>
        <Canvas><g transform={`translate(${200 + (frame - late) * 9} 1110)`}><circle r={75} fill="#F29F1F" />{Array.from({ length: 10 }, (_, i) => <rect key={i} x={-8} y={-126} width={16} height={34} rx={8} fill="#F29F1F" transform={`rotate(${i * 36 + frame * 4})`} />)}</g></Canvas>
      </Cut>
      <Cut from={sub}>
        <Type x={56} y={290} size={196} color={palette.accent}>Subscribe</Type>
        <Type x={66} y={510} size={76}>tiny reasons, big stories</Type>
        <Canvas>
          <clipPath id="uncut2"><rect x={cutX + 60} y={0} width={2600} height={1920} /></clipPath>
          <clipPath id="cut2"><rect x={-300} y={0} width={cutX + 360} height={1920} /></clipPath>
          <g clipPath="url(#uncut2)"><Grass x={-20} w={1120} y={1180} height={10 * 22} /></g>
          <g clipPath="url(#cut2)"><Grass x={-20} w={1120} y={1180} height={7 * 22} /></g>
          <Soil y={1180} h={110} />
          <Mower x={cutX} y={1050} />
        </Canvas>
      </Cut>
    </>
  );
};

export const scenes = [Opening, Haircut, Sideways, Ten, Refund, ThisYear, Late];
