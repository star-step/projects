import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const MINT = "#7DDDC0", AMBER = "#FFC53D", ROSE = "#C2255C", NAVY = "#10203A", HEAD = "#C5D5E1", LINE = "#D3DEE7";
const L = 70, R = 1010, X0 = 120, Y0 = 350, Y1 = 1220, W = R - X0;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const T = ({ x, y, size, fill = NAVY, anchor = "middle", weight = 800, children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => <text x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>;

/** A merged range, in canvas units. */
const Box = ({ x, y, w, h, fill = "#FFFFFF", color, size = 44, weight, opacity = 1, children }: {
  x: number; y: number; w: number; h: number; fill?: string; color?: string; size?: number; weight?: 500 | 800; opacity?: number; children?: ReactNode;
}) => (
  <g opacity={opacity}>
    <rect x={x} y={y} width={w} height={h} fill={fill} stroke={NAVY} strokeWidth={3} />
    {children != null && <T x={x + w / 2} y={y + h / 2 + 2} size={size} fill={color} weight={weight}>{children}</T>}
  </g>
);

/** One small painted cell. */
const Dot = ({ x, y, w, h, fill, opacity = 1 }: { x: number; y: number; w: number; h: number; fill: string; opacity?: number }) =>
  <rect x={x} y={y} width={w} height={h} fill={fill} stroke="#10203A" strokeOpacity={0.35} strokeWidth={1.5} opacity={opacity} />;

const TABS = ["Loss", "2011", "2012", "Sales", "Report", "Tags", "Why"];

/** An open sheet: formula line above, tabs below, the tab moving on with each scene. */
const Sheet = ({ tab, formula, cols = 10, rows = 20, children }: { tab: number; formula: string; cols?: number; rows?: number; children: ReactNode }) => {
  const frame = useCurrentFrame();
  const cw = W / cols, rh = (Y1 - Y0) / rows;
  return (
    <Canvas>
      <rect x={L} y={210} width={R - L} height={84} rx={42} fill="#FFFFFF" stroke={NAVY} strokeWidth={4} />
      <circle cx={L + 44} cy={252} r={28} fill={NAVY} />
      <T x={L + 44} y={253} size={36} fill="#FFFFFF">=</T>
      <T x={L + 92} y={254} size={40} anchor="start" weight={500}>{formula.slice(0, 4 + Math.floor(frame * 1.3))}{frame % 24 < 13 ? "|" : ""}</T>
      <rect x={X0} y={Y0} width={W} height={Y1 - Y0} fill="#FFFFFF" />
      <rect x={L} y={310} width={R - L} height={40} fill={HEAD} />
      <rect x={L} y={310} width={X0 - L} height={Y1 - 310} fill={HEAD} />
      {Array.from({ length: cols }, (_, i) => (
        <g key={i}>
          <line x1={X0 + i * cw} x2={X0 + i * cw} y1={310} y2={Y1} stroke={LINE} strokeWidth={2} />
          <T x={X0 + (i + 0.5) * cw} y={331} size={24} fill={palette.muted} weight={500}>{String.fromCharCode(65 + i)}</T>
        </g>
      ))}
      {Array.from({ length: rows }, (_, i) => (
        <g key={i}>
          <line x1={L} x2={R} y1={Y0 + i * rh} y2={Y0 + i * rh} stroke={LINE} strokeWidth={2} />
          <T x={(L + X0) / 2} y={Y0 + (i + 0.5) * rh + 1} size={24} fill={palette.muted} weight={500}>{i + 1}</T>
        </g>
      ))}
      {children}
      {TABS.map((t, i) => {
        const w = (R - L) / TABS.length;
        return (
          <g key={t}>
            <rect x={L + i * w} y={Y1} width={w} height={54} fill={i === tab ? NAVY : HEAD} stroke={palette.bg} strokeWidth={4} />
            <T x={L + (i + 0.5) * w} y={Y1 + 28} size={28} fill={i === tab ? "#FFFFFF" : palette.muted} weight={i === tab ? 800 : 500}>{t}</T>
          </g>
        );
      })}
    </Canvas>
  );
};

/** 173 cells of $100 million each: the last 43 are lost. */
const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const cw = W / 20, ch = 40, top = Y0 + 240, lost = cue("lost"), drop = cue("dropped");
  const tear = p(drop, 14);
  return (
    <Sheet tab={0} formula="sales − coupons">
      {[0, 1].map((half) => (
        <g key={half} transform={`translate(${(half ? 1 : -1) * tear * 50} ${-tear * 6}) rotate(${(half ? 1 : -1) * tear * 5} 565 460)`}>
          <rect x={half ? 565 : 245} y={380} width={320} height={160} fill={AMBER} />
          <path d={half ? "M565 380 H885 V540 H565" : "M565 380 H245 V540 H565"} fill="none" stroke={NAVY} strokeWidth={6} strokeDasharray="20 13" />
          <T x={half ? 567 : 563} y={463} size={110} anchor={half ? "start" : "end"}>{half ? "PON" : "COU"}</T>
        </g>
      ))}
      {Array.from({ length: 173 }, (_, i) => {
        const gone = i >= 130, k = i - 130;
        const fall = gone ? clamp((frame - lost - (42 - k) * 0.35) / 9) : 0;
        const row = Math.floor(i / 20) + Math.round(fall * 2);
        return <Dot key={i} x={X0 + (i % 20) * cw} y={top + row * ch} w={cw} h={ch} fill={fall > 0 ? ROSE : MINT} />;
      })}
      <T x={565} y={1062} size={36} weight={500}>1 cell = $100 million of yearly sales</T>
      <Box x={X0} y={1090} w={W} h={130} fill={frame >= cue("4.3") - 3 ? ROSE : "#FFFFFF"} color={frame >= cue("4.3") - 3 ? "#FFFFFF" : NAVY} size={92}>
        {frame >= cue("4.3") - 3 ? "−$4.3 billion" : "#######"}
      </Box>
    </Sheet>
  );
};

/** 590 cells: 365 for the days of the year, 225 more. */
const Events = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const cw = W / 30, ch = 21.75, top = Y0 + 130.5;
  const from = 4, to = cue("590") + 14;
  const n = Math.round(clamp((frame - from) / (to - from)) * 588) + 2;
  const day = p(cue("more"), 8);
  const full = p(cue("Less") - 4, 8), lit = p(cue("1"), 6);
  return (
    <Sheet tab={1} formula="COUNT(sales events)">
      <Box x={X0} y={Y0} w={W} h={130.5} fill={AMBER} size={76}>{`${n} sales events`}</Box>
      {Array.from({ length: n }, (_, i) => (
        <Dot key={i} x={X0 + (i % 30) * cw} y={top + Math.floor(i / 30) * ch} w={cw} h={ch} fill={i >= 365 && day > 0 ? ROSE : AMBER} />
      ))}
      <g opacity={day}>
        <Box x={X0 + 180} y={top + 90} w={530} h={80} size={46}>365 days in a year</Box>
        <Box x={X0 + 180} y={top + 300} w={530} h={80} fill={ROSE} color="#FFFFFF" size={46}>and 225 more</Box>
      </g>
      <g opacity={full}>
        {Array.from({ length: 50 }, (_, i) => <Dot key={i} x={X0 + i * (W / 50)} y={960} w={W / 50} h={50} fill={HEAD} />)}
        {Array.from({ length: 50 }, (_, i) => <Dot key={i} x={X0 + i * (W / 50)} y={1010} w={W / 50} h={50} fill={HEAD} />)}
        <rect x={X0} y={960} width={W / 50} height={50} fill={ROSE} opacity={lit} />
        <Box x={X0} y={1090} w={W} h={130} size={58}>under 1% at full price</Box>
      </g>
    </Sheet>
  );
};

/** The events are wiped row by row, then a price column loses four of its ten cells. */
const Everyday = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const wipe = clamp((frame - cue("wiped")) / 22);
  const price = p(cue("Instead"), 10), cut = cue("40");
  const cell = 62, base = 1120;
  return (
    <Sheet tab={2} formula={price > 0 ? "old price − 40%" : "CLEAR(sales events)"}>
      {price === 0 && Array.from({ length: 600 - 10 }, (_, i) => {
        const r = Math.floor(i / 30);
        return r >= wipe * 20 && <Dot key={i} x={X0 + (i % 30) * (W / 30)} y={Y0 + 174 + r * 30} w={W / 30} h={30} fill={AMBER} />;
      })}
      {price === 0 && <Box x={X0} y={Y0} w={W} h={130.5} fill={wipe > 0 ? "#FFFFFF" : AMBER} size={76}>{wipe > 0 ? "2012: wiped" : "590 sales events"}</Box>}
      <g opacity={price}>
        <Box x={X0} y={Y0} w={W} h={130.5} fill={MINT} size={68}>everyday price</Box>
        {Array.from({ length: 10 }, (_, i) => <Dot key={i} x={200} y={base - (i + 1) * cell} w={260} h={cell} fill={HEAD} />)}
        {Array.from({ length: 10 }, (_, i) => {
          const away = i >= 6 ? p(cut + (9 - i) * 3, 8) : 0;
          return <Dot key={i} x={620} y={base - (i + 1) * cell} w={260} h={cell} fill={away > 0 ? ROSE : MINT} opacity={1 - away} />;
        })}
        <T x={330} y={1166} size={44}>old tag</T>
        <T x={750} y={1166} size={44}>new tag</T>
        <g opacity={p(cut + 10, 8)}>
          <rect x={620} y={base - 10 * cell} width={260} height={4 * cell} fill="none" stroke={ROSE} strokeWidth={5} strokeDasharray="16 12" />
          <T x={750} y={base - 8 * cell} size={78} fill={ROSE}>−40%</T>
        </g>
      </g>
    </Sheet>
  );
};

/** Two columns on one scale: 40 px is a billion dollars. */
const Fall = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const base = 1140, unit = 40;
  const a = p(-8, 22) * 17.26, start = cue("fell");
  const b = 17.26 - clamp((frame - start) / Math.max(1, cue("13") - start)) * (17.26 - 12.985);
  const second = p(cue("But"), 12);
  const bar = (x: number, v: number, fill: string) => (
    <g>
      <rect x={x} y={base - v * unit} width={300} height={v * unit} fill={fill} stroke={NAVY} strokeWidth={4} />
      {Array.from({ length: Math.floor(v) }, (_, i) => <line key={i} x1={x} x2={x + 300} y1={base - (i + 1) * unit} y2={base - (i + 1) * unit} stroke={NAVY} strokeOpacity={0.35} strokeWidth={2} />)}
    </g>
  );
  const done = p(cue("13"), 8);
  return (
    <Sheet tab={3} formula="sales, 2011 to 2012">
      {bar(190, a, MINT)}
      <T x={340} y={base + 40} size={52}>2011</T>
      <g opacity={p(cue("17.3") - 3, 6)}><T x={340} y={base - 17.26 * unit - 46} size={72}>$17.3B</T></g>
      <g opacity={second}>
        {bar(640, b, done > 0 ? ROSE : MINT)}
      </g>
      <g opacity={done}>
        <T x={790} y={base + 40} size={52}>2012</T>
        <rect x={640} y={base - 17.26 * unit} width={300} height={(17.26 - 12.985) * unit} fill="#FFFFFF" stroke={ROSE} strokeWidth={5} strokeDasharray="16 12" />
        <T x={790} y={base - 15.1 * unit} size={68} fill={ROSE}>−24.8%</T>
        <T x={790} y={base - 11.5 * unit} size={72} fill="#FFFFFF">$13.0B</T>
      </g>
      <line x1={X0} x2={R} y1={base} y2={base} stroke={NAVY} strokeWidth={6} />
    </Sheet>
  );
};

const MONTHS = ["Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan"];
const Report = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const back = cue("coming"), start = cue("within");
  const month = Math.floor(clamp((frame - start) / (back - start)) * 11.01);
  const blame = p(cue("blamed"), 8);
  const cw = W / 4;
  return (
    <Sheet tab={4} formula="WHY(sales fell)" cols={8}>
      <Box x={X0} y={Y0} w={W} h={87} fill={HEAD} size={46}>From the annual report</Box>
      <Box x={X0} y={Y0 + 87} w={W / 2} h={174} size={50} weight={500}>Main cause</Box>
      <Box x={X0 + W / 2} y={Y0 + 87} w={W / 2} h={174} fill={blame > 0 ? ROSE : "#FFFFFF"} color="#FFFFFF" size={60}>{blame > 0 ? "our strategy" : ""}</Box>
      <rect x={X0 + W / 2} y={Y0 + 87} width={W / 2} height={174} fill="none" stroke={NAVY} strokeWidth={9} strokeDasharray="22 14" strokeDashoffset={-frame * 1.6} />
      <Box x={X0} y={Y0 + 348} w={W} h={87} fill={HEAD} size={44}>Feb 2012 to Jan 2013</Box>
      {MONTHS.map((m, i) => {
        const x = X0 + (i % 4) * cw, y = Y0 + 435 + Math.floor(i / 4) * 130.5;
        const now = frame >= start && i <= month, sale = i === 11 && frame >= back - 2;
        return <Box key={m} x={x} y={y} w={cw} h={130.5} fill={sale ? AMBER : now ? "#EDF2F6" : "#FFFFFF"} color={now ? NAVY : palette.muted} size={sale ? 64 : 48}>{sale ? "SALES" : m}</Box>;
      })}
    </Sheet>
  );
};

const SHIRT = ["##...##", "#######", "#######", ".#####.", ".#####.", ".#####."];
/** Twelve shirts, seven of them with a second price: more than half. */
const Tags = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const cw = W / 3, rh = (Y1 - Y0) / 4;
  const order = [0, 4, 8, 2, 9, 7, 5];
  return (
    <Sheet tab={5} formula="store price, maker price" cols={9}>
      {Array.from({ length: 12 }, (_, i) => {
        const x = X0 + (i % 3) * cw, y = Y0 + Math.floor(i / 3) * rh, k = order.indexOf(i);
        const tagged = k >= 0 && frame >= cue("more") + k * 3;
        const second = k >= 0 ? p(cue("second") + k * 2, 8) : 0;
        const hop = frame < 24 && Math.floor(frame / 2) === i ? -8 : 0;
        return (
          <g key={i}>
            <rect x={x} y={y} width={cw} height={rh} fill={tagged ? "#FFF3CF" : "#FFFFFF"} stroke={NAVY} strokeWidth={3} />
            {SHIRT.flatMap((r, a) => [...r].map((v, b) => v === "#" && <Dot key={`${a}-${b}`} x={x + 14 + b * 20} y={y + 42 + a * 22 + hop} w={20} h={22} fill={tagged ? MINT : HEAD} />))}
            <g opacity={second}>
              <Box x={x + 164} y={y + 32} w={118} h={62} fill={ROSE} color="#FFFFFF" size={36}>maker</Box>
            </g>
            <Box x={x + 164} y={y + 122} w={118} h={62} size={36}>store</Box>
          </g>
        );
      })}
    </Sheet>
  );
};

const Lesson = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const big = p(cue("bigger"), 6), sub = cue("Subscribe");
  const open = p(sub - 2, 12);
  const half = W / 2;
  const bargain = frame >= cue("bigger");
  const typed = "Subscribe".slice(0, Math.max(0, Math.floor((frame - sub) / 1.2) + 2));
  const ring = Math.floor(clamp((frame - sub - 12) / 60) * 40);
  return (
    <Sheet tab={6} formula={bargain ? "12 beside 20" : "12"}>
      <Box x={X0} y={Y0 + 43.5} w={half} h={261} fill={bargain ? MINT : "#FFFFFF"} size={170}>$12</Box>
      <g opacity={big}>
        <Box x={X0 + half} y={Y0 + 43.5} w={half} h={261} size={170} color={palette.muted}>$20</Box>
        <line x1={X0 + half + 60} x2={X0 + half + 60 + (half - 120) * big} y1={Y0 + 178} y2={Y0 + 178} stroke={ROSE} strokeWidth={14} />
      </g>
      <rect x={X0} y={Y0 + 43.5} width={half} height={261} fill="none" stroke={NAVY} strokeWidth={10} strokeDasharray="24 14" strokeDashoffset={-frame * 1.6} />
      <Box x={X0} y={Y0 + 304.5} w={W} h={130.5} fill={bargain ? MINT : HEAD} size={72}>{bargain ? "a bargain" : "just a number"}</Box>
      <T x={565} y={Y0 + 470} size={34} fill={palette.muted} weight={500}>illustration</T>
      {open > 0 && (
        <g>
          <Box x={X0} y={Y0 + 522} w={W * (0.3 + 0.7 * open)} h={217.5} fill={NAVY} color="#FFFFFF" size={150}>{typed}</Box>
          {Array.from({ length: ring }, (_, i) => <Dot key={i} x={X0 + (i % 20) * (W / 20)} y={Y0 + 739.5 + Math.floor(i / 20) * 43.5} w={W / 20} h={43.5} fill={[MINT, AMBER, ROSE][(i + Math.floor(i / 20)) % 3]} />)}
        </g>
      )}
    </Sheet>
  );
};

export const scenes = [Opening, Events, Everyday, Fall, Report, Tags, Lesson];
