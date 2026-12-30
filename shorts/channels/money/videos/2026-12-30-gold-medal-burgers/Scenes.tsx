import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const INK = "#24120C", GOLD = "#FFC93C", SILVER = "#B8C0C8", BRONZE = "#C98348", CREAM = "#FFF3DF", SHELL = "#EBDCC6", GRID = "#DDD3C4", RED = "#C8371F";
const BUN = "#DE9340", LEAF = "#7DB24A", MEAT = "#6B3A22", CHEESE = "#FFC93C";
const X = 120, Y = 370, N = 13, CW = 890 / N, RH = 820 / N, W = 890, H = 820;
const cx = (c: number) => X + c * CW, cy = (r: number) => Y + r * RH;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const T = ({ x, y, size, fill = INK, anchor = "middle", weight = 800, children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => <text x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>;

/** A merged range on the 13 x 13 sheet. */
const Merged = ({ c, r, w, h, fill = "#FFFFFF", color, size = 50, weight, anchor = "middle", children }: {
  c: number; r: number; w: number; h: number; fill?: string; color?: string; size?: number; weight?: 500 | 800; anchor?: "start" | "middle"; children?: ReactNode;
}) => (
  <g>
    <rect x={cx(c)} y={cy(r)} width={w * CW} height={h * RH} fill={fill} stroke={INK} strokeWidth={3} />
    {children != null && <T x={anchor === "start" ? cx(c) + 24 : cx(c + w / 2)} y={cy(r + h / 2) + 3} size={size} fill={color} weight={weight} anchor={anchor}>{children}</T>}
  </g>
);

const Px = ({ x, y, w, h, fill }: { x: number; y: number; w: number; h: number; fill: string }) =>
  <rect x={x} y={y} width={w} height={h} fill={fill} stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} />;

const Selected = ({ c, r, w, h }: { c: number; r: number; w: number; h: number }) => {
  const frame = useCurrentFrame();
  return <g>
    <rect x={cx(c)} y={cy(r)} width={w * CW} height={h * RH} fill="none" stroke={INK} strokeWidth={9} strokeDasharray="24 12" strokeDashoffset={-frame * 1.5} />
    <rect x={cx(c + w) - 11} y={cy(r + h) - 11} width={22} height={22} fill={INK} stroke="#FFFFFF" strokeWidth={4} />
  </g>;
};

/** Pictures as rows of cells. */
const ART: Record<string, string[]> = {
  // 7 + 11 + 13 x 5 = 83 cells, one for each gold medal
  burger: ["...BBBBBBB...", ".BBBBBBBBBBB.", "BBBBBBBBBBBBB", "LLLLLLLLLLLLL", "MMMMMMMMMMMMM", "CCCCCCCCCCCCC", "BBBBBBBBBBBBB"],
  fries: ["..C...C..", "C.C.C.C.C", "C.C.C.C.C", "C.C.C.C.C", "RRRRRRRRR", "RRRRRRRRR", ".RRRRRRR.", ".RRRRRRR."],
  cup: ["....K..", "....K..", "WWWWWWW", "DDDDDDD", "DDDDDDD", ".DDDDD.", ".DDDDD.", ".DDDDD."],
  person: [".HH.", ".HH.", "PPPP", "PPPP", "PPPP", ".PP."],
};
const TONE: Record<string, string> = { B: BUN, L: LEAF, M: MEAT, C: CHEESE, R: RED, K: RED, W: "#FFFFFF", D: "#4A2015", H: "#E9B98F", P: "#3F6EA8" };
const Art = ({ name, x, y, w, h, shown = 1, tone }: { name: string; x: number; y: number; w: number; h: number; shown?: number; tone?: Record<string, string> }) => {
  const rows = ART[name], pw = w / rows[0].length, ph = h / rows.length;
  return <g>{rows.flatMap((row, r) => [...row].map((ch, c) => ch !== "." && rows.length - r <= Math.ceil(shown * rows.length) &&
    <Px key={`${r}-${c}`} x={x + c * pw} y={y + r * ph} w={pw} h={ph} fill={(tone ?? TONE)[ch] ?? TONE[ch]} />))}</g>;
};

const TABS = ["promise", "cards", "prizes", "1976", "May 1984", "results", "lesson"];
/** The window: formula bar on top, the sheet, and one tab for each part of the story. */
const Sheet = ({ tab, formula, children }: { tab: number; formula: string; children: ReactNode }) => {
  const frame = useCurrentFrame();
  const first = Math.max(0, Math.min(TABS.length - 3, tab - 1));
  return (
    <Canvas>
      <clipPath id="sheet"><rect x={X} y={Y} width={W} height={H} /></clipPath>
      <rect x={70} y={200} width={940} height={1080} fill={SHELL} />
      <rect x={70} y={200} width={940} height={40} fill={INK} />
      {[0, 1, 2].map((i) => <rect key={i} x={90 + i * 34} y={212} width={18} height={16} fill={[GOLD, SILVER, BRONZE][i]} />)}
      <rect x={86} y={252} width={908} height={74} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <T x={108} y={291} size={42} anchor="start" weight={500}>{formula.slice(0, 4 + Math.floor(frame * 1.1))}{frame % 16 < 9 ? "|" : ""}</T>
      {Array.from({ length: N }, (_, i) => <T key={i} x={cx(i + 0.5)} y={350} size={24} weight={500}>{String.fromCharCode(65 + i)}</T>)}
      <rect x={X} y={Y} width={W} height={H} fill="#FFFFFF" />
      {tab !== 3 && tab !== 4 && Array.from({ length: N }, (_, i) => <T key={i} x={95} y={cy(i + 0.5)} size={24} weight={500}>{i + 1}</T>)}
      <g clipPath="url(#sheet)">
        {Array.from({ length: N }, (_, i) => <g key={i}>
          <line x1={cx(i)} x2={cx(i)} y1={Y} y2={Y + H} stroke={GRID} strokeWidth={2} />
          <line x1={X} x2={X + W} y1={cy(i)} y2={cy(i)} stroke={GRID} strokeWidth={2} />
        </g>)}
        {children}
      </g>
      <rect x={70} y={332} width={940} height={858} fill="none" stroke={INK} strokeWidth={3} />
      {[0, 1, 2].map((i) => {
        const on = first + i === tab;
        return <g key={i}>
          <rect x={120 + i * 290} y={1190} width={280} height={on ? 74 : 60} fill={on ? "#FFFFFF" : "#CDB99D"} stroke={INK} strokeWidth={3} />
          <T x={260 + i * 290} y={on ? 1228 : 1221} size={36} weight={on ? 800 : 500}>{TABS[first + i]}</T>
        </g>;
      })}
    </Canvas>
  );
};

/** 83 cells: first gold medals, then a burger, then counted. */
const Promise83 = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const turn = cue("free"), won = cue("won"), at = cue("83");
  const total = Math.round(clamp((frame - won) / Math.max(1, at + 4 - won)) * 83);
  let k = -1;
  return (
    <Sheet tab={0} formula="=IF(gold medal, burger)">
      {ART.burger.flatMap((row, r) => [...row].map((ch, c) => {
        if (ch === ".") return null;
        k++;
        const cooked = frame >= turn - 6 + (c + (6 - r)) * 0.9, counted = k < total;
        return <g key={`${r}-${c}`}>
          <Px x={cx(c)} y={cy(r + 1)} w={CW} h={RH} fill={cooked ? TONE[ch] : GOLD} />
          {(!cooked || counted) && <circle cx={cx(c + 0.5)} cy={cy(r + 1.5)} r={22} fill={GOLD} stroke={INK} strokeWidth={3} />}
        </g>;
      }))}
      <Merged c={0} r={9} w={8} h={3} fill={SHELL} size={60}>US gold medals</Merged>
      <Merged c={8} r={9} w={5} h={3} fill={total === 83 ? GOLD : "#FFFFFF"} size={total === 83 ? 170 - 20 * p(at + 4, 10) : 110}>{total > 0 ? total : "?"}</Merged>
      {frame > turn + 12 && <Selected c={8} r={9} w={5} h={3} />}
    </Sheet>
  );
};

/** A scratch card: grey cells rubbed away along a zigzag. */
const Card = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const a = cue("scratch"), b = cue("Olympic") + 6;
  const gone = clamp((frame - a) / (b - a)) * 45;
  const head = Math.min(44, Math.floor(gone)), hr = Math.floor(head / 9), hc = hr % 2 ? 8 - (head % 9) : head % 9;
  return (
    <Sheet tab={1} formula="=REVEAL(card)">
      <Merged c={0} r={0} w={13} h={2} fill={INK} color={GOLD} size={76}>Summer 1984</Merged>
      <rect x={cx(1)} y={cy(3)} width={11 * CW} height={9 * RH} fill={GOLD} stroke={INK} strokeWidth={6} />
      <T x={cx(6.5)} y={cy(3.95)} size={56}>Your event</T>
      <Merged c={2} r={5} w={9} h={5} fill={CREAM} />
      <T x={cx(6.5)} y={cy(6.2)} size={88}>Swimming</T>
      {[0, 1, 2].map((l) => <path key={l} d={`M ${cx(2.82)} ${cy(7.7 + l * 0.7)} ${Array.from({ length: 7 }, () => "q 37 -34 74 0").join(" ")}`} fill="none" stroke="#3F6EA8" strokeWidth={12} />)}
      {Array.from({ length: 45 }, (_, i) => {
        const r = Math.floor(i / 9), c = r % 2 ? 8 - (i % 9) : i % 9;
        return i >= gone && <Px key={i} x={cx(2 + c)} y={cy(5 + r)} w={CW} h={RH} fill={(r + c) % 2 ? "#9AA0A5" : "#8C9297"} />;
      })}
      {gone < 45 && <g transform={gone > 0 ? undefined : `translate(${Math.sin(frame / 7) * 34} ${-70 + Math.cos(frame / 7) * 16})`}>
        <circle cx={cx(2.5 + hc)} cy={cy(5.5 + hr)} r={62} fill={SILVER} stroke={INK} strokeWidth={6} />
        <circle cx={cx(2.5 + hc)} cy={cy(5.5 + hr)} r={46} fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={4} />
      </g>}
      <T x={cx(6.5)} y={cy(11)} size={42} weight={500}>illustration of a card</T>
      
    </Sheet>
  );
};

const Medal = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <g>
    <path d={`M ${x - r * 0.75} ${y - r * 1.75} L ${x - r * 0.1} ${y - r * 1.75} L ${x + r * 0.5} ${y - r * 0.6} L ${x - r * 0.3} ${y - r * 0.6} Z`} fill="#3F6EA8" stroke={INK} strokeWidth={4} />
    <path d={`M ${x + r * 0.75} ${y - r * 1.75} L ${x + r * 0.1} ${y - r * 1.75} L ${x - r * 0.5} ${y - r * 0.6} L ${x + r * 0.3} ${y - r * 0.6} Z`} fill={RED} stroke={INK} strokeWidth={4} />
    <circle cx={x} cy={y} r={r} fill={fill} stroke={INK} strokeWidth={6} />
    <circle cx={x} cy={y} r={r * 0.75} fill="none" stroke={INK} strokeOpacity={0.4} strokeWidth={4} />
  </g>
);

/** The lookup table: medal in, food out. */
const Prizes = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const rows = [
    { medal: GOLD, art: "burger", name: "Big Mac", say: cue("Big"), seen: 0, w: 230, h: 150 },
    { medal: SILVER, art: "fries", name: "fries", say: cue("fries"), seen: cue("Silver"), w: 170, h: 190 },
    { medal: BRONZE, art: "cup", name: "a Coke", say: cue("Coke"), seen: cue("Bronze"), w: 130, h: 190 },
  ];
  const active = rows.reduce((a, r, i) => (frame >= r.seen ? i : a), 0);
  return (
    <Sheet tab={2} formula="=LOOKUP(medal, prizes)">
      {rows.map((row, i) => {
        const top = i * 13 / 3, h = 13 / 3, my = cy(top + h / 2) + 30;
        return <g key={i}>
          <Merged c={0} r={top} w={4} h={h} fill={frame >= row.seen ? CREAM : "#FFFFFF"} />
          <Medal x={cx(2)} y={my} r={frame >= row.seen ? 70 : 48} fill={frame >= row.seen ? row.medal : "#FFFFFF"} />
          <Merged c={4} r={top} w={9} h={h} fill={frame >= row.say ? "#FFFFFF" : SHELL} />
          {frame >= row.say - 6 ? <>
            <Art name={row.art} x={cx(6.2) - row.w / 2} y={cy(top + h / 2) - row.h / 2} w={row.w} h={row.h} shown={clamp((frame - row.say + 8) / 10)} />
            <T x={cx(10.4)} y={cy(top + h / 2)} size={76}>{row.name}</T>
          </> : <T x={cx(8.5)} y={cy(top + h / 2)} size={110} fill="#A3917C">?</T>}
        </g>;
      })}
      <Selected c={0} r={active * 13 / 3} w={13} h={13 / 3} />
    </Sheet>
  );
};

const TABLE = [{ name: "Soviet Union", n: 49, fill: RED }, { name: "East Germany", n: 40, fill: "#5B5F6B" }, { name: "United States", n: 34, fill: "#3F6EA8" }];
const RowOf = ({ i, top, h, n, bar }: { i: number; top: number; h: number; n: number; bar: number }) => {
  const u = (W - 30) / 50, t = TABLE[i];
  return h < 4 ? null : <g>
    <clipPath id={`row${i}`}><rect x={70} y={top} width={940} height={h} /></clipPath>
    <g clipPath={`url(#row${i})`}>
      <rect x={X} y={top} width={W} height={h} fill={i === 2 ? CREAM : "#FFFFFF"} stroke={INK} strokeWidth={3} />
      <T x={X + 24} y={top + 52} size={60} anchor="start">{t.name}</T>
      {n > 0 && <T x={X + W - 24} y={top + 52} size={84} anchor="end">{n}</T>}
      {Array.from({ length: n }, (_, k) => <Px key={k} x={X + 15 + k * u} y={top + 102} w={u} h={bar} fill={t.fill} />)}
    </g>
  </g>;
};

/** 1976: one cell for each gold medal, to scale. */
const Third = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const starts = [cue("Soviet"), cue("East"), 6];
  return (
    <Sheet tab={3} formula="=SORT(golds, 1976)">
      <Merged c={0} r={0} w={13} h={1.5} fill={INK} color={GOLD} size={50}>1976: one cell, one gold medal</Merged>
      {TABLE.map((t, i) => <RowOf key={i} i={i} top={cy(1.5) + i * 240} h={240} bar={112} n={Math.round(clamp((frame - starts[i]) / 22) * t.n)} />)}
      {frame >= cue("third") && <Selected c={0} r={1.5 + 480 / RH} w={13} h={3.7} />}
    </Sheet>
  );
};

/** The two leaders are filtered out, one row at a time. */
const Boycott = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const hits = [cue("boycott"), cue("joined")];
  const hide = hits.map((h) => p(h + 12, 14));
  const h0 = 240 * (1 - hide[0]), h1 = 240 * (1 - hide[1]), top = cy(1.5);
  const count = 3 - hide.filter((v) => v > 0.5).length;
  const tops = [top, top + h0, top + h0 + h1];
  const free = tops[2] + 240;
  return (
    <Sheet tab={4} formula="=FILTER(teams, coming)">
      <Merged c={0} r={0} w={13} h={1.5} fill={INK} color={GOLD} size={50}>{frame >= cue("three") ? "under 3 months to go" : "1976 golds"}</Merged>
      {[h0, h1, 240].map((h, i) => <RowOf key={i} i={i} top={tops[i]} h={h} n={TABLE[i].n} bar={112} />)}
      {[0, 1].map((i) => frame >= hits[i] && hide[i] < 0.6 && <g key={i} transform={`translate(${X + W / 2 - 40} ${tops[i] + [h0, h1][i] / 2 + 36}) rotate(-4)`}>
        <rect x={-300} y={-60} width={600} height={120} fill="#FFFFFF" stroke={RED} strokeWidth={12} /><T x={0} y={3} size={78} fill={RED}>not coming</T>
      </g>)}
      {count < 3 && <g>
        <rect x={X} y={free} width={W} height={Y + H - free} fill={SHELL} stroke={INK} strokeWidth={3} />
        {Y + H - free > 110 && <T x={X + W / 2} y={(free + Y + H) / 2} size={count === 1 ? 84 : 64}>{count === 1 ? "top two: gone" : "1 row hidden"}</T>}
      </g>}
    </Sheet>
  );
};

/** 174 medals as cells, then the burgers run out. */
const Results = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const golds = clamp((frame - 2) / Math.max(1, cue("83") + 4)) * 83;
  const all = clamp((frame - cue("and")) / Math.max(1, cue("medals") + 6 - cue("and"))) * 91;
  const n = Math.max(3, Math.floor(golds + all));
  const some = cue("Some"), left = 6 - Math.floor(clamp((frame - cue("reportedly")) / (cue("short") + 8 - cue("reportedly"))) * 5);
  const w = W / 20, h = 44;
  return (
    <Sheet tab={5} formula="=COUNT(US medals)">
      <Merged c={0} r={0} w={6.5} h={2} fill={GOLD} size={76}>{`${Math.min(83, n)} gold`}</Merged>
      <Merged c={6.5} r={0} w={6.5} h={2} fill={n >= 174 ? CREAM : "#FFFFFF"} size={76}>{n > 83 ? `${n} in all` : ""}</Merged>
      {Array.from({ length: n }, (_, i) => <Px key={i} x={X + (i % 20) * w} y={cy(2) + Math.floor(i / 20) * h} w={w} h={h} fill={i < 83 ? GOLD : i < 144 ? SILVER : BRONZE} />)}
      {frame < some && <Selected c={6.5} r={0} w={6.5} h={2} />}
      <Merged c={0} r={8.5} w={13} h={4.5} fill={SHELL} />
      <T x={cx(0) + 24} y={cy(9.1)} size={50} anchor="start">Big Macs in stock</T>
      <T x={cx(13) - 24} y={cy(9.1)} size={38} anchor="end" weight={500}>illustration</T>
      {Array.from({ length: 6 }, (_, i) => {
        const x = X + 22 + i * 143;
        return <g key={i}>
          <rect x={x} y={cy(10.1)} width={131} height={150} fill="#FFFFFF" stroke={INK} strokeWidth={3} strokeDasharray={i < left ? undefined : "10 8"} />
          {i < left && <Art name="burger" x={x + 10} y={cy(10.1) + 36} w={111} h={80} />}
        </g>;
      })}
    </Sheet>
  );
};

/** The hidden cost, the podium whose top two leave, and the invitation. */
const Lesson = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const promise = cue("promise"), away = cue("rivals"), sub = cue("Subscribe");
  const cost = p(cue("never"), 8), burgers = 1 + Math.floor(clamp((frame - away - 10) / 24) * 6);
  const alone = frame >= away + 18;
  const steps = [{ c: 4.5, h: 4, out: true }, { c: 0.5, h: 3, out: true }, { c: 8.5, h: 2, out: false }];
  const leave = Math.floor(clamp((frame - away) / 16) * 12), sw = p(sub - 3, 12);
  const mind = cue("world"), flip = clamp((frame - mind) / 24) * 13;
  return (
    <Sheet tab={6} formula={frame < sub ? "=COST(promise)" : "=SUBSCRIBE()"}>
      {steps.map((s, i) => <g key={i}>
        <Merged c={s.c} r={13 - s.h} w={4} h={s.h} fill={[GOLD, SILVER, BRONZE][i]} size={90}>{i + 1}</Merged>
        {(s.out ? leave < 12 : !alone) && <Art name="person" x={cx(s.c + 1.1)} y={cy(13 - s.h - 3.4) - (s.out ? leave * RH : 0)} w={CW * 1.8} h={RH * 3.4} tone={{ P: ["#C8371F", "#5B5F6B", "#3F6EA8"][i] }} />}
      </g>)}
      <Merged c={0} r={0} w={5} h={2} fill={SHELL} size={70}>cost</Merged>
      <Merged c={5} r={0} w={8} h={2} size={cost > 0 ? 62 : 90} color={cost > 0 ? RED : INK}>{cost > 0 ? "never disclosed" : "########"}</Merged>
      {frame < promise && <Selected c={5} r={0} w={8} h={2} />}
      {alone && <Art name="person" x={cx(5.6)} y={cy(5.6)} w={CW * 1.8} h={RH * 3.4} tone={{ P: "#3F6EA8" }} />}
      {frame >= promise && !alone && <Art name="burger" x={cx(9.5)} y={cy(5.8)} w={CW * 2} h={RH * 1.4} />}
      {alone && Array.from({ length: burgers }, (_, k) => {
        const left = k % 2 === 1, level = Math.floor(k / 2);
        return <Art key={k} name="burger" x={cx(left ? 1.3 : 9.3)} y={cy((left ? 8.4 : 9.4) - level * 1.6)} w={CW * 2.4} h={RH * 1.5} />;
      })}
      {sw > 0 && <g>
        <rect x={X} y={Y} width={W} height={H * sw} fill={GOLD} />
        {sw >= 1 && Array.from({ length: 169 }, (_, i) => {
          const c = i % 13, r = Math.floor(i / 13), edge = r < 3 || r > 9;
          return edge && <Px key={i} x={cx(c)} y={cy(r)} w={CW} h={RH} fill={(c + r) % 13 < flip ? [GOLD, SILVER, BRONZE][(c + r) % 3] : (c + r + Math.floor(frame / 8)) % 4 ? BUN : CHEESE} />;
        })}
        {sw >= 1 && <Merged c={0} r={3} w={13} h={7} fill={INK} color={GOLD} size={150}>{"Subscribe".slice(0, Math.max(1, Math.floor((frame - sub - 6) / 1.2)))}</Merged>}
      </g>}
    </Sheet>
  );
};

export const scenes = [Promise83, Card, Prizes, Third, Boycott, Results, Lesson];
