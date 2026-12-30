import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const INK = "#1D1208", COLA = "#5A2A1A", RED = "#CF3B25", GOLD = "#FFC247", NICKEL = "#B9C1C7", SAGE = "#CFE3D6", GRID = "#D9D4C6", SHELL = "#EFE7D3";
const X = 120, Y = 340, W = 890, H = 875, B = Y + H;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const T = ({ x, y, size, fill = INK, anchor = "middle", weight = 800, children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => <text x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>;

const Box = ({ x, y, w, h, fill = "#FFFFFF", color, size = 44, weight, children }: {
  x: number; y: number; w: number; h: number; fill?: string; color?: string; size?: number; weight?: 500 | 800; children?: ReactNode;
}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={fill} stroke={INK} strokeWidth={3} />
    {children != null && <T x={x + w / 2} y={y + h / 2 + 2} size={size} fill={color} weight={weight}>{children}</T>}
  </g>
);

const Px = ({ x, y, w, h, fill }: { x: number; y: number; w: number; h: number; fill: string }) =>
  <rect x={x} y={y} width={w} height={h} fill={fill} stroke={INK} strokeOpacity={0.3} strokeWidth={1.5} />;

/** The selected range, with marching ants. */
const Ants = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => {
  const frame = useCurrentFrame();
  return <rect x={x} y={y} width={w} height={h} fill="none" stroke={INK} strokeWidth={9} strokeDasharray="22 14" strokeDashoffset={-frame * 1.6} />;
};

/** A plain round coin with its value. */
const Coin = ({ x, y, r, label, fill = NICKEL, dashed = false }: { x: number; y: number; r: number; label: string; fill?: string; dashed?: boolean }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={fill} stroke={INK} strokeWidth={5} strokeDasharray={dashed ? "14 10" : undefined} />
    <circle cx={x} cy={y} r={r * 0.84} fill="none" stroke={INK} strokeOpacity={0.45} strokeWidth={3} />
    <T x={x} y={y + 3} size={r * (label.length > 2 ? 0.66 : 0.9)}>{label}</T>
  </g>
);

/** A plain straight bottle made of cells: s is the cell width. */
const BOTTLE = ["..RR..", "..CC..", "..CC..", ".CCCC.", "CCCCCC", "CCCCCC", "WWWWWW", "WWWWWW", "CCCCCC", "CCCCCC", "CCCCCC"];
const Bottle = ({ x, y, s, t, shown = 1 }: { x: number; y: number; s: number; t: number; shown?: number }) => (
  <g>{BOTTLE.flatMap((row, r) => [...row].map((c, i) => c !== "." && r >= BOTTLE.length * (1 - shown) &&
    <Px key={`${r}-${i}`} x={x + i * s} y={y + r * t} w={s} h={t} fill={c === "R" ? RED : c === "W" ? "#FFF4DC" : COLA} />))}</g>
);

/** The window: formula on top, a status line with a live reading below. */
const Sheet = ({ formula, status, cols = 6, rows = 13, zoom = 1, children }: {
  formula: string; status: string; cols?: number; rows?: number; zoom?: number; children: ReactNode;
}) => {
  const frame = useCurrentFrame();
  const cw = (W / cols) * zoom, rh = (H / rows) * zoom;
  const across = Math.ceil(cols / zoom), down = Math.ceil(rows / zoom);
  return (
    <Canvas>
      <defs>
        <clipPath id="cells"><rect x={X} y={Y} width={W} height={H} /></clipPath>
        <clipPath id="top"><rect x={X} y={296} width={W} height={44} /></clipPath>
        <clipPath id="side"><rect x={70} y={Y} width={50} height={H} /></clipPath>
      </defs>
      <rect x={70} y={200} width={940} height={1075} fill={SHELL} />
      <rect x={70} y={200} width={940} height={96} fill={COLA} />
      <T x={100} y={250} size={46} fill={GOLD} anchor="start">fx</T>
      <T x={170} y={250} size={44} fill="#FFF4DC" anchor="start" weight={500}>{formula.slice(0, 3 + Math.floor(frame * 1.2))}{frame % 24 < 13 ? "|" : ""}</T>
      <rect x={X} y={Y} width={W} height={H} fill="#FFFFFF" />
      <g clipPath="url(#top)">{Array.from({ length: across }, (_, i) => <T key={i} x={X + (i + 0.5) * cw} y={319} size={26} weight={500}>{String.fromCharCode(65 + i)}</T>)}</g>
      <g clipPath="url(#side)">{Array.from({ length: down }, (_, i) => <T key={i} x={95} y={Y + (i + 0.5) * rh} size={24} weight={500}>{i + 1}</T>)}</g>
      <g clipPath="url(#cells)">
        {Array.from({ length: across }, (_, i) => <line key={i} x1={X + i * cw} x2={X + i * cw} y1={Y} y2={B} stroke={GRID} strokeWidth={2} />)}
        {Array.from({ length: down }, (_, i) => <line key={i} x1={X} x2={X + W} y1={Y + i * rh} y2={Y + i * rh} stroke={GRID} strokeWidth={2} />)}
        {children}
      </g>
      <rect x={70} y={Y - 44} width={940} height={B - Y + 44} fill="none" stroke={INK} strokeWidth={3} />
      <T x={985} y={1246} size={36} anchor="end">{status}</T>
    </Canvas>
  );
};

/** One cell, then 74 of them: every year from 1886 to 1959. */
const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const end = cue("cost"), five = cue("five");
  const e = clamp((frame - 5) / Math.max(1, end - 5));
  const zoom = Math.pow(6, 1 - e * e * (3 - 2 * e));
  const cw = W / 6, rh = H / 13;
  const seen = Math.min(74, Math.max(1, Math.floor(6 / zoom) * Math.floor(13 / zoom)));
  return (
    <Sheet formula="price of a Coke" status={e < 1 ? `${seen} years` : "1886 to 1959"} zoom={zoom}>
      <g transform={`translate(${X} ${Y}) scale(${zoom})`}>
        {Array.from({ length: 74 }, (_, i) => {
          const c = i % 6, r = Math.floor(i / 6);
          const lit = frame >= five + (c + r) * 0.9;
          return (
            <g key={i}>
              <rect x={c * cw} y={r * rh} width={cw} height={rh} fill={lit ? GOLD : "#FFFFFF"} stroke={INK} strokeWidth={1.5} />
              <T x={c * cw + 10} y={(r + 0.5) * rh + 1} size={25} anchor="start" weight={500} fill={lit ? INK : "#6B6255"}>{1886 + i}</T>
              <T x={(c + 1) * cw - 10} y={(r + 0.5) * rh + 1} size={44} anchor="end">5¢</T>
            </g>
          );
        })}
      </g>
    </Sheet>
  );
};

/** The deal as a table; the price column is too narrow until it is said. */
const Deal = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const rh = H / 10, one = cue("one"), open = p(one - 4, 12);
  const row = p(cue("rights"), 8), where = p(cue("most"), 8);
  return (
    <Sheet formula="bottling rights" status="signed 1899" cols={8} rows={10}>
      <Box x={X} y={Y} w={W} h={rh * 1.5} fill={SAGE} size={84}>{`Contract, ${Math.min(1899, 1886 + Math.floor(frame / 2.5))}`}</Box>
      <Bottle x={X + 50} y={Y + rh * 2} s={36} t={34} shown={clamp(frame / 26)} />
      <g opacity={row}>
        <Box x={X + 330} y={Y + rh * 2} w={560} h={rh * 2} size={56}>right to bottle it</Box>
      </g>
      <g opacity={where}>
        <Box x={X + 330} y={Y + rh * 4} w={560} h={rh * 1.7} size={56}>most of the US</Box>
      </g>
      <Box x={X} y={Y + rh * 6.5} w={330 * (1 - open) + 220 * open} h={rh * 3.5} fill={SHELL} size={64}>price</Box>
      <Box x={X + 330 * (1 - open) + 220 * open} y={Y + rh * 6.5} w={560 * (1 - open) + 670 * open} h={rh * 3.5} fill={open > 0 ? GOLD : "#FFFFFF"} size={open > 0 ? 250 : 130}>{open > 0 ? "$1" : "#####"}</Box>
      {open >= 1 && <Ants x={X + 220} y={Y + rh * 6.5} w={670} h={rh * 3.5} />}
    </Sheet>
  );
};

/** Shop price climbs cell by cell; the syrup price does not move. */
const Fixed = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const shops = cue("shops"), extra = p(cue("nothing"), 8);
  const ch = 58, base = B - 90, up = Math.floor(clamp((frame - shops) / 26) * 5);
  const forever = p(cue("no"), 8);
  return (
    <Sheet formula="shop price vs syrup price" status="illustration" cols={8} rows={15}>
      <Box x={X} y={Y} w={W} h={H / 15 * 2} fill={SAGE} size={60}>{forever > 0 ? "fixed price, no end date" : "syrup at a fixed price"}</Box>
      {Array.from({ length: 5 + up }, (_, i) => <Px key={i} x={X + 80} y={base - (i + 1) * ch} w={300} h={ch} fill={i < 5 ? SAGE : GOLD} />)}
      {Array.from({ length: Math.min(3, 1 + Math.floor(frame / 6)) }, (_, i) => <Px key={i} x={X + 510} y={base - (i + 1) * ch} w={300} h={ch} fill={COLA} />)}
      <line x1={X} x2={X + W} y1={base} y2={base} stroke={INK} strokeWidth={6} />
      <T x={X + 230} y={base + 45} size={50}>shop price</T>
      <T x={X + 660} y={base + 45} size={50}>syrup price</T>
      <Ants x={X + 510} y={base - 3 * ch} w={300} h={3 * ch} />
      <g opacity={extra}>
        <Box x={X + 465} y={base - 3 * ch - 190} w={390} h={150} fill={RED} color="#FFFFFF" size={72}>+ nothing</Box>
      </g>
    </Sheet>
  );
};

const FIVE = ["#####", "#....", "#....", "####.", "....#", "....#", "....#", "#...#", ".###."];
const CENT = ["..#..", "..#..", ".####", "#.#..", "#.#..", "#.#..", ".####", "..#..", "..#.."];
/** A wall whose bricks are cells: the price is painted on, brick by brick. */
const Wall = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const bw = W / 13, bh = H / 17;
  const start = cue("painted"), end = cue("Five") + 8;
  const n = clamp((frame - start) / (end - start)) * 13;
  const built = clamp(frame / 14 + 0.35) * 17;
  const isPaint = (r: number, c: number) => {
    const y = r - 5;
    if (y < 0 || y > 8) return false;
    return (c >= 1 && c <= 5 && FIVE[y][c - 1] === "#") || (c >= 7 && c <= 11 && CENT[y][c - 7] === "#");
  };
  return (
    <Sheet formula="paint(wall, price)" status={n > 0 ? "price: 5¢" : "price: ?"} cols={13} rows={17}>
      {Array.from({ length: 17 }, (_, r) => 16 - r < built && Array.from({ length: 13 }, (_, c) => {
        const on = isPaint(r, c) && c < n;
        return <rect key={`${r}-${c}`} x={X + c * bw} y={Y + r * bh} width={bw} height={bh} fill={on ? "#FFF4DC" : (r * 5 + c * 3) % 4 === 0 ? "#A8442F" : "#B9523A"} stroke="#7A2E1F" strokeWidth={3} />;
      }))}
      <Box x={X + bw} y={Y + bh} w={bw * 11} h={bh * 3} fill={COLA} color="#FFF4DC" size={96}>a Coke is</Box>
      {n > 0 && n < 13 && <g><rect x={X + n * bw - 26} y={Y + 5 * bh + (0.5 + 0.5 * Math.sin(frame / 2.2)) * 7 * bh} width={64} height={110} fill={GOLD} stroke={INK} strokeWidth={5} /><rect x={X + n * bw - 6} y={Y + 5 * bh + (0.5 + 0.5 * Math.sin(frame / 2.2)) * 7 * bh + 110} width={24} height={90} fill={COLA} stroke={INK} strokeWidth={5} /></g>}
    </Sheet>
  );
};

/** 400 cells, a thousand machines each, then the one slot they all had. */
const Machines = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const from = cue("1950"), to = cue("machines");
  const n = Math.round(clamp((frame - from) / (to - from)) * 400);
  const cut = p(cue("rewritten"), 8), slot = p(cue("one") - 6, 8);
  const drop = clamp((frame - cue("nickel")) / 14);
  const bh = 130 + (1 - p(from - 12, 12)) * 560;
  const cw = W / 25, ch = 32, top = Y + 200;
  return (
    <Sheet formula="count(machines)" status="1 cell = 1,000 machines" cols={25} rows={25}>
      <Box x={X} y={Y} w={W / 2} h={bh} fill={SHELL} size={50} weight={500}>1899 contract</Box>
      <line x1={X + 45} x2={X + 45 + (W / 2 - 90) * cut} y1={Y + bh / 2 + 2} y2={Y + bh / 2 + 2} stroke={RED} strokeWidth={10} />
      <Box x={X + W / 2} y={Y} w={W / 2} h={bh} fill={cut > 0 ? SAGE : "#FFFFFF"} size={50}>{cut > 0 ? "rewritten 1921" : ""}</Box>
      {cut === 0 && <Ants x={X + W / 2} y={Y} w={W / 2} h={bh} />}
      {Array.from({ length: n }, (_, i) => <Px key={i} x={X + (i % 25) * cw} y={top + Math.floor(i / 25) * ch} w={cw} h={ch} fill={RED} />)}
      {n > 0 && <T x={X + W / 2} y={Y + 167} size={48}>{"1950: over 400,000 machines"}</T>}
      <g opacity={slot}>
        <Box x={X + 90} y={top + 45} w={W - 180} h={420} fill={SHELL} />
        <T x={X + W / 2 + 130} y={top + 135} size={72}>one coin</T>
        <T x={X + W / 2 + 130} y={top + 235} size={72}>only</T>
        <rect x={X + 185} y={top + 330} width={210} height={26} rx={13} fill={INK} />
        <clipPath id="slot"><rect x={X} y={top - 60} width={W} height={402} /></clipPath>
        <g clipPath="url(#slot)"><Coin x={X + 290} y={top + 200 + drop * drop * 240} r={88} label="5¢" /></g>
        <Box x={X + 480} y={top + 320} w={280} h={90} fill={drop >= 1 ? GOLD : "#FFFFFF"} size={54}>{drop >= 1 ? "a nickel" : "?"}</Box>
      </g>
    </Sheet>
  );
};

/** Coin values as stacks of cells, one cell to a cent. */
const NewCoin = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const ch = 46, base = B - 200, cw = 230;
  const ten = Math.min(10, Math.max(0, Math.floor((frame - cue("dime")) / 2) + 5));
  const asked = p(cue("asked"), 8), value = clamp((frame - cue("seven")) / 24) * 7.5, never = p(cue("never"), 5);
  const stack = (x: number, v: number, fill: string) => Array.from({ length: Math.ceil(v) }, (_, i) => {
    const h = Math.min(1, v - i) * ch;
    return <Px key={i} x={x} y={base - i * ch - h} w={cw} h={h} fill={fill} />;
  });
  const xs = [X + 40, X + 330, X + 620];
  return (
    <Sheet formula="next price up" status="1 cell = 1 cent" cols={6} rows={19}>
      {stack(xs[0], 5, SAGE)}
      {stack(xs[2], ten, GOLD)}
      {stack(xs[1], value, NICKEL)}
      <line x1={X} x2={X + W} y1={base} y2={base} stroke={INK} strokeWidth={6} />
      <Coin x={xs[0] + cw / 2} y={base + 100} r={78} label="5¢" />
      <Coin x={xs[2] + cw / 2} y={base + 100} r={78} label="10¢" />
      <g opacity={asked}><Coin x={xs[1] + cw / 2} y={base + 100} r={78} label={value >= 7.5 ? "7½¢" : "?"} fill="#FFFFFF" dashed /></g>
      <g opacity={p(cue("double"), 6)}><T x={xs[2] + cw / 2} y={base - 10 * ch - 50} size={66} fill={RED}>double</T></g>
      {asked > 0 && never === 0 && <Ants x={xs[1] - 14} y={base - 7.5 * ch - 14} w={cw + 28} h={7.5 * ch + 14} />}
      {never > 0 && <g transform={`translate(${xs[1] + cw / 2} ${base - 170}) rotate(-12) scale(${1.5 - 0.5 * never})`}>
        <rect x={-235} y={-65} width={470} height={130} fill="#FFFFFF" stroke={RED} strokeWidth={12} />
        <T x={0} y={3} size={76} fill={RED}>never made</T>
      </g>}
    </Sheet>
  );
};

/** The price in the middle, machines filling every cell around it; then the invitation. */
const Lesson = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const gone = p(cue("gone"), 10), build = cue("build"), sub = cue("Subscribe");
  const cw = W / 15, rh = H / 15;
  const rings = clamp((frame - build) / 40) * 9;
  const open = p(sub - 2, 12);
  return (
    <Sheet formula={rings > 0 ? "price + machines" : "last nickel Coke"} status={rings > 0 ? "price: locked" : "1959"} cols={15} rows={15}>
      {Array.from({ length: 225 }, (_, i) => {
        const c = i % 15, r = Math.floor(i / 15);
        const d = Math.max(Math.abs(c - 7) - 2, Math.abs(r - 7) - 2);
        return d > 0 && d <= rings && <g key={i}>
          <Px x={X + c * cw} y={Y + r * rh} w={cw} h={rh} fill={d % 2 ? RED : "#E6644C"} />
          <rect x={X + c * cw + 16} y={Y + r * rh + 14} width={cw - 32} height={8} fill={INK} />
          <rect x={X + c * cw + 16} y={Y + r * rh + 32} width={cw - 32} height={14} fill="#FFF4DC" />
        </g>;
      })}
      {rings === 0 && <T x={X + W / 2} y={Y + 2.5 * rh} size={110}>1959</T>}
      <Box x={X + 5 * cw} y={Y + 5 * rh} w={5 * cw} h={5 * rh} fill={gone > 0 && rings === 0 ? "#FFFFFF" : GOLD} size={170} color={gone > 0 && rings === 0 ? "#A79F90" : INK}>5¢</Box>
      {rings === 0 && <line x1={X + 5 * cw + 30} x2={X + 5 * cw + 30 + (5 * cw - 60) * gone} y1={Y + 7.5 * rh} y2={Y + 7.5 * rh} stroke={RED} strokeWidth={gone > 0 ? 16 : 0} />}
      <Ants x={X + 5 * cw} y={Y + 5 * rh} w={5 * cw} h={5 * rh} />
      {open > 0 && <g>
        <Box x={X + (W / 2) * (1 - open)} y={Y + 11 * rh} w={W * open} h={4 * rh} fill={COLA} />
        {open > 0.6 && <T x={X + W / 2} y={Y + 13 * rh + 4} size={160} fill={GOLD}>{"Subscribe".slice(0, Math.max(1, Math.floor((frame - sub) / 1.3)))}</T>}
      </g>}
    </Sheet>
  );
};

export const scenes = [Opening, Deal, Fixed, Wall, Machines, NewCoin, Lesson];
