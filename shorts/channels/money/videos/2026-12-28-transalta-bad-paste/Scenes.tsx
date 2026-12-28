import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const LIME = "#B8F25A", RED = "#E8382D", INDIGO = "#2A2F6C", AMBER = "#FFB21F";
const LEFT = 70, RIGHT = 1010, GX = 134, GW = RIGHT - GX, GY = 400, BOTTOM = 1230;

/** Cell coordinates for a sheet of n equal columns with rows h high. */
const grid = (n: number, h: number) => ({ n, h, w: GW / n, x: (c: number) => GX + (c * GW) / n, y: (r: number) => GY + r * h });
type Grid = ReturnType<typeof grid>;

const Text = ({ x, y, size, fill = palette.ink, anchor = "middle", weight = 800, children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => (
  <text x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>
);

/** A cell, or a merged range, at column c and row r. */
const Cell = ({ g, c, r, w = 1, h = 1, fill = "#FFFFFF", color, size = 40, weight, opacity = 1, children }: {
  g: Grid; c: number; r: number; w?: number; h?: number; fill?: string; color?: string; size?: number; weight?: 500 | 800; opacity?: number; children?: ReactNode;
}) => (
  <g opacity={opacity}>
    <rect x={g.x(c)} y={g.y(r)} width={w * g.w} height={h * g.h} fill={fill} stroke="#8F8B80" strokeWidth={2} />
    {children != null && <Text x={g.x(c) + (w * g.w) / 2} y={g.y(r) + (h * g.h) / 2 + 2} size={size} fill={color} weight={weight}>{children}</Text>}
  </g>
);

/** The selected range: ink border, marching ants, fill handle. */
const Selection = ({ g, c, r, w = 1, h = 1, ants = false }: { g: Grid; c: number; r: number; w?: number; h?: number; ants?: boolean }) => {
  const frame = useCurrentFrame();
  const x = g.x(c), y = g.y(r), W = w * g.w, H = h * g.h;
  return (
    <g>
      <rect x={x} y={y} width={W} height={H} fill="none" stroke={palette.ink} strokeWidth={8} strokeDasharray={ants ? "22 14" : undefined} strokeDashoffset={-frame * 1.6} />
      {!ants && <rect x={x + W - 12} y={y + H - 12} width={22} height={22} fill={palette.ink} stroke="#FFFFFF" strokeWidth={4} />}
    </g>
  );
};

/** The window. It stays put; only the cells inside it change. */
const Sheet = ({ g, name, bar, tab, children }: { g: Grid; name: string; bar: string; tab: string; children: ReactNode }) => {
  const frame = useCurrentFrame();
  const rows = Math.ceil((BOTTOM - GY) / g.h);
  const typed = bar.slice(0, Math.floor(frame * 1.6) + 1);
  return (
    <Canvas>
      <clipPath id="cells"><rect x={GX} y={GY} width={GW} height={BOTTOM - GY} /></clipPath>
      <rect x={LEFT} y={200} width={RIGHT - LEFT} height={1080} fill="#DCDBD5" />
      <rect x={LEFT} y={200} width={RIGHT - LEFT} height={56} fill={INDIGO} />
      <Text x={LEFT + 24} y={229} size={30} fill="#FFFFFF" anchor="start" weight={500}>may_bids</Text>
      {[0, 1, 2].map((i) => <rect key={i} x={RIGHT - 44 - i * 42} y={217} width={22} height={22} fill="none" stroke="#FFFFFF" strokeWidth={3} />)}
      <rect x={LEFT + 14} y={270} width={130} height={66} fill="#FFFFFF" stroke="#8F8B80" strokeWidth={2} />
      <Text x={LEFT + 79} y={304} size={34} weight={500}>{name}</Text>
      <rect x={LEFT + 158} y={270} width={RIGHT - LEFT - 172} height={66} fill="#FFFFFF" stroke="#8F8B80" strokeWidth={2} />
      <Text x={LEFT + 178} y={304} size={36} anchor="start" weight={500}>{typed}{frame % 30 < 16 ? "|" : ""}</Text>
      {Array.from({ length: g.n }, (_, i) => (
        <g key={i}>
          <rect x={g.x(i)} y={350} width={g.w} height={50} fill="#F1F0EB" stroke="#B9B6AB" strokeWidth={2} />
          <Text x={g.x(i) + g.w / 2} y={377} size={28} fill={palette.muted} weight={500}>{String.fromCharCode(65 + i)}</Text>
        </g>
      ))}
      <rect x={GX} y={GY} width={GW} height={BOTTOM - GY} fill="#FFFFFF" />
      {Array.from({ length: rows }, (_, i) => (
        <g key={i}>
          <rect x={LEFT} y={g.y(i)} width={GX - LEFT} height={Math.min(g.h, BOTTOM - g.y(i))} fill="#F1F0EB" stroke="#B9B6AB" strokeWidth={2} />
          <Text x={(LEFT + GX) / 2} y={g.y(i) + g.h / 2 + 2} size={Math.min(28, g.h * 0.6)} fill={palette.muted} weight={500}>{i + 1}</Text>
          <line x1={GX} x2={RIGHT} y1={g.y(i)} y2={g.y(i)} stroke="#DAD9D3" strokeWidth={2} />
        </g>
      ))}
      {Array.from({ length: g.n }, (_, i) => <line key={i} x1={g.x(i)} x2={g.x(i)} y1={GY} y2={BOTTOM} stroke="#DAD9D3" strokeWidth={2} />)}
      <g clipPath="url(#cells)">{children}</g>
      <rect x={GX} y={BOTTOM} width={250} height={50} fill="#FFFFFF" />
      <Text x={GX + 125} y={BOTTOM + 26} size={28} weight={500}>{tab}</Text>
      <rect x={LEFT} y={200} width={RIGHT - LEFT} height={1080} fill="none" stroke={palette.ink} strokeWidth={5} />
    </Canvas>
  );
};

const NAMES = ["A", "B", "C", "D", "E", "F"];

const Opening = () => {
  const g = grid(4, 83);
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const pasted = frame >= cue("paste");
  const slip = p(cue("paste"), 5);
  const open = p(cue("24") - 6, 12);
  const width = 1.3 + open * 2.7;
  return (
    <Sheet g={g} name="C2" bar="=PASTE(bids)" tab="May">
      <Cell g={g} c={0} r={0} w={2} fill="#F1F0EB">Contract</Cell>
      <Cell g={g} c={2} r={0} w={2} fill="#F1F0EB">Bid</Cell>
      {NAMES.slice(0, 3).map((n, i) => <Cell key={n} g={g} c={0} r={1 + i} w={2}>{n}</Cell>)}
      {NAMES.slice(0, 3).map((n, i) => (
        <Cell key={n} g={g} c={2} r={1 + i + slip} w={2} fill={pasted ? RED : LIME} color={pasted ? "#FFFFFF" : undefined}>for {n}</Cell>
      ))}
      <Selection g={g} c={2} r={1 + slip} w={2} h={3} ants />
      <Cell g={g} c={0} r={6} w={4} fill="#F1F0EB" size={44}>Loss, US dollars</Cell>
      <Cell g={g} c={0} r={7} w={width} h={2} fill={open > 0 ? RED : "#FFFFFF"} color={open > 0 ? "#FFFFFF" : undefined} size={open > 0.6 ? 128 : 84}>
        {open > 0.6 ? "−24,000,000" : "#####"}
      </Cell>
      <Selection g={g} c={0} r={7} w={width} h={2} />
    </Sheet>
  );
};

/** Two utility poles painted in cells, the line between them filling up. */
const POLE = ["#..#..#", "#######", "...#...", "#..#..#", "#######", ...Array<string>(7).fill("...#...")];
const Lines = () => {
  const g = grid(24, 41.5);
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const crowd = p(cue("crowded"), 14);
  const load = 0.3 + crowd * 0.7;
  const sag = (c: number) => (c >= 9 && c <= 14 ? 1 : 0);
  return (
    <Sheet g={g} name="A1" bar="New York auction" tab="Auction">
      <Cell g={g} c={1} r={1} w={9} h={3} fill={INDIGO} color="#FFFFFF" size={92} opacity={p(cue("2003") - 3, 6)}>2003</Cell>
      <Cell g={g} c={11} r={1} w={12} h={3} fill={AMBER} size={66} opacity={p(cue("TransAlta") - 3, 6)}>TransAlta</Cell>
      {[1, 16].map((left) => POLE.flatMap((row, r) => [...row].map((v, c) =>
        v === "#" && <Cell key={`${left}-${r}-${c}`} g={g} c={left + c} r={5 + r} fill={INDIGO} />)))}
      {Array.from({ length: 8 }, (_, i) => i + 8).flatMap((c) => [8, 5].map((r, k) => {
        const on = ((c * 5 + k * 3 - Math.floor(frame / 4)) % 10 + 10) % 10 < load * 10;
        return <Cell key={`${c}-${r}`} g={g} c={c} r={r + sag(c)} fill={on ? (crowd > 0.5 ? RED : LIME) : "#F1F0EB"} />;
      }))}
      <Cell g={g} c={0} r={17} w={24} fill={INDIGO} />
      <Cell g={g} c={1} r={18} w={22} h={2} fill={crowd > 0.5 ? RED : LIME} color={crowd > 0.5 ? "#FFFFFF" : undefined} size={48} opacity={p(cue("contracts") - 3, 6)}>
        {crowd > 0.5 ? "crowded line = extra cost" : "contract = protection"}
      </Cell>
    </Sheet>
  );
};

const WANT = ["low", "high", "low", "high", "low", "low"];
const Slip = () => {
  const g = grid(6, 83);
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const slip = p(cue("slipped"), 6);
  const cut = frame >= cue("cut");
  return (
    <Sheet g={g} name="D2" bar={"=MATCH(contract, bid)"} tab="Example">
      <Cell g={g} c={0} r={0} w={3} fill="#F1F0EB">Contract</Cell>
      <Cell g={g} c={3} r={0} w={3} fill="#F1F0EB">Bid</Cell>
      {NAMES.map((n, i) => (
        <Cell key={n} g={g} c={0} r={1 + i} w={3} fill={WANT[i] === "high" ? AMBER : "#FFFFFF"} size={42}>{n}: {WANT[i]}</Cell>
      ))}
      {NAMES.map((n, i) => (
        <Cell key={n} g={g} c={3} r={1 + i + slip} w={3} fill={WANT[i] === "high" ? AMBER : "#FFFFFF"} size={42} opacity={p(cue("matched") + i * 3, 5)}>{WANT[i]} bid</Cell>
      ))}
      {cut && <Selection g={g} c={3} r={1 + slip} w={3} h={6} ants />}
      <Cell g={g} c={0} r={9} w={6} fill={slip > 0 ? RED : LIME} color={slip > 0 ? "#FFFFFF" : undefined} size={52} opacity={p(cue("matched"), 6)}>
        {slip > 0 ? "rows do not match" : "rows match"}
      </Cell>
    </Sheet>
  );
};

/** One cell against fifteen: the count is the scale. */
const Fifteen = () => {
  const g = grid(5, 83);
  const cue = useCue();
  const p = useProgress();
  const start = cue("more");
  const step = (cue("15") - start) / 15;
  return (
    <Sheet g={g} name="A4" bar="=wanted * 15" tab="Bought">
      <Cell g={g} c={0} r={0} w={2} fill="#F1F0EB" size={44}>wanted</Cell>
      <Cell g={g} c={2} r={0} fill={LIME} size={44}>1</Cell>
      <Cell g={g} c={0} r={2} w={2} fill="#F1F0EB" size={44}>bought</Cell>
      {Array.from({ length: 15 }, (_, i) => (
        <Cell key={i} g={g} c={i % 5} r={3 + Math.floor(i / 5)} fill={RED} color="#FFFFFF" size={44} opacity={p(start + i * step, 4)}>{i + 1}</Cell>
      ))}
      <Cell g={g} c={0} r={7} w={5} h={2} size={150} color={palette.accent} opacity={p(cue("15") - 3, 6)}>15×</Cell>
    </Sheet>
  );
};

/** May 2003 began on a Thursday. */
const May = () => {
  const g = grid(7, 83);
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const start = cue("damage");
  const days = ((frame - start) / (cue("May") + 6 - start)) * 31;
  const hit = cue("reversed");
  const shake = frame >= hit && frame < hit + 12 ? Math.sin(frame * 2.4) * 0.05 : 0;
  return (
    <Sheet g={g} name="A1" bar="undo( )" tab="Calendar">
      <Cell g={g} c={1 + shake} r={0} w={5} h={2} fill={frame >= hit ? "#DCDBD5" : AMBER} color={frame >= hit ? palette.muted : undefined} size={64}>Undo</Cell>
      <g opacity={p(hit, 4)}>
        <line x1={g.x(2.2)} x2={g.x(4.8)} y1={g.y(1)} y2={g.y(1)} stroke={RED} strokeWidth={14} />
      </g>
      <Cell g={g} c={0} r={3} w={7} fill="#F1F0EB" size={46}>May 2003</Cell>
      {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <Cell key={i} g={g} c={i} r={4} fill="#F1F0EB" size={34} weight={500}>{d}</Cell>)}
      {Array.from({ length: 31 }, (_, i) => {
        const at = i + 4, on = days > i;
        return <Cell key={i} g={g} c={at % 7} r={5 + Math.floor(at / 7)} fill={on ? RED : "#FFFFFF"} color={on ? "#FFFFFF" : undefined}>{i + 1}</Cell>;
      })}
    </Sheet>
  );
};

const Missed = () => {
  const g = grid(6, 83);
  const cue = useCue();
  const p = useProgress();
  const final = cue("final");
  const steps = ["Sort bids", "Rank bids", "Submit bids"];
  const x = g.x(0) + 26, w = GW - 52;
  return (
    <Sheet g={g} name="A1" bar="comment: chief executive" tab="Check">
      <rect x={x} y={g.y(0.4)} width={w} height={g.h * 3.9} fill="#FFF6BF" stroke={palette.ink} strokeWidth={4} />
      <path d={`M${x + w - 44} ${g.y(0.4)} h44 v44 Z`} fill={RED} />
      <Text x={x + 40} y={g.y(1.15)} size={64} anchor="start">“literally</Text>
      <g opacity={p(cue("cut") - 3, 6)}>
        <Text x={x + 40} y={g.y(2.15)} size={64} anchor="start" fill={palette.accent}>a cut-and-paste error</Text>
      </g>
      <g opacity={p(cue("error") - 3, 6)}>
        <Text x={x + 40} y={g.y(3.15)} size={54} anchor="start" weight={500}>in an Excel spreadsheet”</Text>
      </g>
      {steps.map((s, i) => (
        <g key={s}>
          <Cell g={g} c={0} r={5 + i} w={4} size={44}>{s}</Cell>
          <Cell g={g} c={4} r={5 + i} w={2} fill={p(final - 10 + i * 5, 3) > 0 ? LIME : "#FFFFFF"} size={44}>{p(final - 10 + i * 5, 3) > 0 ? "done" : ""}</Cell>
        </g>
      ))}
      <Cell g={g} c={0} r={8} w={4} size={44}>Error spotted</Cell>
      <Cell g={g} c={4} r={8} w={2} fill={p(cue("missed"), 3) > 0 ? RED : "#FFFFFF"} color="#FFFFFF" size={44}>{p(cue("missed"), 3) > 0 ? "no" : ""}</Cell>
      <Selection g={g} c={4} r={5 + Math.min(3, p(final - 5, 5) + p(final, 5) + p(cue("missed") - 4, 5))} w={2} />
    </Sheet>
  );
};

const Lesson = () => {
  const g = grid(2, 166);
  const cue = useCue();
  const p = useProgress();
  const hop = p(cue("row"), 5);
  const wrong = hop > 0;
  return (
    <Sheet g={g} name={wrong ? "B4" : "B3"} bar={wrong ? "wrong row" : "right row"} tab="Lesson">
      {["Row 1", "Row 2", "Row 3", "Row 4", "Row 5"].map((r, i) => (
        <Cell key={r} g={g} c={0} r={i} fill={i === 2 ? LIME : "#FFFFFF"} size={60} weight={500}>{r}</Cell>
      ))}
      {[0, 1, 2, 3, 4].map((i) => <Cell key={i} g={g} c={1} r={i} />)}
      <Cell g={g} c={1} r={2 + hop} fill={wrong ? RED : LIME} color={wrong ? "#FFFFFF" : undefined} size={76}>{wrong ? "wrong" : "right"}</Cell>
      <Selection g={g} c={1} r={2 + hop} />
    </Sheet>
  );
};

export const scenes = [Opening, Lines, Slip, Fifteen, May, Missed, Lesson];
