import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const DEEP = "#0B1466";

/** A hard cut that lands slightly too big and settles in two frames. */
const Cut = ({ from, to = Infinity, children }: { from: number; to?: number; children: ReactNode }) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f >= to - from) return null;
  return <div style={{ position: "absolute", inset: 0, transform: `scale(${[1.07, 1.02][f] ?? 1})`, transformOrigin: "540px 740px" }}>{children}</div>;
};

const Type = ({ x = 70, y, size, color = palette.ink, children }: { x?: number; y: number; size: number; color?: string; children: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, fontSize: size, fontWeight: 800, lineHeight: 0.9, letterSpacing: size > 90 ? "-0.04em" : "-0.01em", color, whiteSpace: "nowrap" }}>{children}</div>
);

const Snow = ({ n = 46, speed = 5 }: { n?: number; speed?: number }) => {
  const frame = useCurrentFrame();
  return <g fill={palette.ink}>{Array.from({ length: n }, (_, i) => {
    const y = (random(`y${i}`) * 1290 + frame * speed * (0.6 + random(`v${i}`))) % 1265;
    return <circle key={i} cx={random(`x${i}`) * 1080 + Math.sin(frame / 20 + i) * 18} cy={y} r={5 + random(`r${i}`) * 9} opacity={0.75} />;
  })}</g>;
};

/** A record. `turn` in degrees; the two shines make the spin visible. */
const Disc = ({ x, y, r, turn, label = palette.accent, notch = true, children }: { x: number; y: number; r: number; turn: number; label?: string; notch?: boolean; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={DEEP} />
    {[0.92, 0.82, 0.72, 0.62, 0.52].map((k) => <circle key={k} r={r * k} fill="none" stroke={palette.muted} strokeWidth={3} opacity={0.6} />)}
    <g transform={`rotate(${turn})`}>
      {[0, 180].map((a) => <path key={a} transform={`rotate(${a})`} d={`M0 0 L${r * 0.95} ${-r * 0.16} A${r} ${r} 0 0 1 ${r * 0.95} ${r * 0.16} Z`} fill={palette.ink} opacity={0.2} />)}
      <circle r={r * 0.38} fill={label} />
      {notch && <rect x={-r * 0.04} y={-r * 0.33} width={r * 0.08} height={r * 0.14} fill={DEEP} />}
    </g>
    {children}
    <circle r={r * 0.045} fill={palette.bg} />
  </g>
);

const Play = ({ x, y, s, fill = palette.accent }: { x: number; y: number; s: number; fill?: string }) => (
  <path d={`M${x - s * 0.42} ${y - s * 0.5} L${x + s * 0.5} ${y} L${x - s * 0.42} ${y + s * 0.5} Z`} fill={fill} />
);

const Tree = ({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -50 L26 -12 H13 L36 22 H8 V44 H-8 V22 H-36 L-13 -12 H-26 Z" fill={fill} />
);

const Opening = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const sold = cue("sold"), n = cue("4,000"), all = cue("all");
  return (
    <>
      <Cut from={0} to={sold}>
        <Canvas><Disc x={540} y={930 - 40 * p(0, 14)} r={360} turn={frame * 6} /></Canvas>
        <Type x={56} y={225} size={270} color={palette.accent}>NO. 1</Type>
      </Cut>
      <Cut from={sold} to={n}>
        <Canvas><Disc x={540} y={905} r={360 + (frame - sold) * 1.2} turn={frame * 6} /></Canvas>
        <Type x={62} y={250} size={250}>SOLD</Type>
      </Cut>
      <Cut from={n}>
        <Type x={50} y={250} size={370} color={palette.accent}>4,000</Type>
        <Type x={62} y={655} size={150}>{frame < all ? "COPIES" : "ALL WEEK"}</Type>
        <Canvas>
          <rect x={70} y={1165} width={940} height={24} fill={palette.muted} />
          {[0, 1, 2, 3].map((i) => {
            const d = p(n + i * 3, 9);
            return (
              <g key={i} transform={`translate(${185 + i * 237} ${1055 - (1 - d) * 170 + Math.sin(frame / 7 + i) * 4 * d})`} opacity={Math.min(1, d * 3)}>
                <circle cx={36} r={92} fill={DEEP} /><circle cx={36} r={30} fill={palette.accent} />
                <rect x={-105} y={-105} width={175} height={210} fill={palette.ink} />
                <Tree x={-17} y={5} s={1.6} fill={palette.bg} />
              </g>
            );
          })}
        </Canvas>
      </Cut>
    </>
  );
};

const Gap = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const died = cue("died"), last = cue("last") - 4, year = cue("1958"), gap = cue("gap");
  const lift = p(died, 16);
  const swept = 69 * p(year + 6, 48);
  return (
    <>
      <Cut from={0} to={last}>
        <Canvas>
          <Disc x={470} y={905} r={305} turn={Math.min(frame, died) * 6 + 40 * lift} />
          <g transform={`rotate(${-15 * lift} 930 600)`}>
            <path d="M930 600 L900 930 L720 1010" stroke={palette.ink} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x={680} y={985} width={70} height={52} rx={8} fill={palette.accent} transform="rotate(-24 715 1011)" />
          </g>
          <circle cx={930} cy={600} r={52} fill={palette.ink} /><circle cx={930} cy={600} r={22} fill={palette.bg} />
        </Canvas>
        {frame < died
          ? <Type x={60} y={235} size={118}>BING CROSBY</Type>
          : <Cut from={died}><Type x={60} y={235} size={118}>DIED IN</Type><Type x={56} y={345} size={230} color={palette.accent}>1977</Type></Cut>}
      </Cut>
      <Cut from={last}>
        <Canvas>
          {Array.from({ length: 69 }, (_, i) => (
            <rect key={i} x={-9} y={-440} width={18} height={120} rx={5} fill={i < swept ? palette.accent : palette.muted} opacity={i < swept ? 1 : 0.55} transform={`translate(540 760) rotate(${(i * 360) / 69 + 2.6}) translate(0 ${i < swept && i > swept - 3 ? -14 : 0})`} />
          ))}
        </Canvas>
        <div style={{ position: "absolute", left: 0, right: 0, top: 590, textAlign: "center", fontWeight: 800, lineHeight: 0.95 }}>
          <div style={{ fontSize: 62 }}>{frame < gap ? "LAST NO. 1" : "NEARLY"}</div>
          <div style={{ fontSize: 210, letterSpacing: "-0.04em", color: palette.accent }}>{frame < gap ? "1958" : "69"}</div>
          <div style={{ fontSize: 62 }}>{frame < gap ? "1 bar = 1 year" : "YEARS APART"}</div>
        </div>
      </Cut>
    </>
  );
};

/** 113 squares, each one thousand album units. */
const Units = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const chart = cue("chart"), got = cue("113,000"), few = cue("few"), rest = cue("rest");
  const cols = 12, step = 78;
  return (
    <>
      <Cut from={0} to={chart}>
        <Type x={60} y={300} size={260}>HOW?</Type>
        <Canvas>
          {[0, 1, 2].map((i) => <rect key={i} x={110 + i * 300} y={1200 - [330, 520, 210][i] * p(i * 3, 12)} width={270} height={[330, 520, 210][i] * p(i * 3, 12)} fill={i === 1 ? palette.accent : palette.muted} />)}
          <text x={545} y={840} textAnchor="middle" fontSize={190} fontWeight={800} fill={DEEP} opacity={p(8, 6)}>1</text>
        </Canvas>
      </Cut>
      <Cut from={chart}>
        {frame < got
          ? <Type x={62} y={225} size={132}>ALBUM UNITS</Type>
          : frame < few
            ? <Cut from={got}><Type x={56} y={210} size={210} color={palette.accent}>113,000</Type></Cut>
            : frame < rest
              ? <Cut from={few}><Type x={62} y={225} size={146} color={palette.accent}>4,000 SOLD</Type></Cut>
              : <Cut from={rest}><Type x={62} y={212} size={112}>109,000 FROM</Type><Type x={62} y={318} size={112} color={palette.accent}>STREAMING</Type></Cut>}
        <Canvas>
          {Array.from({ length: 113 }, (_, i) => {
            const x = 111 + (i % cols) * step, y = 468 + Math.floor(i / cols) * step;
            const shown = p(chart + i * 0.3, 6);
            const sale = i < 4;
            const flip = p(rest + (i - 4) * 0.22, 7);
            if (!sale && flip > 0) return <Play key={i} x={x} y={y} s={62 * (0.4 + 0.6 * flip) + Math.sin(frame / 5 + i * 0.4) * 4} />;
            const on = sale && frame >= few;
            const s = 62 * shown * (on ? 1.06 : 1);
            return <rect key={i} x={x - s / 2} y={y - s / 2} width={s} height={s} fill={on ? palette.ink : palette.muted} opacity={!sale && frame >= few ? 0.45 : 1} />;
          })}
        </Canvas>
        <Type x={80} y={1235} size={50}>1 shape = 1,000 units</Type>
      </Cut>
    </>
  );
};

/** Every triangle is one stream: 1,250 of them, then 1,000. */
const Price = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const year = cue("year"), thousand = cue("1,000"), equal = cue("equal"), down = cue("down");
  const drop = Math.max(0, frame - cue("dropped"));
  const cols = 50, sx = 18.8, sy = 24;
  const dots = Array.from({ length: 1250 }, (_, i) => ({ x: 79 + (i % cols) * sx, y: 520 + Math.floor(i / cols) * sy }));
  const tri = (x: number, y: number) => `M${x - 6} ${y - 8} L${x + 8} ${y} L${x - 6} ${y + 8} Z`;
  const wave = frame % 50;
  return (
    <>
      <Cut from={0} to={year}>
        <Type x={62} y={240} size={110}>SINCE</Type>
        <Type x={54} y={345} size={400} color={palette.accent}>2014</Type>
        <Canvas>
          {[0, 1, 2, 3, 4].map((i) => <Play key={i} x={150 + i * 195} y={1000} s={140 + 34 * Math.max(0, Math.sin(frame / 4 - i))} fill={i % 2 ? palette.muted : palette.ink} />)}
        </Canvas>
      </Cut>
      <Cut from={year}>
        {frame < thousand
          ? <><Type x={62} y={222} size={96}>1 ALBUM =</Type><Type x={56} y={315} size={170} color={drop ? palette.muted : palette.accent}>1,250</Type></>
          : <Cut from={thousand}><Type x={62} y={222} size={96}>1 ALBUM =</Type><Type x={56} y={315} size={170} color={palette.accent}>1,000</Type></Cut>}
        {frame >= equal && <Type x={530} y={348} size={62}>paid<br />streams</Type>}
        <Canvas>
          <path d={dots.slice(0, 1000).map((d) => tri(d.x, d.y)).join("")} fill={palette.accent} />
          <path d={dots.slice(0, 1000).filter((_, i) => (i % cols) === wave || (i % cols) === (wave + 1) % cols).map((d) => tri(d.x, d.y)).join("")} fill={palette.ink} />
          <path d={dots.slice(1000).map((d) => tri(d.x, d.y)).join("")} fill={palette.ink} transform={`translate(0 ${drop * drop * 1.1})`} opacity={Math.max(0, 1 - drop / 13)} />
          {frame >= down && <rect x={66} y={992} width={948} height={132} fill="none" stroke={palette.ink} strokeWidth={5} strokeDasharray="16 12" opacity={p(down, 8)} />}
        </Canvas>
        {frame >= down && <Cut from={down}><Type x={108} y={1022} size={76}>250 fewer than before</Type></Cut>}
        <Type x={70} y={1200} size={50}>1 triangle = 1 stream</Type>
      </Cut>
    </>
  );
};

const Flood = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const flood = cue("flood"), time = cue("time") - 6, eight = cue("eight");
  const level = 1290 - 640 * p(flood - 4, 34);
  const wave = Array.from({ length: 13 }, (_, i) => `${i ? "L" : "M"}${i * 90} ${level + Math.sin(frame / 6 + i * 0.9) * 24}`).join(" ");
  return (
    <>
      <Cut from={0} to={time}>
        <Canvas>
          <path d={`${wave} V1290 H0 Z`} fill={palette.muted} opacity={frame >= flood - 4 ? 1 : 0} />
          <Snow />
          {[0, 1, 2].map((i) => {
            const base = [900, 1010, 1120][i];
            return <Disc key={i} x={210 + i * 330} y={frame < flood - 4 ? base : Math.min(base, level + 10 + Math.sin(frame / 6 + i * 2) * 22)} r={140} turn={frame * (4 + i)} label={i === 1 ? palette.ink : palette.accent} />;
          })}
        </Canvas>
        {frame < flood ? <Type x={56} y={260} size={176}>DECEMBER</Type> : <Cut from={flood}><Type x={56} y={250} size={250} color={palette.accent}>FLOOD</Type></Cut>}
      </Cut>
      <Cut from={time}>
        {frame < eight ? <Type x={60} y={235} size={190}>TOP 10</Type> : <Cut from={eight}><Type x={56} y={220} size={220} color={palette.accent}>8 OF 10</Type></Cut>}
        <Canvas>
          {Array.from({ length: 10 }, (_, i) => {
            const lit = i < 8 && frame >= eight + i * 3;
            const pop = lit ? 1 + 0.18 * (1 - p(eight + i * 3, 8)) : 1;
            const x = 160 + (i % 4) * 253, y = 620 + Math.floor(i / 4) * 235;
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(${pop}) rotate(${lit ? Math.sin(frame / 8 + i) * 2.5 : 0})`}>
                <rect x={-100} y={-100} width={200} height={200} fill={lit ? palette.accent : palette.muted} />
                {lit ? <Tree x={0} y={6} s={1.6} fill={palette.bg} /> : <circle r={42} fill="none" stroke={palette.bg} strokeWidth={16} />}
              </g>
            );
          })}
        </Canvas>
        {frame >= eight + 24 && <Type x={565} y={1045} size={62}>for Christmas</Type>}
      </Cut>
    </>
  );
};

const Master = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const record = cue("record") - 2, first = cue("first") - 3, worn = cue("worn");
  const wear = p(worn - 8, 22);
  return (
    <>
      <Cut from={0} to={record}>
        <Type x={48} y={300} size={420} color={palette.accent}>1947</Type>
        <Canvas><Disc x={540} y={1010} r={230} turn={frame * 7} label={palette.ink} /></Canvas>
      </Cut>
      <Cut from={record} to={first}>
        <Canvas>
          <Snow n={30} />
          <rect x={525} y={900} width={30} height={270} fill={palette.ink} /><rect x={380} y={1160} width={320} height={34} rx={17} fill={palette.ink} />
          <rect x={410} y={520} width={260} height={400} rx={130} fill={palette.accent} />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={440} y={620 + i * 46} width={200} height={16} rx={8} fill={palette.bg} />)}
          {[0, 1, 2].map((i) => {
            const k = ((frame - record) / 24 + i / 3) % 1;
            return <g key={i} fill="none" stroke={palette.ink} strokeWidth={16} strokeLinecap="round" opacity={1 - k}>
              <path d={`M${370 - k * 220} ${600 - k * 60} Q${310 - k * 260} 720 ${370 - k * 220} ${840 + k * 60}`} />
              <path d={`M${710 + k * 220} ${600 - k * 60} Q${770 + k * 260} 720 ${710 + k * 220} ${840 + k * 60}`} />
            </g>;
          })}
        </Canvas>
        <Type x={62} y={235} size={200}>TAKE TWO</Type>
      </Cut>
      <Cut from={first}>
        <Canvas>
          <Disc x={540} y={850} r={380} turn={frame * 4}>
            <g transform={`rotate(${frame * 4})`} fill="none" stroke={palette.ink} strokeLinecap="round" opacity={wear}>
              {Array.from({ length: 26 }, (_, i) => {
                const r = 165 + random(`w${i}`) * 190, a = random(`a${i}`) * 6.28, l = (0.25 + random(`l${i}`) * 0.7) * wear;
                return <path key={i} strokeWidth={4 + random(`s${i}`) * 9} d={`M${r * Math.cos(a)} ${r * Math.sin(a)} A${r} ${r} 0 0 1 ${r * Math.cos(a + l)} ${r * Math.sin(a + l)}`} />;
              })}
              <path strokeWidth={14} d="M-350 -110 L-250 -60 L-270 -20 L-160 30 M120 330 L90 230 L150 190" />
            </g>
          </Disc>
        </Canvas>
        {frame < worn ? <Type x={60} y={235} size={150}>1ST MASTER</Type> : <Cut from={worn}><Type x={56} y={225} size={172} color={palette.accent}>WORN OUT</Type></Cut>}
      </Cut>
    </>
  );
};

const Ending = () => {
  const cue = useCue();
  const frame = useCurrentFrame();
  const p = useProgress();
  const back = cue("just"), sub = cue("subscribe") - 2;
  return (
    <>
      <Cut from={0} to={sub}>
        <Canvas>
          {frame >= back && <Snow />}
          <g transform={`rotate(${frame * 5} 540 860)`}>
            <path d="M540 540 A320 320 0 1 1 263 700" fill="none" stroke={palette.ink} strokeWidth={44} strokeLinecap="round" />
            <path d="M200 720 L330 755 L292 610 Z" fill={palette.ink} transform="rotate(8 263 700)" />
          </g>
          <Play x={550} y={860} s={270 + Math.sin(frame / 5) * 14} />
        </Canvas>
        {frame < back ? <Type x={60} y={240} size={170}>NO WEAR</Type> : <Cut from={back}><Type x={60} y={240} size={150} color={palette.accent}>EVERY YEAR</Type></Cut>}
      </Cut>
      <Cut from={sub}>
        <Canvas>
          <Snow />
          <Disc x={540} y={900} r={330 * (0.85 + 0.15 * p(sub, 12))} turn={frame * 4} notch={false}>
            <Play x={8} y={0} s={130} fill={DEEP} />
          </Disc>
          <path d={`M-20 1190 Q270 ${1130 + Math.sin(frame / 15) * 8} 540 1180 T1100 1160 V1290 H-20 Z`} fill={palette.ink} />
        </Canvas>
        <Type x={56} y={300} size={186} color={palette.accent}>Subscribe</Type>
      </Cut>
    </>
  );
};

export const scenes = [Opening, Gap, Units, Price, Flood, Master, Ending];
