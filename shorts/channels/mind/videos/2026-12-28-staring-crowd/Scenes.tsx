import type { CSSProperties, ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

const PALE = "#E2DDD2";

/** Redrawn every few frames, like a hand-drawn line. */
const useWobble = (seed: string, size: number) => {
  const step = Math.floor(useCurrentFrame() / 6);
  return (i: number) => (random(`${seed}-${step}-${i}`) - 0.5) * size;
};

type FigureProps = {
  id: string; x: number; y: number; h: number;
  dir?: 1 | -1; look?: number; stride?: number; head?: string; bigHead?: number; tense?: number;
};

/** Feet at (x, y). `look` 0 to 1 tips the head back. Legs follow x, so the feet do not slide. */
const Figure = ({ id, x, y, h, dir = 1, look = 0, stride = 0, head = palette.bg, bigHead = 1, tense = 0 }: FigureProps) => {
  const frame = useCurrentFrame();
  const w = useWobble(id, h * 0.008);
  const reach = 0.13 * h * stride;
  const phase = (dir * x) / (0.13 * h);
  const breathe = Math.sin(frame / 11 + random(id) * 6) * h * 0.004;
  const bob = Math.abs(Math.cos(phase)) * h * 0.012 * stride;
  const hip = -0.44 * h + bob;
  const neck = -0.77 * h + bob + breathe;
  const lean = 0.02 * h * stride - 0.025 * h * look;
  const r = 0.1 * h * bigHead;
  const line = Math.max(3.5, 8.5 * Math.sqrt(h / 380));
  const leg = (at: number, rest: number, k: number) => {
    const fx = reach * Math.sin(at) + rest * (1 - stride);
    const lift = Math.max(0, Math.cos(at)) * 0.06 * h * stride;
    return `M0 ${hip} Q${fx / 2 + 0.05 * h * stride + lift * 0.8 + w(k)} ${hip / 2 - lift * 0.5} ${fx} ${-lift}`;
  };
  const arm = (at: number, side: number, k: number) => {
    const hx = Math.sin(at) * 0.13 * h * stride + side * (0.07 + 0.05 * tense) * h * (1 - stride) + lean * 0.5;
    return `M${lean} ${neck + 0.05 * h} Q${hx * 0.5 - 0.03 * h + side * 0.05 * h * (1 - stride) + w(k)} ${neck + 0.2 * h} ${hx} ${neck + 0.36 * h - tense * 0.03 * h}`;
  };
  const dark = head !== palette.bg;
  return (
    <g transform={`translate(${x} ${y}) scale(${dir} 1)`} stroke={palette.ink} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={leg(phase, 0.05 * h, 1)} />
      <path d={leg(phase + Math.PI, -0.05 * h, 2)} />
      <path d={`M0 ${hip} Q${lean * 0.3 + w(3)} ${(hip + neck) / 2} ${lean} ${neck}`} />
      <path d={arm(phase + Math.PI, 1, 4)} />
      <path d={arm(phase, -1, 5)} />
      <g transform={`translate(${lean} ${neck}) rotate(${-42 * look})`}>
        <path d={`M${r * 0.9} ${-r * 1.15} Q${r * 1.28 + w(6) * 0.5} ${-r * 0.95} ${r * 0.95} ${-r * 0.75}`} fill={head} />
        <circle cx={w(7) * 0.5} cy={-r} r={r} fill={head} />
        <circle cx={r * 0.5} cy={-r * 1.2} r={Math.max(2, r * 0.14)} fill={dark ? palette.bg : palette.ink} stroke="none" />
      </g>
    </g>
  );
};

/** Someone who looked: the head turns red as it tips back. */
const Looker = ({ p, ...rest }: FigureProps & { p: number }) => (
  <Figure {...rest} look={p} head={p > 0.3 ? palette.accent : palette.bg} />
);

const Window = ({ x, y, w, h, open = false }: { x: number; y: number; w: number; h: number; open?: boolean }) => (
  <g stroke={palette.ink} strokeWidth={open ? 7 : 4} strokeLinejoin="round" strokeLinecap="round" fill={open ? palette.bg : "none"}>
    <rect x={x} y={y} width={w} height={h} />
    {open && <path d={`M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w} M${x - 10} ${y + h + 6} H${x + w + 10}`} strokeWidth={5} />}
  </g>
);

/** Six floors, with the window that everyone stares at on the sixth. */
const Building = ({ x, w, top, base, special }: { x: number; w: number; top: number; base: number; special: 0 | 1 | 2 }) => {
  const floor = (base - top) / 6;
  const col = w / 3;
  return (
    <g>
      <rect x={x} y={top} width={w} height={base - top} fill={PALE} stroke={palette.ink} strokeWidth={6} strokeLinejoin="round" />
      {Array.from({ length: 18 }, (_, i) => {
        const c = i % 3, f = Math.floor(i / 3);
        if (f === 5 && c === 1) return <path key={i} d={`M${x + col * 1.2} ${base} v${-floor * 0.75} h${col * 0.6} v${floor * 0.75}`} fill="none" stroke={palette.ink} strokeWidth={4} />;
        return <Window key={i} x={x + col * (c + 0.22)} y={top + floor * (f + 0.22)} w={col * 0.56} h={floor * 0.56} open={f === 0 && c === special} />;
      })}
    </g>
  );
};

const Ground = ({ y, from = 0, to = 1080 }: { y: number; from?: number; to?: number }) => (
  <path d={`M${from} ${y} H${to}`} stroke={palette.muted} strokeWidth={5} strokeLinecap="round" />
);

const Text = ({ x, y, size, p, color, weight = 800, right = false, children }: {
  x: number; y: number; size: number; p: number; color?: string; weight?: 500 | 800; right?: boolean; children: ReactNode;
}) => {
  const style: CSSProperties = {
    position: "absolute", top: y, ...(right ? { right: 1080 - x, textAlign: "right" } : { left: x }),
    fontSize: size, fontWeight: weight, color, lineHeight: 1, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums",
    letterSpacing: size > 90 ? "-0.03em" : 0, opacity: p, transform: `translateY(${(1 - p) * 24}px)`,
  };
  return <div style={style}>{children}</div>;
};

const wrap = (x: number, span: number) => ((x % span) + span) % span;

/** Two of the five walkers look: four in ten. */
const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sight = p(cue("stared"), 24);
  const four = cue("four");
  return (
    <>
      <Canvas>
        <Building x={700} w={300} top={215} base={930} special={0} />
        <Ground y={930} from={70} to={1010} />
        <Ground y={1265} />
        <path d={`M410 588 L${410 + 300 * sight} ${588 - 288 * sight}`} stroke={palette.ink} strokeWidth={5} strokeDasharray="2 18" strokeLinecap="round" opacity={sight > 0 ? 1 : 0} />
        <Figure id="starer" x={360} y={930} h={400} look={0.2 + 0.8 * p(4, 16)} head={palette.ink} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Looker key={i} id={`a${i}`} x={45 + i * 190 + frame * 1.75} y={1265} h={290} stride={1}
            p={i === 1 || i === 3 ? p(four + (i === 1 ? 0 : 8), 10) : 0} />
        ))}
      </Canvas>
      <Text x={74} y={230} size={210} p={p(four, 10)} color={palette.accent}>42%</Text>
      <Text x={82} y={440} size={52} weight={500} p={p(four + 6, 10)}>looked up too</Text>
    </>
  );
};

/** The street seen through a camera, with a count of everyone who passed. */
const Filmed = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const shot = cue("camera");
  const frameIn = p(shot, 12);
  const count = Math.round(1424 * p(cue("caught"), 50));
  const L = 100 - (1 - frameIn) * 60, R = 1080 - L, T = 560 - (1 - frameIn) * 60, B = 1080 + (1 - frameIn) * 60;
  const c = 80;
  const flash = frame >= shot ? Math.max(0, 1 - (frame - shot) / 9) : 0;
  return (
    <>
      <Canvas>
        <g stroke={palette.muted} strokeWidth={5} fill="none" strokeLinejoin="round">
          <path d="M150 1010 V700 H250 V610 H350 V760 H450 V650 H480 V600 H510 V650 H540 V1010 M600 1010 V690 H720 V1010 M720 760 H820 V640 H930 V1010" />
        </g>
        <Ground y={1010} from={110} to={970} />
        <clipPath id="view"><rect x={104} y={500} width={872} height={620} /></clipPath>
        <g clipPath="url(#view)">
          {Array.from({ length: 8 }, (_, i) => (
            <Figure key={i} id={`b${i}`} x={wrap(i * 133 + (i % 3) * 14 + frame * 2.6, 1064) + 8} y={1010} h={175 + ((i * 5) % 4) * 14} stride={1} />
          ))}
        </g>
        <rect x={104} y={564} width={872} height={512} fill="#FFFFFF" opacity={flash * 0.85} />
        <g opacity={frameIn} stroke={palette.ink} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M${L} ${T + c} V${T} H${L + c} M${R - c} ${T} H${R} V${T + c} M${R} ${B - c} V${B} H${R - c} M${L + c} ${B} H${L} V${B - c}`} />
        </g>
      </Canvas>
      <Text x={100} y={250} size={110} p={p(-14)}>New York</Text>
      <Text x={104} y={375} size={64} weight={500} p={p(cue("study"))}>published in 1969</Text>
      <Text x={100} y={1120} size={120} p={p(cue("caught"), 8)}>{count.toLocaleString("en-US")}</Text>
      <Text x={450} y={1168} size={52} weight={500} p={p(cue("caught") + 6, 8)}>passersby filmed</Text>
    </>
  );
};

/** Fifteen starers. Six of the seven walkers look: 86 percent. */
const Crowd = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const start = cue("added"), full = cue("15") + 6;
  const at = (i: number) => (i === 0 ? -20 : start + ((full - start) * i) / 14);
  const n = Array.from({ length: 15 }, (_, i) => i).filter((i) => frame >= at(i)).length;
  const hit = cue("86");
  return (
    <>
      <Canvas>
        <Building x={80} w={290} top={215} base={930} special={2} />
        <Ground y={930} from={70} to={1010} />
        <Ground y={1265} />
        {Array.from({ length: 15 }, (_, i) => ({ i, row: 2 - Math.floor(((i * 7) % 15) / 5), col: ((i * 7) % 15) % 5 }))
          .sort((a, b) => a.row - b.row)
          .map(({ i, row, col }) => {
            const s = p(at(i), 9);
            const over = 1 + Math.sin(s * Math.PI) * 0.12;
            return s > 0 && (
              <g key={i} transform={`translate(0 ${(1 - s) * 18})`} opacity={s}>
                <Figure id={`c${i}`} x={500 + col * 105 + (row % 2) * 42} y={830 + row * 50} h={245 * over} dir={-1} look={1} head={palette.ink} />
              </g>
            );
          })}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <Looker key={i} id={`d${i}`} x={285 + i * 125 - frame * 1.2} y={1265} h={270} dir={-1} stride={1}
            p={i === 3 ? 0 : p(hit + i * 3, 10)} />
        ))}
      </Canvas>
      <div style={{ opacity: 1 - p(hit - 8, 8) }}>
        <Text x={1005} y={230} size={210} right p={1}>{n}</Text>
        <Text x={1000} y={440} size={52} weight={500} right p={1}>staring up</Text>
      </div>
      <Text x={1005} y={230} size={210} right p={p(hit, 10)} color={palette.accent}>86%</Text>
      <Text x={1000} y={440} size={52} weight={500} right p={p(hit + 6, 10)}>looked up too</Text>
    </>
  );
};

/** One hundred people, 27 of them looking. */
const Again = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const hit = cue("27");
  const order = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => random(`o${a}`) - random(`o${b}`)).slice(0, 27);
  return (
    <>
      <Canvas>
        {Array.from({ length: 100 }, (_, i) => {
          const rank = order.indexOf(i);
          const row = Math.floor(i / 20), col = i % 20;
          const grow = p(row * 4 + col - 22, 12);
          return grow > 0 && (
            <g key={i} opacity={grow}>
              <Looker id={`e${i}`} x={82 + col * 44 + frame * 0.3} y={690 + row * 142} h={118} bigHead={1.25} stride={0.8} p={rank < 0 ? 0 : p(hit + rank * 0.7, 9)} />
            </g>
          );
        })}
      </Canvas>
      <Text x={80} y={225} size={110} p={p(-14)}>2012</Text>
      <Text x={84} y={345} size={50} weight={500} p={p(cue("England"))}>England</Text>
      <Text x={1000} y={220} size={195} right p={p(hit, 10)} color={palette.accent}>27%</Text>
      <Text x={996} y={425} size={52} weight={500} right p={p(hit + 6, 10)}>looked, on average</Text>
    </>
  );
};

const Behind = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const behind = cue("behind"), toward = cue("toward");
  return (
    <>
      <Canvas>
        <path d="M790 215 H1010 V640" fill="none" stroke={palette.ink} strokeWidth={6} strokeLinecap="round" />
        <Window x={830} y={270} w={120} h={140} open />
        <Ground y={1180} />
        {[450, 540, 630].map((x, i) => (
          <g key={x}>
            <path d={`M${x + 22} 822 L${815} ${365 + i * 24}`} stroke={palette.ink} strokeWidth={4} strokeDasharray="2 18" strokeLinecap="round" strokeDashoffset={-frame * 0.8} />
            <Figure id={`f${i}`} x={x} y={1180} h={360 + (i % 2) * 20} look={1} head={palette.ink} />
          </g>
        ))}
        {[-10, 130].map((x, i) => (
          <Looker key={x} id={`g${i}`} x={x + frame * 1.05} y={1180} h={345} stride={1} p={p(behind + i * 6, 10)} />
        ))}
        {[1000, 1130].map((x, i) => (
          <Figure key={x} id={`h${i}`} x={x - frame * 1.05} y={1180} h={345} dir={-1} stride={1} />
        ))}
      </Canvas>
      <Text x={74} y={690} size={50} p={p(behind)} color={palette.accent}>From behind:</Text>
      <Text x={74} y={745} size={50} weight={500} p={p(behind + 5)}>more looked</Text>
      <Text x={1006} y={690} size={50} right p={p(toward)}>Head-on:</Text>
      <Text x={1006} y={745} size={50} weight={500} right p={p(toward + 5)}>fewer looked</Text>
    </>
  );
};

/** One person tries very hard not to look. */
const Resist = () => {
  const frame = useCurrentFrame();
  const { words } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const end = words[words.length - 1].frame;
  const strain = p(cue("tempt"), 30);
  const give = p(end + 5, 7);
  const peek = p(cue("Next"), 14) * 0.35 * (1 - p(cue("try") - 8, 8));
  const shake = Math.sin(frame * 1.9) * 3 * strain * (1 - give);
  return (
    <Canvas>
      <path d="M740 215 H1010 V700" fill="none" stroke={palette.ink} strokeWidth={6} strokeLinecap="round" />
      <Window x={790} y={270} w={160} h={190} open />
      <Ground y={1230} />
      {[150, 300, 780, 930].map((x, i) => (
        <Figure key={x} id={`k${i}`} x={x} y={1230} h={430 + (i % 2) * 30} look={p(i * 7 - 8, 14)} head={palette.ink} />
      ))}
      <g transform={`translate(0 ${-Math.sin(give * Math.PI) * 34})`}>
        <Looker id="hero" x={540 + shake} y={1230} h={560} tense={strain * (1 - give)} p={give > 0 ? Math.max(peek, give) : peek * 0.8} />
      </g>
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 9) % 27) / 27;
        const side = i % 2 ? 1 : -1;
        return <path key={i} d={`M${540 + side * (75 + t * 45)} ${700 - i * 18 + t * 60} q9 18 0 24 q-9 -6 0 -24`} fill={palette.ink} opacity={strain * (1 - give) * (1 - t)} />;
      })}
      {give > 0 && [-60, -30, 0, 30, 60].map((a) => (
        <path key={a} d={`M0 ${-120 - give * 25} V${-150 - give * 45}`} transform={`translate(515 725) rotate(${a})`} stroke={palette.accent} strokeWidth={9} strokeLinecap="round" />
      ))}
    </Canvas>
  );
};

export const scenes = [Opening, Filmed, Crowd, Again, Behind, Resist];
