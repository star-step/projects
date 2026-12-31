import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const INK = "#1E1238", PAPER = "#FFFFFF", SHELL = "#E4DAF3", GRID = "#D8CFE6", ORANGE = "#FF9130", VIOLET = "#6A45B8", RED = "#D7263D", TEAL = "#12876F", PALE = "#FFF1DF", GREY = "#75698C";
// The window: formula bar, eight wide columns by sixteen rows, sheet tabs at the foot.
const X = 120, Y = 330, CW = 111, RH = 55, W = CW * 8, H = RH * 16;
const cx = (c: number) => X + c * CW, cy = (r: number) => Y + r * RH;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const T = ({ x, y, size, fill = INK, anchor = "middle", weight = 800, children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => <text x={x} y={y + size * 0.04} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>;

const Cell = ({ c, r, w, h, fill = PAPER, color = INK, size = 50, weight, left = false, children }: {
  c: number; r: number; w: number; h: number; fill?: string; color?: string; size?: number; weight?: 500 | 800; left?: boolean; children?: ReactNode;
}) => <g>
  <rect x={cx(c)} y={cy(r)} width={w * CW} height={h * RH} fill={fill} stroke={INK} strokeWidth={3} />
  {children != null && <T x={left ? cx(c) + 26 : cx(c + w / 2)} y={cy(r + h / 2)} size={size} fill={color} weight={weight} anchor={left ? "start" : "middle"}>{children}</T>}
</g>;

/** The selected cell: marching ants and a fill handle. */
const Ants = ({ c, r, w, h }: { c: number; r: number; w: number; h: number }) => {
  const frame = useCurrentFrame();
  return <g>
    <rect x={cx(c)} y={cy(r)} width={w * CW} height={h * RH} fill="none" stroke={ORANGE} strokeWidth={11} strokeDasharray="26 15" strokeDashoffset={-frame * 1.7} />
    <rect x={cx(c + w) - 15} y={cy(r + h) - 15} width={24} height={24} fill={ORANGE} stroke={PAPER} strokeWidth={4} />
  </g>;
};

const Caret = ({ x, y, h }: { x: number; y: number; h: number }) => {
  const frame = useCurrentFrame();
  return frame % 20 < 12 ? <rect x={x} y={y - h / 2} width={9} height={h} fill={INK} /> : null;
};

const TABS = ["Deal", "Offer", "Court", "Bill"];
const Sheet = ({ formula, tab, children }: { formula: string; tab: number; children: ReactNode }) => {
  const frame = useCurrentFrame();
  return <Canvas>
    <clipPath id="g"><rect x={X - 2} y={Y - 2} width={W + 4} height={H + 4} /></clipPath>
    <rect x={70} y={200} width={940} height={1080} rx={18} fill={SHELL} />
    <rect x={88} y={214} width={904} height={70} rx={10} fill={PAPER} />
    <T x={112} y={249} size={42} anchor="start" weight={500}>{formula.slice(0, 5 + Math.floor(frame * 1.1))}</T>
    {Array.from({ length: 8 }, (_, i) => <T key={i} x={cx(i + 0.5)} y={308} size={26} weight={500}>{String.fromCharCode(65 + i)}</T>)}
    {Array.from({ length: 16 }, (_, i) => <T key={i} x={95} y={cy(i + 0.5)} size={24} weight={500}>{i + 1}</T>)}
    <rect x={X} y={Y} width={W} height={H} fill={PAPER} />
    {Array.from({ length: 9 }, (_, i) => <line key={i} x1={cx(i)} x2={cx(i)} y1={Y} y2={Y + H} stroke={GRID} strokeWidth={2} />)}
    {Array.from({ length: 17 }, (_, i) => <line key={i} x1={X} x2={X + W} y1={cy(i)} y2={cy(i)} stroke={GRID} strokeWidth={2} />)}
    <g clipPath="url(#g)">{children}</g>
    {TABS.map((name, i) => <g key={name}>
      <path d={`M ${120 + i * 190} 1212 h 178 v 44 q 0 12 -12 12 h -154 q -12 0 -12 -12 Z`} fill={i === tab ? PAPER : "#C9B9E4"} />
      <T x={209 + i * 190} y={1239} size={34} weight={i === tab ? 800 : 500}>{name}</T>
    </g>)}
  </Canvas>;
};

/** An oil derrick built from wide cells. (x, y) is its top left; s is the cell width. */
const DERRICK = ["....K....", "...KKK...", "...K.K...", "...KKK...", "..K.K.K..", "..KKKKK..", "..K.K.K..", ".K..K..K.", ".KKKKKKK.", ".K..K..K.", "K...K...K", "OOOOOOOOO"];
const Derrick = ({ x, y, s, t }: { x: number; y: number; s: number; t: number }) => <g>
  {DERRICK.flatMap((row, r) => [...row].map((k, i) => k !== "." &&
    <rect key={`${r}-${i}`} x={x + i * s} y={y + r * t} width={s} height={t} fill={k === "O" ? ORANGE : INK} stroke={PAPER} strokeWidth={1.5} />))}
</g>;

/** A column too narrow for its number, then wide enough. */
const Hash = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const three = cue("3"), cost = cue("cost"), open = p(three - 5, 14);
  const w = 2.4 + 5.6 * open;
  return <Sheet formula="=COST(deal)" tab={3}>
    <Cell c={0} r={0} w={5} h={3} fill={VIOLET} color={PAPER} size={62} left>Deal</Cell>
    <Cell c={5} r={0} w={3} h={3} fill={TEAL} color={PAPER} size={62}>agreed</Cell>
    <Cell c={0} r={3} w={5} h={3} fill={VIOLET} color={PAPER} size={62} left>Final contract</Cell>
    <Cell c={5} r={3} w={3} h={3} fill={frame >= cue("without") ? PALE : PAPER} />
    {frame < cost && <><Ants c={5} r={3} w={3} h={3} /><Caret x={cx(5) + 28} y={cy(4.5)} h={84} /></>}
    <Cell c={0} r={7} w={8} h={2.5} fill={INK} color={PAPER} size={64}>Cost to Texaco</Cell>
    <rect x={cx(0)} y={cy(9.5)} width={w * CW} height={5.5 * RH} fill={open > 0 ? ORANGE : PALE} stroke={INK} strokeWidth={4} />
    <T x={cx(w / 2)} y={cy(12.25)} size={open > 0.85 ? 124 : 96}>{open > 0.85 ? "$3 billion" : "#".repeat(Math.max(4, Math.floor(w * 1.75)))}</T>
    {frame >= cost && <Ants c={0} r={9.5} w={w} h={5.5} />}
  </Sheet>;
};

/** January 4, 1984: everything ticked but the last row. */
const Principle = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const pz = cue("Pennzoil"), full = cue("full"), link = p(pz - 4, 14);
  const rows: [string, number][] = [["Announced", cue("announced")], ["Agreed in principle", cue("principle")]];
  return <Sheet formula="=STATUS(Getty, Pennzoil)" tab={0}>
    <Cell c={0} r={0} w={8} h={2} fill={INK} color={PAPER} size={56}>January 4, 1984</Cell>
    <Derrick x={cx(0.5)} y={cy(2.5)} s={34} t={30} />
    <Cell c={0} r={9.3} w={3.7} h={1.7} fill={ORANGE} size={54}>Getty Oil</Cell>
    <rect x={cx(3.7)} y={cy(9.3) + 28} width={0.6 * CW * link} height={38} fill={INK} />
    {link > 0 && <g transform={`translate(${(1 - link) * 480} 0)`}>
      <Cell c={4.3} r={9.3} w={3.7} h={1.7} fill={VIOLET} color={PAPER} size={54}>Pennzoil</Cell>
      <rect x={cx(4.75)} y={cy(3.6)} width={2.8 * CW} height={5.1 * RH} fill={PALE} stroke={INK} strokeWidth={5} />
      <T x={cx(6.15)} y={cy(4.9)} size={50}>Press</T><T x={cx(6.15)} y={cy(5.9)} size={50}>release</T>
      {[0, 1, 2].map((i) => <rect key={i} x={cx(5.05)} y={cy(6.8 + i * 0.55)} width={(i === 2 ? 1.4 : 2.2) * CW} height={12} fill={GREY} />)}
    </g>}
    {rows.map(([name, at], i) => <g key={name}>
      <Cell c={0} r={11.4 + i * 1.5} w={6} h={1.5} size={48} left>{name}</Cell>
      <Cell c={6} r={11.4 + i * 1.5} w={2} h={1.5} fill={frame >= at ? TEAL : PAPER} color={PAPER} size={48}>{frame >= at ? "yes" : ""}</Cell>
    </g>)}
    <Cell c={0} r={14.4} w={6} h={1.6} size={48} left>Full contract</Cell>
    <Cell c={6} r={14.4} w={2} h={1.6} fill={frame >= full ? PALE : PAPER} />
    {frame >= full && <><Ants c={6} r={14.4} w={2} h={1.56} /><Caret x={cx(6) + 26} y={cy(15.2)} h={54} /></>}
  </Sheet>;
};

/** Two days on, the derrick hops from one column to the other, cell by cell. */
const Hop = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const tex = cue("Texaco"), hop = cue("instead"), ten = cue("10"), more = cue("more");
  const day = frame < cue("days") ? 4 : frame < cue("later") ? 5 : 6;
  const step = Math.round(clamp((frame - hop + 14) / 20) * 9) / 9;
  const lift = Math.sin(step * Math.PI) * 70;
  return <Sheet formula="=MOVE(Getty, Texaco)" tab={1}>
    {[4, 5, 6].map((d, i) => <Cell key={d} c={i * 8 / 3} r={0} w={8 / 3} h={2} fill={d === day ? ORANGE : PAPER} size={54}>{`Jan ${d}`}</Cell>)}
    <Cell c={0} r={2.6} w={4} h={2} fill={step > 0.5 ? "#CFC5E0" : VIOLET} color={step > 0.5 ? GREY : PAPER} size={60}>Pennzoil</Cell>
    <Cell c={4} r={2.6} w={4} h={2} fill={frame >= tex ? RED : SHELL} color={frame >= tex ? PAPER : GREY} size={60}>{frame >= tex ? "Texaco" : ""}</Cell>
    <rect x={cx(0)} y={cy(4.6)} width={4 * CW} height={6.8 * RH} fill={step > 0.5 ? PAPER : "#EFE8FB"} stroke={INK} strokeWidth={3} />
    <rect x={cx(4)} y={cy(4.6)} width={4 * CW} height={6.8 * RH} fill={step > 0.5 ? "#FDE3E6" : PAPER} stroke={INK} strokeWidth={3} />
    <Derrick x={cx(0.75 + step * 4)} y={cy(5.4) + 5 - lift * 0.6} s={31} t={26} />
    {step === 1 && <T x={cx(2)} y={cy(8)} size={54} fill={GREY} weight={500}>empty</T>}
    <Cell c={0} r={11.4} w={8} h={1.8} fill={INK} color={PAPER} size={50}>{frame >= more - 4 ? "Texaco offered more" : "Texaco's price for Getty"}</Cell>
    <Cell c={0} r={13.2} w={8} h={2.8} fill={frame >= ten ? ORANGE : PALE} size={88 + 8 * p(ten, 8)}>{frame >= ten ? "About $10 billion" : ""}</Cell>
    {frame < ten && <Caret x={cx(0) + 30} y={cy(14.6)} h={90} />}
  </Sheet>;
};

/** A pair of scales that will not settle. */
const Scales = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const jury = cue("jury"), ask = cue("did"), bound = cue("bound"), sued = p(cue("sued") - 4, 10);
  const tilt = Math.sin(frame / 13) * 9, rad = tilt * Math.PI / 180, arm = 285, px = cx(4), py = cy(5);
  const pan = (side: -1 | 1, name: string, fill: string) => {
    const x = px + side * arm * Math.cos(rad), y = py + side * arm * Math.sin(rad);
    return <g>
      <path d={`M ${x - 118} ${y + 200} L ${x} ${y} L ${x + 118} ${y + 200}`} fill="none" stroke={INK} strokeWidth={6} />
      <path d={`M ${x - 138} ${y + 200} H ${x + 138} Q ${x + 100} ${y + 258} ${x} ${y + 258} Q ${x - 100} ${y + 258} ${x - 138} ${y + 200} Z`} fill={INK} />
      {frame >= jury && <g opacity={p(jury, 8)}><rect x={x - 100} y={y + 116} width={200} height={84} fill={fill} stroke={INK} strokeWidth={4} /><T x={x} y={y + 158} size={44} fill={PAPER}>{name}</T></g>}
    </g>;
  };
  return <Sheet formula="=IF(bound, pay, nothing)" tab={2}>
    <Cell c={0} r={0} w={4} h={2.4} fill={VIOLET} color={PAPER} size={62}>Pennzoil</Cell>
    <Cell c={4} r={0} w={4} h={2.4} fill={sued > 0 ? RED : SHELL} color={PAPER} size={62}>{sued > 0 ? "v. Texaco" : ""}</Cell>
    <rect x={px - 13} y={py} width={26} height={cy(11) - py} fill={INK} />
    <rect x={px - 150} y={cy(11) - 26} width={300} height={34} fill={INK} />
    <line x1={px - arm * Math.cos(rad)} y1={py - arm * Math.sin(rad)} x2={px + arm * Math.cos(rad)} y2={py + arm * Math.sin(rad)} stroke={INK} strokeWidth={20} strokeLinecap="round" />
    <circle cx={px} cy={py} r={30} fill={ORANGE} stroke={INK} strokeWidth={7} />
    {pan(-1, "bound", TEAL)}{pan(1, "not yet", GREY)}
    <Cell c={0} r={11.7} w={8} h={4.3} fill={frame >= ask ? PALE : SHELL} />
    {frame < ask && <T x={cx(4)} y={cy(13.85)} size={64} fill={GREY}>The jury decides</T>}
    {frame >= ask && <g opacity={p(ask, 8)}><T x={cx(4)} y={cy(13)} size={62}>Did Getty already</T><T x={cx(4)} y={cy(14.7)} size={62}>mean to be bound?</T></g>}
    {frame >= bound - 4 && <Ants c={0} r={11.7} w={8} h={4.25} />}
  </Sheet>;
};

/** Price and award, one row to every billion. */
const Bars = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const yes = cue("yes"), ten = cue("10"), more = cue("more"), base = 14.2;
  const s = p(yes - 3, 8), grow = p(ten - 6, 34), top = p(more - 4, 12);
  const award = 10.53 * grow, price = 10.1;
  const bar = (c: number, v: number, fill: string) => <g>{Array.from({ length: Math.ceil(v) }, (_, i) => {
    const part = Math.min(1, v - i);
    return <rect key={i} x={cx(c)} y={cy(base - i - part)} width={2.8 * CW} height={part * RH} fill={fill} stroke={INK} strokeWidth={2.5} />;
  })}</g>;
  return <Sheet formula="=JURY(November 1985)" tab={2}>
    <Cell c={0} r={0} w={8} h={2} fill={frame >= yes ? TEAL : SHELL} color={frame >= yes ? PAPER : GREY} size={frame >= yes ? 54 + 14 * s : 54}>{frame >= yes ? "The jury: yes" : "The jury"}</Cell>
    {bar(0.7, price * p(-10, 24), VIOLET)}
    {bar(4.5, award, ORANGE)}
    <rect x={cx(0.7) + 14} y={cy(base - 6.6)} width={2.8 * CW - 28} height={3.1 * RH} fill={VIOLET} />
    <T x={cx(2.1)} y={cy(base - 5.6)} size={76} fill={PAPER}>$10.1</T><T x={cx(2.1)} y={cy(base - 4.2)} size={54} fill={PAPER}>billion</T>
    {grow > 0.75 && <><rect x={cx(4.5) + 14} y={cy(base - 6.6)} width={2.8 * CW - 28} height={3.1 * RH} fill={ORANGE} /><T x={cx(5.9)} y={cy(base - 5.6)} size={76}>$10.53</T><T x={cx(5.9)} y={cy(base - 4.2)} size={54}>billion</T></>}
    {top > 0 && <line x1={cx(0.3)} x2={cx(0.3) + 7.4 * CW * top} y1={cy(base - price)} y2={cy(base - price)} stroke={RED} strokeWidth={9} strokeDasharray="24 12" />}
    <Cell c={0} r={base} w={4} h={1.8} fill={INK} color={PAPER} size={46}>Getty's price</Cell>
    <Cell c={4} r={base} w={4} h={1.8} fill={INK} color={PAPER} size={46}>Jury award</Cell>
  </Sheet>;
};

/** The bill shrinks row by row: 78 units to a billion. */
const Shrink = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const U = 78, cut = cue("trimmed"), bk = cue("bankruptcy"), three = cue("3"), fly = p(cut, 26), b = p(bk - 3, 8), s = p(three - 5, 14);
  const bar = (r: number, v: number, fill: string) => <rect x={cx(0) + 14} y={cy(r)} width={v * U} height={RH * 1.7} fill={fill} stroke={INK} strokeWidth={4} />;
  return <Sheet formula="=BILL(Texaco)" tab={3}>
    <T x={cx(0) + 16} y={cy(0.75)} size={46} anchor="start">Jury award: $10.53 billion</T>
    {bar(1.4, 10.53, ORANGE)}
    <T x={cx(0) + 16} y={cy(4.05)} size={46} anchor="start">{frame >= cut ? "After appeal: $8.53 billion" : "Appeals court"}</T>
    {bar(4.7, 8.53, ORANGE)}
    <g transform={`translate(${fly * 8} ${fly * 62}) rotate(${fly * 7} ${cx(0) + 14 + 9.5 * U} ${cy(5.5)})`}>
      <rect x={cx(0) + 14 + 8.53 * U} y={cy(4.7)} width={2 * U} height={RH * 1.7} fill={fly > 0 ? SHELL : ORANGE} stroke={INK} strokeWidth={4} strokeDasharray={fly > 0 ? "12 8" : undefined} />
      {fly > 0 && <T x={cx(0) + 14 + 9.53 * U} y={cy(5.55)} size={38}>−$2 bn</T>}
    </g>
    <Cell c={0} r={8} w={8} h={2.4} fill={b > 0 ? RED : SHELL} color={b > 0 ? PAPER : GREY} size={b > 0 ? 58 + 6 * b : 54}>{b > 0 ? "April 1987: bankruptcy" : "Texaco"}</Cell>
    <T x={cx(0) + 16} y={cy(11.35)} size={46} anchor="start">{s > 0 ? "Settled, in cash" : "Then"}</T>
    {s > 0 && bar(12.1, 3 * s, TEAL)}
    {s > 0.5 && <T x={cx(0) + 14 + 3 * U + 26} y={cy(12.95)} size={98} anchor="start">$3 billion</T>}
    <T x={cx(4)} y={cy(15.2)} size={34} weight={500} fill={GREY}>Bars to scale, interest left out</T>
  </Sheet>;
};

/** The contract with its empty line, and what finally gets written there. */
const Sign = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const un = cue("unfinished"), deal = cue("deal"), not = cue("not"), sub = cue("Subscribe"), g = p(sub - 6, 16);
  const typed = "Subscribe".slice(0, Math.max(0, Math.floor((frame - sub + 4) / 1.7)));
  const r = 11 - 5.5 * g, h = 3.6 + 1.4 * g;
  const waves = Math.max(0, (frame - sub - 16) / 5);
  return <Sheet formula={frame < sub ? "=SIGNED(contract)" : "=SUBSCRIBE()"} tab={0}>
    {g < 1 && <g opacity={1 - g}>
      <Cell c={0} r={0} w={8} h={2.2} fill={INK} color={PAPER} size={60}>Full contract</Cell>
      {[0, 1, 2, 3].map((i) => <rect key={i} x={cx(0.5)} y={cy(3 + i * 0.9)} width={(i === 3 ? 4.2 : 7) * CW * p(-8 + i * 5, 12)} height={16} fill={GREY} />)}
      <Cell c={0.4} r={6.9} w={3.3} h={2} fill={ORANGE} size={54}>Getty Oil</Cell>
      <Cell c={4.3} r={6.9} w={3.3} h={2} fill={VIOLET} color={PAPER} size={54}>Pennzoil</Cell>
      <rect x={cx(3.7)} y={cy(7.9) - 20} width={0.6 * CW * p(deal, 10)} height={40} fill={TEAL} />
      <T x={cx(4)} y={cy(10)} size={50}>{frame >= not - 3 ? "Deal: binding, the jury found" : frame >= un ? "Paperwork: unfinished" : "Paperwork"}</T>
    </g>}
    {g > 0 && Array.from({ length: 16 }, (_, row) => Array.from({ length: 8 }, (_, col) => {
      const d = Math.max(row < 5.5 ? 5.5 - row : row >= 10.5 ? row - 9.5 : 0, 0) + Math.abs(col - 3.5) * 0.3;
      return d > 0 && d < waves && (row < 5 || row > 10) ? <rect key={`${row}-${col}`} x={cx(col)} y={cy(row)} width={CW} height={RH} fill={[ORANGE, "#FFD9B0", VIOLET, "#CDBCEB"][Math.floor(d + frame / 14) % 4]} stroke={INK} strokeOpacity={0.4} strokeWidth={2} /> : null;
    }))}
    <Cell c={0} r={r} w={8} h={h} fill={frame >= un ? PALE : PAPER} />
    <Ants c={0} r={r} w={8} h={h} />
    {frame < sub - 4 && <Caret x={cx(0) + 40} y={cy(r + h / 2)} h={120} />}
    <T x={cx(4)} y={cy(r + h / 2)} size={158}>{typed}</T>
  </Sheet>;
};

export const scenes = [Hash, Principle, Hop, Scales, Bars, Shrink, Sign];
