import type { ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

const WATER = "#39C2E8";
const DEEP = "#0B2479";
const WOOD = "#F2A65A";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const rnd = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
const ease = (t: number) => t * t * (3 - 2 * t);

const Text = ({ x, y, size, color = palette.ink, weight = 800, o = 1, anchor = "middle", children }: {
  x: number; y: number; size: number; color?: string; weight?: number; o?: number; anchor?: "start" | "middle" | "end"; children: ReactNode;
}) => <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight} opacity={o} textAnchor={anchor} letterSpacing={size > 90 ? "-0.04em" : 0}>{children}</text>;

const GLASS = "M-100 -150L-74 138Q-72 150 -60 150H60Q72 150 74 138L100 -150Z";

/** Tumbler, 200 x 300 at scale 1. The water surface stays level when the glass tips, and runs out at the lip. */
const Glass = ({ id, x, y, s = 1, tip = 0, fill = WATER, full = -100, children }: {
  id: string; x: number; y: number; s?: number; tip?: number; fill?: string; full?: number; children?: ReactNode;
}) => {
  const a = (tip * Math.PI) / 180;
  const surface = Math.max(full, 100 * Math.sin(a) - 150 * Math.cos(a));
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <clipPath id={id}><path d={GLASS} transform={`rotate(${tip})`} /></clipPath>
      <path d={GLASS} transform={`rotate(${tip})`} fill={palette.ink} opacity={0.16} />
      <g clipPath={`url(#${id})`}>
        <rect x={-260} y={surface} width={520} height={600} fill={fill} />
        {children}
      </g>
      <path d="M-100 -150L-74 138Q-72 150 -60 150H60Q72 150 74 138L100 -150" transform={`rotate(${tip})`} fill="none" stroke={palette.ink} strokeWidth={11} strokeLinejoin="round" strokeLinecap="round" />
    </g>
  );
};

/** Water molecule: one oxygen, two hydrogens. */
const Mol = ({ x, y, r, turn, color, h = palette.ink }: { x: number; y: number; r: number; turn: number; color: string; h?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <circle cx={-r * 0.95} cy={r * 0.72} r={r * 0.58} fill={h} />
    <circle cx={r * 0.95} cy={r * 0.72} r={r * 0.58} fill={h} />
    <circle r={r} fill={color} />
  </g>
);

const wave = (y: number, amp: number, shift: number, x0 = 0, x1 = 1080, bottom = 1290) => {
  let d = `M${x0} ${bottom}V${y}`;
  for (let x = x0; x <= x1; x += 20) d += `L${x} ${y + Math.sin(x / 70 + shift) * amp}`;
  return `${d}V${bottom}Z`;
};

const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const tip = interpolate(frame, [0, cue("oceans"), cue("oceans") + 16], [52, 80, 100], clamp);
  const a = (tip * Math.PI) / 180, s = 1.35, gx = 330, gy = 410;
  const lx = gx + s * (100 * Math.cos(a) + 150 * Math.sin(a)), ly = gy + s * (100 * Math.sin(a) - 150 * Math.cos(a));
  const flow = 1 - p(cue("oceans") + 4, 14);
  const spread = ease(interpolate(frame, [6, cue("every") + 10], [0, 1], clamp));
  const e = cue("every");
  return (
    <Canvas>
      <clipPath id="sea"><path d={wave(800, 12, frame / 9)} /></clipPath>
      {flow > 0.02 && <path d={`M${lx - 6} ${ly}Q${lx + 46} ${ly + 30} ${lx + 46} ${ly + 120}V830H${lx + 46 + 30 * flow}V${ly + 120}Q${lx + 50} ${ly - 6} ${lx - 6} ${ly - 8}Z`} fill={palette.accent} />}
      <path d={wave(800, 12, frame / 9)} fill={WATER} />
      <g clipPath="url(#sea)">
        {Array.from({ length: 130 }, (_, i) => {
          const t = Math.min(1, spread * (1.1 + rnd(i + 7)));
          return <circle key={i} cx={590 + (rnd(i + 1) * 1080 - 590) * t} cy={800 + (rnd(i + 300) * 480) * t + Math.sin(frame / 10 + i) * 6} r={9} fill={palette.accent} />;
        })}
      </g>
      <Glass id="o" x={gx} y={gy} s={s} tip={tip} fill={palette.accent} />
      {[200, 540, 880].map((x, i) => {
        const q = p(e - 4 + i * 5, 16);
        return q > 0 && (
          <g key={x} clipPath="url(#sea)"><g transform={`translate(0 ${(1 - q) * 420})`}>
            <Glass id={`o${i}`} x={x} y={1040} s={1.15} fill="#1C8FC4">
              {Array.from({ length: 11 }, (_, j) => <circle key={j} cx={-66 + rnd(j + i * 20) * 132} cy={-76 + rnd(j + i * 31 + 90) * 205 + Math.sin(frame / 9 + j) * 5} r={10} fill={palette.accent} />)}
            </Glass>
          </g></g>
        );
      })}
    </Canvas>
  );
};

const Kelvin = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const mark = cue("Mark"), pour = cue("Pour"), stir = cue("stir");
  const swap = p(pour - 4, 14);
  const tip = interpolate(frame, [pour + 2, pour + 20], [0, 100], clamp);
  const gone = p(pour + 22, 10);
  const ang = Math.max(0, frame - stir) / 9;
  const mix = ease(interpolate(frame, [stir, cue("evenly") + 4], [0, 1], clamp));
  const cols = 5;
  const sx = 540 + Math.sin(ang) * 190;
  return (
    <Canvas>
      {swap < 1 && (
        <g opacity={1 - swap}>
          <Glass id="k" x={540} y={740} s={3.1}>
            {Array.from({ length: 35 }, (_, i) => {
              const row = Math.floor(i / cols), on = p(mark + i * 0.9, 6);
              return <g key={i} transform={`translate(${-62 + (i % cols) * 31 + Math.sin(frame / 14 + i) * 2} ${-76 + row * 34 + Math.cos(frame / 12 + i * 2) * 2})`}>
                <Mol x={0} y={0} r={9} turn={i * 67 + frame} color={DEEP} />
                <g opacity={on}><Mol x={0} y={0} r={9 + 3 * Math.sin(Math.PI * on)} turn={i * 67 + frame} color={palette.accent} /></g>
              </g>;
            })}
          </Glass>
        </g>
      )}
      {swap > 0 && (
        <g opacity={swap}>
          <g transform={`rotate(${Math.sin(ang) * 11} ${sx} 860)`} opacity={p(stir - 8, 8)}>
            <rect x={sx - 20} y={310} width={40} height={620} rx={20} fill={WOOD} />
          </g>
          <clipPath id="bowl"><path d="M110 700H970Q950 1180 640 1215H440Q130 1180 110 700Z" /></clipPath>
          <g clipPath="url(#bowl)">
            <rect x={100} y={690} width={880} height={540} fill={DEEP} />
            <path d={wave(790, 12, frame / 7, 90, 990)} fill={WATER} />
            {Array.from({ length: 150 }, (_, i) => {
              const tx = 120 + rnd(i + 1) * 840, ty = 820 + rnd(i + 400) * 390;
              const q = Math.sqrt(rnd(i + 9)), u = rnd(i + 55) * 6.283, x0 = 690 + Math.cos(u) * q * 105, y0 = 875 + Math.sin(u) * q * 55;
              const w = Math.sin(Math.PI * mix) * 70;
              return <circle key={i} cx={x0 + (tx - x0) * mix + Math.cos(ang + i) * w} cy={y0 + (ty - y0) * mix + Math.sin(ang + i) * w * 0.5} r={8.5} fill={palette.accent} opacity={p(pour + 14 + (i % 10), 8)} />;
            })}
          </g>
          <path d="M110 700Q130 1180 440 1215H640Q950 1180 970 700" fill="none" stroke={palette.ink} strokeWidth={22} strokeLinecap="round" />
          <rect x={410} y={1215} width={260} height={40} rx={14} fill={palette.ink} />
          <g transform={`translate(${250 + Math.sin(frame / 20) * 16} ${782 + Math.sin(frame / 7 + 3.5) * 8}) rotate(${Math.sin(frame / 9) * 5})`}>
            <path d="M-70 -14H70L48 26H-48Z" fill={palette.ink} /><path d="M-4 -24V-130L-58 -24Z" fill={WOOD} /><path d="M6 -24V-110L46 -24Z" fill={palette.ink} />
          </g>
          {gone < 1 && <g opacity={1 - gone}><Glass id="k2" x={500} y={470} s={1.1} tip={tip} fill={palette.accent} />
            {tip > 45 && <rect x={676} y={510} width={24} height={300} rx={12} fill={palette.accent} />}</g>}
        </g>
      )}
    </Canvas>
  );
};

/** 1,500 points spread over the water in a tumbler, drawn one for one. */
const DOTS = (() => {
  const out: [number, number][] = [];
  for (let n = 1; out.length < 1500; n++) {
    const y = -96 + rnd(n * 1.37) * 238, half = 100 - ((y + 150) / 288) * 26 - 8;
    out.push([(rnd(n * 2.11 + 5) * 2 - 1) * half, y]);
  }
  return out;
})();

const Dip = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const at = cue("Atlantic"), pa = cue("Pacific"), up = cue("scoop"), n = cue("1,500");
  const side = ease(interpolate(frame, [at + 12, pa], [0, 1], clamp));
  const dip = Math.max(Math.sin(Math.PI * interpolate(frame, [at - 14, at + 16], [0, 1], clamp)), ease(interpolate(frame, [pa - 8, pa + 6], [0, 1], clamp)) * (1 - p(up - 6, 16)));
  const big = ease(interpolate(frame, [up - 4, up + 14], [0, 1], clamp));
  const filled = frame > at;
  const gx = 290 + side * 500 + (540 - 290 - side * 500) * big, s = 1.15 + big * 1.45;
  const gy = 500 + dip * 330 * (1 - big) + big * 295;
  const shown = Math.round(1500 * interpolate(frame, [up + 8, n + 6], [0.02, 1], clamp));
  return (
    <Canvas>
      <g opacity={1 - big}>
        <path d={wave(760, 12, frame / 9, 70, 530)} fill={WATER} />
        <path d={wave(760, 12, frame / 9 + 2, 550, 1010)} fill="#1C8FC4" />
        {Array.from({ length: 70 }, (_, i) => <circle key={i} cx={(i % 2 ? 560 : 80) + rnd(i + 1) * 440} cy={800 + rnd(i + 200) * 290 + Math.sin(frame / 10 + i) * 6} r={8} fill={palette.accent} />)}
        <Text x={300} y={1180} size={74}>Atlantic</Text>
        <Text x={780} y={1180} size={74}>Pacific</Text>
      </g>
      <Glass id="d" x={gx} y={gy} s={s} full={filled ? -100 : 400}>
        {filled && DOTS.slice(0, shown).map(([x, y], i) => <circle key={i} cx={x} cy={y + Math.sin(frame / 10 + i) * 1.2} r={1.9} fill={i % 3 ? "#C2136B" : palette.ink} />)}
      </Glass>
      <Text x={540} y={345} size={200} color={palette.accent} o={p(n - 4, 8)}>1,500</Text>
      <Text x={540} y={1262} size={44} weight={500} o={p(n - 4, 8)}>one dot for each marked molecule</Text>
    </Canvas>
  );
};

/** Areas to scale: 23.8 px square against 940 px square is 1 to 1,565. */
const Compare = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const but = cue("But"), eight = cue("8");
  const g = ease(interpolate(frame, [but + 4, eight + 8], [0, 1], clamp));
  const side = 23.8 + (940 - 23.8) * g;
  const a = p(cue("5") - 4, 12), b = p(eight - 2, 10);
  const pulse = 1 + 0.25 * Math.sin(frame / 5) * (1 - g);
  return (
    <Canvas>
      {g > 0 && <rect x={70} y={1270 - side} width={side} height={side} fill={palette.accent} />}
      <g transform={`translate(81.9 1258.1) scale(${pulse})`}><rect x={-11.9} y={-11.9} width={23.8} height={23.8} fill={g > 0.1 ? DEEP : WATER} /></g>
      <path d="M130 1190Q104 1200 90 1232" fill="none" opacity={Math.abs(2 * g - 1) ** 6} stroke={g > 0.3 ? DEEP : palette.ink} strokeWidth={7} strokeLinecap="round" />
      <g opacity={Math.abs(2 * g - 1) ** 6}>
        <Text x={140} y={1200} size={50} anchor="start" color={g > 0.6 ? DEEP : palette.ink}>glasses in all the oceans</Text>
        <Text x={140} y={1130} size={78} anchor="start" color={g > 0.6 ? DEEP : WATER} o={a}>5 billion trillion</Text>
      </g>
      {g < 0.5 && Array.from({ length: 12 }, (_, i) => {
        const q = p(i * 3, 10);
        return <g key={i} opacity={q * (1 - g * 2)}><Glass id={`c${i}`} x={180 + (i % 4) * 240} y={400 + Math.floor(i / 4) * 240 + Math.sin(frame / 10 + i) * 8} s={0.62} /></g>;
      })}
      <g opacity={b}>
        <Text x={540} y={560} size={290} color={DEEP}>8</Text>
        <Text x={540} y={680} size={110} color={DEEP}>trillion trillion</Text>
        <Text x={540} y={770} size={56} color={DEEP}>molecules in one glass</Text>
        {[300, 540, 780].map((x, i) => <Mol key={x} x={x} y={900 + Math.sin(frame / 9 + i) * 10} r={38} turn={frame * 2 + i * 90} color={DEEP} />)}
      </g>
      <Text x={540} y={290} size={44} weight={500} o={b}>Areas to scale</Text>
    </Canvas>
  );
};

const Count = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const n = Math.round((frame / 30) * 1e6).toString().padStart(8, "0");
  const click = Math.abs(Math.sin(frame / 3)) * 16;
  const k = 940 / 265;
  const long = ease(interpolate(frame, [cue("takes") - 4, cue("265") + 14], [0, 1], clamp));
  const uni = p(cue("universe") - 2, 14);
  return (
    <Canvas>
      <rect x={500} y={225 + click} width={80} height={100} rx={20} fill={palette.accent} />
      <rect x={130} y={300} width={820} height={330} rx={90} fill={palette.ink} />
      <rect x={180} y={370} width={720} height={150} rx={22} fill={DEEP} />
      {n.split("").map((d, i) => <text key={i} x={225 + i * 90} y={484} fontSize={120} fontWeight={800} fill={palette.ink} textAnchor="middle">{d}</text>)}
      <Text x={540} y={592} size={46} color={DEEP}>a million a second</Text>
      <Text x={70} y={810} size={112} color={palette.accent} anchor="start" o={p(cue("265") - 3, 8)}>265 billion years</Text>
      <rect x={70} y={845} width={940 * long} height={110} fill={palette.accent} />
      <rect x={70} y={1010} width={13.8 * k * uni} height={110} fill={WATER} />
      <Text x={145} y={1062} size={56} color={WATER} anchor="start" o={uni}>13.8 billion years</Text>
      <Text x={145} y={1112} size={44} anchor="start" o={uni}>age of the universe</Text>
      <Text x={70} y={1215} size={38} weight={500} anchor="start" o={long}>Bars to scale</Text>
    </Canvas>
  );
};

const Real = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const shows = cue("But"), small = cue("small");
  const q = p(shows, 14);
  const r = 190 * (1 - 0.93 * ease(interpolate(frame, [small - 14, small + 22], [0, 1], clamp)));
  const sp = Math.sin(frame / 6);
  const bob = Math.sin(frame / 10) * 8;
  return (
    <Canvas>
      <g opacity={1 - q}>
        <circle cx={850} cy={350} r={85} fill={palette.accent} />
        {["#39C2E8", "#2499CF", "#1A73B5", "#0F4C96", "#0B2479"].map((c, i) => <path key={c} d={wave(660 + i * 125, 14 - i * 2, frame / (9 + i * 3) + i, 0, 1080)} fill={c} />)}
        <g transform={`translate(430 ${640 + bob})`}>
          <g transform={`rotate(${24 + sp * 16} 110 -60)`}><rect x={101} y={-190} width={18} height={330} rx={9} fill={WOOD} /><ellipse cx={110} cy={150} rx={26} ry={40} fill={WOOD} /></g>
          <circle cx={30} cy={-172} r={36} fill={palette.ink} />
          <path d="M0 -20V-95Q0 -130 30 -130T60 -95V-20Z" fill={palette.accent} />
          <path d={`M50 -105L${112 + sp * 12} -82`} stroke={palette.accent} strokeWidth={20} strokeLinecap="round" />
          <path d="M-150 -30H170L120 50H-100Z" fill={palette.ink} />
        </g>
        {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={555 + Math.cos(frame / 12 + i) * (30 + i * 5)} cy={800 + Math.sin(frame / 12 + i) * (18 + i * 2)} r={9} fill={palette.accent} />)}
      </g>
      {q > 0 && (
        <g opacity={q}>
          <circle cx={540} cy={740} r={430} fill={DEEP} />
          <circle cx={540} cy={740} r={430} fill="none" stroke={palette.ink} strokeWidth={22} />
          <path d="M850 1045L960 1170" stroke={palette.ink} strokeWidth={60} strokeLinecap="round" />
          <Mol x={540} y={700 + bob} r={r} turn={Math.sin(frame / 14) * 12} color={palette.accent} />
        </g>
      )}
    </Canvas>
  );
};

const Ending = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const fill = ease(interpolate(frame, [0, cue("holding")], [0, 1], clamp));
  const pouring = fill < 1;
  const top = 150 - 250 * (0.15 + 0.85 * fill);
  const crowd = interpolate(frame, [cue("crowd") - 8, cue("count") + 10], [0, 1], clamp);
  const sub = p(cue("Subscribe") - 2, 12);
  const s = 2.1, gy = 860;
  return (
    <Canvas>
      <rect x={0} y={1172} width={1080} height={118} fill={WOOD} />
      <g opacity={1 - p(cue("Subscribe") - 14, 10)}>
        <path d="M1080 250H590Q490 250 490 350V400H590V350H1080Z" fill={palette.ink} />
        <rect x={770} y={205} width={70} height={60} fill={palette.ink} /><rect x={710} y={190} width={190} height={34} rx={17} fill={palette.accent} />
      </g>
      {pouring && <rect x={515} y={400} width={50} height={gy + top * s - 390} fill={WATER} />}
      <Glass id="e" x={540} y={gy} s={s} full={top}>
        {Array.from({ length: 96 }, (_, i) => {
          const c = i % 8, row = Math.floor(i / 8), on = interpolate(crowd * 110, [i, i + 10], [0, 1], clamp);
          return on > 0 && <g key={i} opacity={on}><Mol x={-84 + c * 24 + (row % 2) * 6 + Math.sin(frame / 8 + i) * 2} y={134 - row * 20 + Math.cos(frame / 7 + i * 1.7) * 2} r={6.5} turn={i * 53 + frame * 2} color="#C2136B" /></g>;
        })}
      </Glass>
      <g opacity={sub} transform={`translate(0 ${(1 - sub) * 50})`}><Text x={540} y={400} size={192} color={palette.accent}>Subscribe</Text></g>
    </Canvas>
  );
};

export const scenes = [Opening, Kelvin, Dip, Compare, Count, Real, Ending];
