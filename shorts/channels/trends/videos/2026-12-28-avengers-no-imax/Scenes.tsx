import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

/** A hard cut: on screen from `from` until `to`, landing with a slam and a little shake. */
const Cut = ({ from, to = Infinity, children }: { from: number; to?: number; children: ReactNode }) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f >= to - from) return null;
  const scale = [1.08, 1.02][f] ?? 1 + f * 0.0004;
  const shake = f < 2 ? 12 : 0;
  const x = Math.round((random(`x${f}`) - 0.5) * 2 * shake), y = Math.round((random(`y${f}`) - 0.5) * 2 * shake);
  return <div style={{ position: "absolute", inset: 0, transform: `translate(${x}px, ${y}px) scale(${scale})`, transformOrigin: "540px 760px" }}>{children}</div>;
};

const Type = ({ x = 70, y, size, color = palette.ink, children }: { x?: number; y: number; size: number; color?: string; children: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, fontSize: size, fontWeight: 800, lineHeight: 0.86, letterSpacing: size > 90 ? "-0.045em" : "-0.01em", color, whiteSpace: "nowrap" }}>{children}</div>
);

const Field = ({ color = palette.accent, top = 0, bottom = 1290 }: { color?: string; top?: number; bottom?: number }) => (
  <div style={{ position: "absolute", left: -60, right: -60, top: top - (top ? 0 : 80), height: bottom - top + (top ? 0 : 80), background: color }} />
);

/** Rows of seat backs, seen from behind. */
const Seats = ({ y, color = palette.muted }: { y: number; color?: string }) => (
  <g fill={color}>
    {[0, 1].flatMap((row) => Array.from({ length: 9 }, (_, i) => (
      <rect key={`${row}${i}`} x={-10 + i * 125 - row * 62} y={y + row * 62} width={108} height={110} rx={26} opacity={row ? 1 : 0.6} />
    )))}
  </g>
);

/** A tall cinema screen showing sand hills under a sun. */
const DuneScreen = ({ x, y, w, h, drift }: { x: number; y: number; w: number; h: number; drift: number }) => (
  <g>
    <clipPath id="screen"><rect x={x} y={y} width={w} height={h} /></clipPath>
    <rect x={x} y={y} width={w} height={h} fill={palette.ink} />
    <g clipPath="url(#screen)">
      <circle cx={x + w * 0.77} cy={y + h * 0.36 + drift * 0.5} r={w * 0.13} fill={palette.accent} />
      <path d={`M${x - 200 + drift} ${y + h * 0.72} Q${x + w * 0.3 + drift} ${y + h * 0.42} ${x + w * 0.62 + drift} ${y + h * 0.7} T${x + w + 300 + drift} ${y + h * 0.6} V${y + h} H${x - 200} Z`} fill="#F2B78F" />
      <path d={`M${x - 100 - drift} ${y + h * 0.9} Q${x + w * 0.5 - drift} ${y + h * 0.6} ${x + w * 0.95 - drift} ${y + h * 0.84} T${x + w + 400} ${y + h * 0.86} V${y + h} H${x - 100} Z`} fill={palette.accent} />
    </g>
    <rect x={x} y={y} width={w} height={h} fill="none" stroke={palette.muted} strokeWidth={14} />
  </g>
);

const Opening = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const broke = cue("broke"), record = cue("opening"), without = cue("without"), one = cue("one");
  return (
    <>
      <Cut from={0} to={broke}><Type x={-24} y={520} size={400} color={palette.accent}>AVEN</Type><Type x={-24} y={850} size={400} color={palette.accent}>GERS</Type></Cut>
      <Cut from={broke} to={record}><Field /><Type x={50} y={600} size={305} color={palette.bg}>BROKE</Type></Cut>
      <Cut from={record} to={without}><Type y={430} size={150}>THE OPENING</Type><Type x={56} y={600} size={235} color={palette.accent}>RECORD</Type>
        <Canvas><rect x={70} y={880} width={Math.min(940, (frame - record) * 60)} height={60} fill={palette.accent} /></Canvas></Cut>
      <Cut from={without}>
        <Canvas>
          <rect x={150} y={250} width={780} height={600} fill={frame >= one ? palette.ink : palette.muted} />
          <Seats y={1060} />
        </Canvas>
        {frame >= one && <Type x={398} y={330} size={500} color={palette.bg}>0</Type>}
        <Type x={150} y={905} size={86} color={palette.accent}>US IMAX SCREENS</Type>
      </Cut>
    </>
  );
};

const Taken = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const but = cue("But"), dune = cue("Dune");
  const n = Math.round(365 * p(cue("365") - 6, 34));
  return (
    <>
      <Cut from={0} to={but}>
        <Type y={300} size={166}>DOOMSDAY</Type>
        <Type x={56} y={550} size={372} color={palette.accent}><span style={{ fontVariantNumeric: "tabular-nums" }}>${n}</span></Type>
        <Type y={940} size={200} color={palette.accent}>MILLION</Type>
        <div style={{ opacity: p(cue("first"), 6) }}><Type x={76} y={1160} size={62}>first weekend, US and Canada</Type></div>
      </Cut>
      <Cut from={but}>
        <Canvas>
          <DuneScreen x={130} y={230} w={820} h={620} drift={(frame - but) * 0.7} />
          <Seats y={1090} />
        </Canvas>
        {frame >= cue("gone") && <Cut from={cue("gone")}><Type x={175} y={290} size={132} color={palette.bg}>TAKEN</Type></Cut>}
        {frame >= dune && <Cut from={dune}><Type x={130} y={910} size={104} color={palette.accent}>Dune: Part Three</Type></Cut>}
      </Cut>
    </>
  );
};

const Page = ({ month, day, year }: { month: string; day: string; year: string }) => (
  <g>
    <rect x={-210} y={-250} width={420} height={500} rx={24} fill={palette.ink} />
    <path d="M-210 -130 V-226 Q-210 -250 -186 -250 H186 Q210 -250 210 -226 V-130 Z" fill={palette.muted} />
    <text x={0} y={-166} textAnchor="middle" fontSize={74} fontWeight={800} fill={palette.ink}>{month}</text>
    <text x={0} y={120} textAnchor="middle" fontSize={270} fontWeight={800} letterSpacing="-12" fill={palette.bg}>{day}</text>
    <text x={0} y={204} textAnchor="middle" fontSize={56} fontWeight={800} fill={palette.muted}>{year}</text>
    {[-110, 110].map((x) => <rect key={x} x={x - 11} y={-290} width={22} height={76} rx={11} fill={palette.accent} />)}
  </g>
);

const Tag = ({ x, y, w, fill, color, children }: { x: number; y: number; w: number; fill: string; color: string; children: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-62} width={w} height={124} rx={14} fill={fill} stroke={palette.bg} strokeWidth={10} />
    <text x={0} y={30} textAnchor="middle" fontSize={88} fontWeight={800} letterSpacing="-2" fill={color}>{children}</text>
  </g>
);

const Calendar = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const start = cue("Dune"), due = cue("Avengers"), moved = cue("moved"), same = cue("same");
  const travel = p(moved, same - moved);
  const hit = frame >= same && frame < same + 8 ? Math.round((random(`h${frame}`) - 0.5) * 26) : 0;
  const claim = p(cue("claimed"), 5);
  const split = p(due - 4, 8);
  return (
    <>
      <Cut from={0} to={start}><Field /><Type x={60} y={400} size={170} color={palette.bg}>BLAME</Type><Type x={60} y={580} size={330} color={palette.bg}>THE</Type><Type x={56} y={890} size={186} color={palette.bg}>CALENDAR</Type></Cut>
      {frame >= start && (
        <>
          <Canvas>
            <g transform={`translate(${540 + split * 230 + hit} ${700 + hit}) scale(${1.45 - split * 0.45})`}><Page month="DEC" day="18" year="2026" /></g>
            {split > 0 && <g transform={`translate(${280 - (1 - split) * 700} 700)`} opacity={1 - travel * 0.65}><Page month="MAY" day="1" year="2026" /></g>}
            {claim > 0 && <Tag x={540 + split * 230 + hit} y={1130 - split * 120 - (1 - claim) * 80} w={330} fill={palette.accent} color={palette.bg}>Dune</Tag>}
            {split > 0 && <Tag x={280 - (1 - split) * 700 + travel * 460 + hit} y={1010 + Math.min(1, travel * 3) * 145} w={480} fill={palette.ink} color={palette.bg}>Avengers</Tag>}
          </Canvas>
          {frame < due - 4 && frame >= cue("2024") && <Cut from={cue("2024")}><Type x={280} y={196} size={70} color={palette.accent}>claimed in 2024</Type></Cut>}
          {frame >= same && <Cut from={same}><Type x={70} y={200} size={185} color={palette.accent}>SAME DAY</Type></Cut>}
        </>
      )}
    </>
  );
};

const Reel = ({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <circle r={r} fill={palette.ink} />
    {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={0} cy={-r * 0.58} r={r * 0.23} fill={palette.bg} transform={`rotate(${a})`} />)}
    <circle r={r * 0.14} fill={palette.accent} />
  </g>
);

const Camera = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const and = cue("And"), three = cue("three");
  const days = Math.max(0, Math.min(21, Math.floor((frame - three) / 1.2) + 1));
  return (
    <>
      <Cut from={0} to={and}>
        <Canvas>
          <Reel x={390} y={500} r={175} turn={frame * 5} />
          <Reel x={720} y={545} r={130} turn={frame * 6.7} />
          <rect x={240} y={665} width={560} height={300} rx={26} fill={palette.accent} />
          <path d="M800 745 L890 745 L985 690 V940 L890 885 H800 Z" fill={palette.ink} />
          <rect x={290} y={715} width={190} height={120} rx={12} fill={palette.bg} />
          <circle cx={680} cy={815} r={70} fill={palette.bg} /><circle cx={680} cy={815} r={26} fill={palette.ink} />
          <rect x={170} y={720} width={70} height={90} rx={12} fill={palette.ink} />
          <path d="M520 965 L330 1270 M520 965 L520 1270 M520 965 L710 1270" stroke={palette.muted} strokeWidth={28} strokeLinecap="round" />
        </Canvas>
        {frame >= cue("partly") && <Cut from={cue("partly")}><Type x={70} y={210} size={78}>partly shot on IMAX film</Type></Cut>}
      </Cut>
      <Cut from={and}>
        <Type x={70} y={250} size={118}>ALL TO ITSELF</Type>
        <Canvas>
          {Array.from({ length: 21 }, (_, i) => (
            <rect key={i} x={74 + (i % 7) * 134} y={420 + Math.floor(i / 7) * 144} width={122} height={132} rx={14} fill={i < days ? palette.accent : palette.muted} />
          ))}
        </Canvas>
        {frame >= three && <Cut from={three}><Type x={58} y={930} size={214} color={palette.accent}>3 WEEKS</Type></Cut>}
        {frame < three && <Type x={70} y={940} size={96} color={palette.ink}>one movie</Type>}
      </Cut>
    </>
  );
};

/** One dot is one theater: 3,602, of which 450 are IMAX. The money bar is to scale too. */
const COLS = 74;
const dots = (from: number, to: number) => {
  let d = "";
  for (let i = from; i < to; i++) d += `M${72 + (i % COLS) * 12.7} ${440 + Math.floor(i / COLS) * 10.4}h8v7h-8z`;
  return d;
};
const Worth = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const dune = cue("Dune"), few = cue("450"), forty = cue("40");
  const shown = Math.round(3602 * p(dune, 30)), lit = Math.round(450 * p(few, 12));
  const bar = p(forty, 16);
  return (
    <>
      <Cut from={0} to={dune}><Field /><Type x={50} y={490} size={258} color={palette.bg}>WORTH</Type><Type x={380} y={740} size={480} color={palette.bg}>IT?</Type></Cut>
      {frame >= dune && (
        <>
          <Canvas>
            <path d={dots(lit, Math.max(lit, shown))} fill={palette.ink} opacity={0.5} />
            <path d={dots(0, lit)} fill={palette.accent} />
            {frame >= few && <>
              <rect x={72} y={1030} width={936} height={110} fill={palette.muted} />
              <rect x={72} y={1030} width={936 * 0.4 * bar} height={110} fill={palette.accent} />
            </>}
          </Canvas>
          {frame < few
            ? <><Type x={66} y={230} size={150}>{shown.toLocaleString("en-US")}</Type><Type x={72} y={372} size={50}>theaters. One dot each.</Type></>
            : <Cut from={few}><Type x={66} y={230} size={150} color={palette.accent}>450</Type><Type x={350} y={300} size={62}>IMAX screens</Type></Cut>}
          {frame >= few && <Type x={72} y={972} size={46}>Dune’s opening money</Type>}
          {frame >= forty + 5 && <Cut from={forty + 5}><Type x={92} y={1050} size={92} color={palette.bg}>40%</Type><Type x={72} y={1168} size={54} color={palette.accent}>$31.4M of $78M</Type></Cut>}
        </>
      )}
    </>
  );
};

const Stamp = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const infinity = cue("Infinity"), not = cue("not"), stamp = cue("stamp");
  const second = frame >= not;
  const down = Math.max(0, Math.min(1, (frame - (stamp - 10)) / 10)) ** 3;
  const lift = Math.max(0, Math.min(1, (frame - stamp - 7) / 16));
  const y = 640 - (1 - down) * 330 - lift * 1000;
  return (
    <>
      <Cut from={0} to={infinity}><Type x={-16} y={420} size={350} color={palette.accent}>ITS</Type><Type x={180} y={690} size={350} color={palette.accent}>OWN</Type><Type x={-16} y={960} size={350} color={palette.accent}>LABEL</Type></Cut>
      <Cut from={infinity} to={not}><Field /><Type x={50} y={480} size={250} color={palette.bg}>Infinity</Type><Type x={50} y={730} size={300} color={palette.bg}>Vision</Type></Cut>
      {second && (
        <>
          <Canvas>
            <rect x={110} y={560} width={860} height={440} fill={palette.ink} />
            <rect x={110} y={560} width={860} height={440} fill="none" stroke={palette.muted} strokeWidth={14} />
            {frame >= stamp && (
              <g transform="translate(540 780) rotate(-7)">
                <rect x={-310} y={-125} width={620} height={250} rx={22} fill="none" stroke={palette.accent} strokeWidth={16} />
                <text x={0} y={-10} textAnchor="middle" fontSize={92} fontWeight={800} fill={palette.accent}>CERTIFIED</text>
                <text x={0} y={78} textAnchor="middle" fontSize={70} fontWeight={800} fill={palette.accent}>Infinity Vision</text>
              </g>
            )}
            <Seats y={1110} />
            {frame >= stamp - 14 && lift < 1 && (
              <g transform={`translate(540 ${y + 20}) rotate(-7)`} opacity={1}>
                <rect x={-320} y={0} width={640} height={110} rx={16} fill={palette.muted} />
                <rect x={-60} y={-130} width={120} height={140} fill={palette.accent} />
                <circle cx={0} cy={-150} r={84} fill={palette.accent} />
              </g>
            )}
          </Canvas>
          {frame < stamp - 14 && <Cut from={not}><Type x={66} y={230} size={190}>NOT A</Type><Type x={66} y={400} size={128} color={palette.accent}>NEW SCREEN</Type></Cut>}
          {frame >= cue("already") && <Cut from={cue("already")}><Type x={106} y={440} size={76}>same screens as before</Type></Cut>}
        </>
      )}
    </>
  );
};

/** Bar heights are to scale: 365 against 78. */
const Booked = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const but = cue("But"), booked = cue("booked");
  const grow = 0.15 + 0.85 * p(0, 26);
  const tall = 780 * grow, short = (780 * 78) / 365 * grow;
  return (
    <>
      <Cut from={0} to={but}>
        <Canvas>
          <rect x={90} y={1180 - tall} width={430} height={tall} fill={palette.accent} />
          <rect x={570} y={1180 - short} width={430} height={short} fill={palette.ink} />
        </Canvas>
        <Type x={125} y={1180 - tall + 34} size={106} color={palette.bg}>$365M</Type>
        <Type x={590} y={1180 - short - 130} size={130}>$78M</Type>
        <Type x={90} y={1204} size={70} color={palette.accent}>Avengers</Type><Type x={570} y={1204} size={70}>Dune</Type>
      </Cut>
      <Cut from={but}>
        <Canvas>
          <DuneScreen x={70} y={230} w={940} h={700} drift={(frame - but) * 0.8} />
          <Seats y={1100} />
        </Canvas>
        {frame >= booked && (
          <Cut from={booked}>
            <Canvas><rect x={110} y={620} width={860} height={340} rx={24} fill={palette.bg} stroke={palette.accent} strokeWidth={14} transform="rotate(-4 540 790)" /></Canvas>
            <div style={{ position: "absolute", inset: 0, transform: "rotate(-4deg)", transformOrigin: "540px 790px" }}>
              <Type x={165} y={665} size={150} color={palette.accent}>BOOKED</Type><Type x={165} y={805} size={150} color={palette.ink}>FIRST</Type>
            </div>
          </Cut>
        )}
      </Cut>
    </>
  );
};

export const scenes = [Opening, Taken, Calendar, Camera, Worth, Stamp, Booked];
