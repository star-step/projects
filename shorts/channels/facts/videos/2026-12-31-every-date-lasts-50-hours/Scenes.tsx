import type { CSSProperties, ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";

const PAPER = "#FFF9EC";
const DEC31 = "#5B3FC4";
const SAND = "#F4C95D";
const SEA = "#3D7DD8";
const LEAF = "#1E8A6B";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const rnd = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
const ease = (t: number) => t * t * (3 - 2 * t);

const Text = ({ x, y, size, color = palette.ink, weight = 800, o = 1, anchor = "middle", children }: {
  x: number; y: number; size: number; color?: string; weight?: number; o?: number; anchor?: "start" | "middle" | "end"; children: ReactNode;
}) => <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight} opacity={o} textAnchor={anchor} letterSpacing={size > 90 ? "-0.04em" : 0}>{children}</text>;

/** Tear-off calendar page, 200 x 220 at scale 1, centred on x, y. */
const Page = ({ x, y, s = 1, month, day, color, turn = 0 }: { x: number; y: number; s?: number; month: string; day: string; color: string; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
    <rect x={-100} y={-110} width={200} height={220} rx={16} fill={PAPER} />
    <path d="M-100 -50V-94Q-100 -110 -84 -110H84Q100 -110 100 -94V-50Z" fill={color} />
    <Text x={0} y={-64} size={44} color={PAPER}>{month}</Text>
    <Text x={0} y={78} size={140} color={color}>{day}</Text>
  </g>
);

const Clock = ({ x, y, r, hours }: { x: number; y: number; r: number; hours: number }) => (
  <g transform={`translate(${x} ${y})`} strokeLinecap="round">
    <circle r={r} fill={PAPER} stroke={palette.ink} strokeWidth={r * 0.1} />
    {Array.from({ length: 12 }, (_, i) => <line key={i} y1={-r * 0.82} y2={-r * 0.7} stroke={palette.ink} strokeWidth={r * 0.06} transform={`rotate(${i * 30})`} />)}
    <line y2={-r * 0.46} stroke={palette.ink} strokeWidth={r * 0.11} transform={`rotate(${hours * 30})`} />
    <line y2={-r * 0.66} stroke={palette.accent} strokeWidth={r * 0.08} transform={`rotate(${hours * 360})`} />
    <circle r={r * 0.08} fill={palette.ink} />
  </g>
);

const Palm = ({ x, y, s, sway }: { x: number; y: number; s: number; sway: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-12 0Q-4 -120 34 -210L52 -204Q22 -110 16 0Z" fill="#7A4B2A" />
    <g transform={`translate(43 -206) rotate(${sway})`} fill={LEAF}>
      {[-165, -125, -60, -15, 25, 155].map((a) => <path key={a} d="M0 0Q60 -46 130 -4Q64 -12 0 0Z" transform={`rotate(${a}) scale(1 ${Math.abs(a) > 90 ? -1 : 1})`} />)}
      <circle r={11} fill="#7A4B2A" />
    </g>
  </g>
);

/** A strip of paper 50 hours long, to scale, with the 24 hour mark. */
const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const top = 420, k = 16.4;
  const h = 24 + 26 * ease(interpolate(frame, [cue("lasts") - 6, cue("50") + 8], [0, 1], clamp));
  const bottom = top + h * k;
  const sway = Math.sin(frame / 12) * 5;
  return (
    <Canvas>
      <rect x={290} y={top - 20} width={400} height={bottom - top + 20} fill={PAPER} />
      <rect x={290} y={top + 24 * k} width={400} height={Math.max(0, bottom - top - 24 * k)} fill={palette.accent} opacity={0.2} />
      {Array.from({ length: Math.floor(h) + 1 }, (_, i) => <line key={i} x1={290} x2={i % 6 ? 330 : 370} y1={top + i * k} y2={top + i * k} stroke={palette.ink} strokeWidth={i % 6 ? 4 : 7} />)}
      <path d={`M290 ${bottom - 1}H690V${bottom + 14}q-100 ${22 + sway} -200 0t-200 0Z`} fill={PAPER} />
      <rect x={260} y={210} width={460} height={200} rx={26} fill={palette.accent} />
      {[370, 610].map((x) => <rect key={x} x={x - 12} y={180} width={24} height={64} rx={12} fill={palette.ink} />)}
      <Text x={490} y={362} size={124} color={PAPER}>JAN 1</Text>
      <line x1={250} x2={730} y1={top + 24 * k} y2={top + 24 * k} stroke={palette.ink} strokeWidth={8} strokeDasharray="20 14" />
      <Text x={160} y={top + 24 * k + 32} size={100}>24</Text>
      <Text x={860} y={bottom - 40} size={250} color={palette.accent} o={p(cue("50") - 3, 8)}>50</Text>
      <Text x={860} y={bottom + 24} size={64} color={palette.accent} o={p(cue("hours") - 2, 8)}>hours</Text>
    </Canvas>
  );
};

const Begins = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const mid = cue("begins") + 4;
  const t = interpolate(frame, [0, mid], [-0.12, 0], clamp) + Math.max(0, frame - mid) / 9000;
  const flip = p(mid, 12);
  const lon = p(cue("London") - 6, 14);
  return (
    <Canvas>
      <clipPath id="a"><rect x={70} y={210} width={940} height={510} rx={40} /></clipPath>
      <clipPath id="b"><rect x={70} y={760} width={940} height={510} rx={40} /></clipPath>
      <g clipPath="url(#a)">
        <rect x={70} y={210} width={940} height={510} fill={palette.ink} />
        {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={90 + rnd(i + 1) * 900} cy={300 + rnd(i + 50) * 260} r={4 + 2 * Math.sin(frame / 9 + i)} fill={PAPER} />)}
        <rect x={70} y={610} width={940} height={110} fill={SEA} />
        <path d="M70 640Q200 560 420 632L440 660H70Z" fill={SAND} />
        <Palm x={190} y={612} s={0.98} sway={Math.sin(frame / 18) * 4} />
        {[0, 1, 2].map((i) => <path key={i} d="M0 0q30 -16 60 0t60 0" transform={`translate(${470 + i * 180 + Math.sin(frame / 16 + i) * 14} ${665 + (i % 2) * 26})`} fill="none" stroke={palette.bg} strokeWidth={7} strokeLinecap="round" />)}
        <Text x={110} y={276} size={52} color={PAPER} anchor="start">Line Islands</Text>
        <Clock x={530} y={450} r={100} hours={12 + t} />
        <Page x={810} y={450} s={1.25} month="DEC" day="31" color={DEC31} />
        <g transform={`translate(0 ${(1 - flip) * -40})`} opacity={flip}><Page x={810} y={450} s={1.25} month="JAN" day="1" color={palette.accent} /></g>
      </g>
      <g clipPath="url(#b)">
        <rect x={70} y={760} width={940} height={510} fill="#9FD3F2" />
        <circle cx={330} cy={880} r={50} fill={SAND} />
        {[0].map((i) => <path key={i} d="M0 0a34 34 0 0 1 60 -26a44 44 0 0 1 80 10a26 26 0 0 1 10 50H10A26 26 0 0 1 0 0Z" fill={PAPER} transform={`translate(${340 + i * 420 + frame * 0.5} ${880 + i * 20})`} />)}
        <path d="M70 1190H1010V1270H70Z" fill={LEAF} />
        <g fill={DEC31}>
          <path d="M150 1210V930L200 850L250 930V1210Z" />
          <path d="M250 1210V1110H330V1080H350V1110H400V1210Z" />
        </g>
        <circle cx={200} cy={975} r={34} fill={PAPER} />
        <path d="M200 975V950M200 975L186 967" stroke={palette.ink} strokeWidth={6} strokeLinecap="round" />
        <Text x={970} y={826} size={52} anchor="end">London</Text>
        <g transform={`translate(0 ${-14 * Math.sin(Math.PI * lon)})`}>
          <Clock x={530} y={1040} r={100} hours={10 + t} />
          <Page x={810} y={1040} s={1.25} month="DEC" day="31" color={DEC31} />
        </g>
      </g>
    </Canvas>
  );
};

/** 26 steps, one an hour, going down to the west. Midnight rolls down them. */
const Stairs = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const { frames } = useTiming();
  const p = useProgress();
  const w = 940 / 27, dy = 25, x0 = 1010, y0 = 500;
  const t = interpolate(frame, [4, Math.min(cue("last") + 8, frames - 10)], [0, 26], clamp);
  const i = Math.floor(t), f = t - i;
  const mx = x0 - (t + 0.5) * w, r = 44;
  const my = y0 + (i + ease(f)) * dy - r - 12 * Math.sin(Math.PI * f);
  const stops: [number, string][] = [[0, "Line Islands"], [5, "Tokyo"], [14, "London"], [19, "New York"], [24, "Hawaii"], [26, "Baker Island"]];
  return (
    <>
      <Canvas>
        {Array.from({ length: 27 }, (_, n) => <rect key={n} x={x0 - (n + 1) * w} y={y0 + n * dy} width={w + 1} height={1262 - y0 - n * dy} fill={t >= n ? palette.accent : palette.muted} />)}
        <g transform={`translate(${mx} ${my}) rotate(${-t * 45})`}>
          <circle r={r} fill={PAPER} stroke={palette.ink} strokeWidth={7} />
          <circle cx={-14} cy={-10} r={9} fill={palette.bg} /><circle cx={12} cy={12} r={7} fill={palette.bg} /><circle cx={14} cy={-14} r={5} fill={palette.bg} />
        </g>
        {stops.map(([n, name]) => {
          const x = x0 - (n + 0.5) * w - 14, y = y0 + n * dy;
          const o = t >= n ? 1 : 0.55;
          if (n >= 24) return null;
          return <g key={n} transform={`translate(${x} ${y + 26}) rotate(90)`}><Text x={0} y={0} size={40} color={PAPER} anchor="start" o={o}>{name}</Text></g>;
        })}
      </Canvas>
      <div style={{ position: "absolute", left: 70, top: 215, fontSize: 250, fontWeight: 800, lineHeight: 0.95, letterSpacing: "-0.05em", color: palette.accent }}>{Math.floor(t)}</div>
      <div style={{ position: "absolute", left: 80, top: 455, fontSize: 64, fontWeight: 800, lineHeight: 1 }}>hours</div>
      <div style={{ position: "absolute", left: 80, top: 540, fontSize: 40, fontWeight: 500, lineHeight: 1.15, width: 330, opacity: p(4) }}>One step is one hour west</div>
    </>
  );
};

const Baker = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const k = 940 / 50;
  const a = p(cue("Baker") - 4, 16), b = ease(interpolate(frame, [cue("24") - 8, cue("run") + 6], [0, 1], clamp));
  const total = p(cue("run"), 10);
  return (
    <Canvas>
      <clipPath id="c"><rect x={70} y={210} width={940} height={640} rx={40} /></clipPath>
      <g clipPath="url(#c)">
        <rect x={70} y={210} width={940} height={640} fill={palette.ink} />
        <circle cx={250} cy={400} r={62} fill={PAPER} /><circle cx={280} cy={384} r={54} fill={palette.ink} />
        {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={340 + rnd(i + 1) * 650} cy={240 + rnd(i + 50) * 340} r={4 + 2 * Math.sin(frame / 9 + i)} fill={PAPER} />)}
        <rect x={70} y={660} width={940} height={190} fill={SEA} />
        <path d="M170 690Q260 640 420 640H700Q850 644 920 690Q700 722 540 720T170 690Z" fill={SAND} />
        <path d="M320 646q14 -34 24 0q12 -46 24 0q14 -30 26 0Z M600 642q12 -36 24 0q12 -28 24 0Z" fill={LEAF} />
        {[0, 1, 2].map((i) => {
          const x = 420 + i * 190 + Math.sin(frame / 30 + i * 2) * 60, y = 350 + i * 62 + Math.cos(frame / 22 + i) * 16, f = 16 + 14 * Math.sin(frame / 5 + i * 2);
          return <path key={i} d={`M${x - 46} ${y - f}Q${x - 18} ${y - 14} ${x} ${y}Q${x + 18} ${y - 14} ${x + 46} ${y - f}`} fill="none" stroke={PAPER} strokeWidth={9} strokeLinecap="round" />;
        })}
        {[0, 1, 2, 3].map((i) => <path key={i} d="M0 0q30 -16 60 0t60 0" transform={`translate(${130 + i * 220 + Math.sin(frame / 16 + i) * 14} ${770 + (i % 2) * 34})`} fill="none" stroke={palette.bg} strokeWidth={7} strokeLinecap="round" />)}
        <Text x={540} y={288} size={60} color={PAPER} o={a}>Baker Island</Text>
      </g>
      <rect x={70} y={1050} width={940} height={110} fill={palette.muted} opacity={0.5} />
      <rect x={70} y={1050} width={26 * k} height={110} fill={DEC31} />
      <rect x={70 + 26 * k} y={1050} width={24 * k * b} height={110} fill={palette.accent} />
      {Array.from({ length: 49 }, (_, i) => <line key={i} x1={70 + (i + 1) * k} x2={70 + (i + 1) * k} y1={1050} y2={1066} stroke={PAPER} strokeWidth={3} />)}
      <Text x={70 + 13 * k} y={1132} size={76} color={PAPER}>26 h</Text>
      <Text x={70 + 38 * k} y={1132} size={76} color={PAPER} o={p(cue("24"), 8)}>24 h</Text>
      <Text x={70 + 13 * k} y={1020} size={42} color={DEC31}>getting here</Text>
      <Text x={70 + 38 * k} y={1020} size={42} color={palette.accent} o={p(cue("24"), 8)}>the day itself</Text>
      <Text x={540} y={1262} size={92} o={total}>= 50 hours</Text>
    </Canvas>
  );
};

/** x: 24 hours of Universal Time on December 31. Rows: 27 zones, from +14 to -12. Colour: the local date. */
const Overlap = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const { frames } = useTiming();
  const p = useProgress();
  const k = 940 / 24, h = 23, x0 = 70, y0 = 470;
  const now = interpolate(frame, [0, cue("two"), cue("three") + 4, frames], [5, 9.6, 10.7, 11.3], clamp);
  const x = x0 + now * k, box = p(cue("two") - 4, 12);
  const three = cue("three");
  const cut = (v: number) => Math.min(24, Math.max(0, v));
  return (
    <>
      <Canvas>
        {Array.from({ length: 27 }, (_, i) => {
          const o = 14 - i, a = cut(-o), b = cut(24 - o), y = y0 + i * h;
          return (
            <g key={i} transform={`translate(0 ${y})`}>
              <rect x={x0} width={a * k} height={h - 3} fill={palette.ink} />
              <rect x={x0 + a * k} width={(b - a) * k} height={h - 3} fill={DEC31} />
              <rect x={x0 + b * k} width={(24 - b) * k} height={h - 3} fill={palette.accent} />
            </g>
          );
        })}
        <Text x={840} y={565} size={62} color={PAPER}>Jan 1</Text>
        <Text x={680} y={900} size={62} color={PAPER}>Dec 31</Text>
        <Text x={84} y={1070} size={54} color={PAPER} anchor="start">Dec 30</Text>
        <rect x={x0 + 10 * k} y={y0 - 14} width={2 * k} height={27 * h + 25} fill="none" stroke={SAND} strokeWidth={11} rx={8} opacity={box} />
        <line x1={x} x2={x} y1={y0 - 34} y2={y0 + 27 * h + 18} stroke={PAPER} strokeWidth={9} strokeLinecap="round" />
        <circle cx={x} cy={y0 - 36} r={18} fill={PAPER} stroke={palette.ink} strokeWidth={6} />
        <Text x={x0} y={1150} size={36} weight={500} anchor="start">Each row is a time zone. Left to right is one day.</Text>
        <Text x={x0 + 11 * k} y={1232} size={58} o={box}>2 hours</Text>
      </Canvas>
      {frame < three - 3 && <Line at={-20} y={320} size={100}>Dates overlap</Line>}
      {([["DEC", "30", palette.ink], ["DEC", "31", DEC31], ["JAN", "1", palette.accent]] as const).map(([m, d, c], i) => {
        const s = p(three - 3 + i * 5, 10);
        return <div key={d} style={{ position: "absolute", inset: 0, opacity: s }}><Canvas><Page x={290 + i * 250} y={312 - (1 - s) * 50} s={0.9} month={m} day={d} color={c} turn={(i - 1) * 4} /></Canvas></div>;
      })}
    </>
  );
};

/** Islands at their real longitude and latitude, 20 px a degree, enlarged. The date line is simplified. */
const Moved = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const X = (lon: number) => 70 + ((lon + 360) % 360 - 166) * 20, Y = (lat: number) => 760 - lat * 20;
  const m = ease(interpolate(frame, [cue("moved") - 4, cue("line") + 4], [0, 1], clamp));
  const e = 180 + 30 * m;
  const pts: [number, number][] = [[180, 27], [180, 7], [e, 7], [e, -13], [180, -13], [180, -27]];
  const d = "M" + pts.map(([lo, la]) => `${X(lo)} ${Y(la)}`).join("L");
  const now = cue("Now"), late = p(now, 12);
  const isl = (lon: number, lat: number, r: number, color: string) => <circle key={`${lon}${lat}`} cx={X(lon)} cy={Y(lat)} r={r} fill={color} />;
  const label: CSSProperties = { position: "absolute", fontWeight: 800, lineHeight: 1.05, fontSize: 46, color: PAPER };
  const t = 9 + frame / 400;
  return (
    <>
      <Canvas>
        <clipPath id="m"><rect x={70} y={220} width={940} height={1050} rx={40} /></clipPath>
        <g clipPath="url(#m)">
          <rect x={70} y={220} width={940} height={1050} fill={SEA} />
          <path d={`${d}L70 1300L70 200Z`} fill={palette.accent} opacity={0.75} />
          <line x1={70} x2={1010} y1={Y(0)} y2={Y(0)} stroke={PAPER} strokeWidth={3} strokeDasharray="6 16" opacity={0.6} />
          <path d={d} fill="none" stroke={PAPER} strokeWidth={11} strokeDasharray="30 18" strokeDashoffset={-frame} strokeLinejoin="round" />
          {[[172.9, 1.4], [173.2, 0.4], [174.5, -1.0], [175.9, -2.2], [173.0, 3.0]].map(([a, b]) => isl(a, b, 11, SAND))}
          {[[-171.7, -2.8], [-174.5, -4.6], [-171.2, -4.5]].map(([a, b]) => isl(a, b, 10, SAND))}
          {[[-157.4, 1.9], [-159.4, 3.9], [-160.4, 4.7], [-155.9, -4.0], [-151.8, -11.4]].map(([a, b]) => isl(a, b, 11 + 3 * Math.sin(frame / 8), SAND))}
          {[[-155.5, 19.6, 25], [-156.3, 20.8, 14], [-158.0, 21.5, 13], [-159.5, 22.1, 12]].map(([a, b, r]) => isl(a, b, r, LEAF))}
          <g opacity={late}><Clock x={610} y={400} r={78} hours={t} /><Clock x={640} y={924} r={0.01 + 74 * late} hours={t} /></g>
          <g opacity={late}><Page x={850} y={470} s={0.62} month="DEC" day="31" color={DEC31} /><Page x={800} y={930} s={0.62} month="JAN" day="1" color={palette.accent} /></g>
        </g>
      </Canvas>
      <div style={{ ...label, left: 690, top: 240 }}>Hawaii</div>
      <div style={{ ...label, left: 690, top: 773, fontSize: 38 }}>Line Islands</div>
      <div style={{ ...label, left: 100, top: 850, width: 260 }}>Kiribati</div>
      <div style={{ ...label, left: 100, top: 250, fontSize: 98, letterSpacing: "-0.04em", opacity: p(cue("1995")) }}>1995</div>
      <div style={{ ...label, left: 375, top: 1075 }}>date line</div>
      <div style={{ ...label, left: 375, top: 1212, fontSize: 32, fontWeight: 500 }}>Date line simplified. Islands enlarged.</div>
    </>
  );
};

const Ending = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const sub = p(cue("Subscribe") - 2, 12);
  const go = ease(interpolate(frame, [cue("over"), cue("Subscribe")], [0, 1], clamp));
  const off = frame > cue("ends") + 6;
  const px = 790 - go * 560, py = 570 + go * 190 - Math.sin(go * Math.PI) * 150;
  return (
    <>
      <Canvas>
        <clipPath id="w"><rect x={70} y={420} width={940} height={850} rx={40} /></clipPath>
        <g clipPath="url(#w)">
          <rect x={70} y={420} width={940} height={850} fill={palette.ink} />
          {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={170} cy={1010} r={(620 - i * 62) * (0.8 + 0.2 * go)} fill={["#2C1759", "#43206B", "#63297A", "#8A3080", "#B33A78", "#D95667", "#EE7F55", "#F6A551", "#F4C95D"][i]} />)}
          <circle cx={170} cy={1010 + (frame / frames) * 30} r={80} fill={PAPER} />
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={740 + rnd(i + 1) * 260} cy={440 + rnd(i + 50) * 320} r={4 + 2 * Math.sin(frame / 9 + i)} fill={PAPER} />)}
          <path d="M70 1040Q540 960 1010 1040V1270H70Z" fill={LEAF} />
          <g transform="translate(800 1130)">
            <rect x={-130} y={-190} width={260} height={210} fill={DEC31} />
            <path d="M-165 -180L0 -320L165 -180Z" fill={palette.accent} />
            {[-70, 50].map((x, i) => <rect key={x} x={x - 25} y={-140} width={64} height={70} fill={off && frame > cue("ends") + 6 + i * 10 ? "#2C1759" : SAND} />)}
            <rect x={-30} y={-50} width={60} height={70} fill={palette.ink} />
          </g>
          <Page x={px} y={py} s={0.85 - go * 0.25} month="JAN" day="1" color={palette.accent} turn={-go * 340 + Math.sin(frame / 8) * 4} />
        </g>
      </Canvas>
      {frame < cue("Subscribe") - 4 && <Line at={-20} y={310} size={84}>{frame < cue("Somewhere") ? "Your day ends" : "It is still going"}</Line>}
      <div style={{ position: "absolute", left: 0, right: 0, top: 215, textAlign: "center", fontSize: 190, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, color: palette.accent, opacity: sub, transform: `translateY(${(1 - sub) * 50}px)` }}>Subscribe</div>
    </>
  );
};

export const scenes = [Opening, Begins, Stairs, Baker, Overlap, Moved, Ending];
