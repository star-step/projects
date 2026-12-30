import type { CSSProperties, ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const ORANGE = "#F59A1B", PAPER = "#F7FBF6";
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = (t: number) => t * t * (3 - 2 * t);
type P = [number, number];

const useWobble = (id: string) => {
  const step = Math.floor(useCurrentFrame() / 6);
  return (i: number, size = 4) => (random(`${id}-${step}-${i}`) - 0.5) * size;
};

type Mouth = "smile" | "talk" | "oh" | "flat";
/** Feet at (x, y). Hands are canvas points; without them the arms hang. */
const Person = ({ id, x, y, h, dir = 1, l, r, mouth = "smile", walk = 0, tilt = 0, head = PAPER }: {
  id: string; x: number; y: number; h: number; dir?: 1 | -1; l?: P; r?: P; mouth?: Mouth; walk?: number; tilt?: number; head?: string;
}) => {
  const frame = useCurrentFrame(), w = useWobble(id);
  const R = 0.115 * h, hip = y - 0.41 * h, neck = y - 0.755 * h + Math.sin(frame / 11 + random(id) * 6) * h * 0.005;
  const shoulder = neck + 0.06 * h, ph = x / (0.1 * h);
  const leg = (s: number) => {
    const f = x + mix(s * 0.075 * h, Math.sin(ph + (s > 0 ? Math.PI : 0)) * 0.13 * h, walk);
    return `M${x} ${hip} Q${(x + f) / 2 + s * 0.02 * h + w(s + 1)} ${(hip + y) / 2} ${f} ${y}`;
  };
  const arm = (hand: P | undefined, s: number) => {
    const [hx, hy] = hand ?? [x + s * 0.11 * h + Math.sin(ph) * s * 0.05 * h * walk, y - 0.4 * h];
    return `M${x} ${shoulder} Q${(x + hx) / 2 + s * 0.035 * h + w(s + 5)} ${(shoulder + hy) / 2 + 0.1 * h} ${hx} ${hy}`;
  };
  const open = mouth === "talk" ? 0.1 + Math.abs(Math.sin(frame / 2.6)) * 0.16 : 0.2;
  const m = mouth === "smile" ? `M${R * 0.1} ${R * 0.32} Q${R * 0.45} ${R * 0.66} ${R * 0.76} ${R * 0.26}` : `M${R * 0.2} ${R * 0.42} H${R * 0.7}`;
  return (
    <g stroke={palette.ink} strokeWidth={9 * Math.sqrt(h / 400)} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={leg(-1)} /><path d={leg(1)} />
      <path d={`M${x} ${hip} Q${x + w(3)} ${(hip + neck) / 2} ${x} ${neck}`} />
      <path d={arm(l, -1)} /><path d={arm(r, 1)} />
      <g transform={`translate(${x} ${neck}) rotate(${tilt}) translate(0 ${-R}) scale(${dir} 1)`}>
        <circle r={R} fill={head} />
        {[0.12, 0.62].map((e) => <circle key={e} cx={R * e} cy={-R * 0.18} r={R * 0.1} fill={palette.ink} stroke="none" />)}
        {mouth === "talk" || mouth === "oh"
          ? <ellipse cx={R * 0.42} cy={R * 0.42} rx={R * 0.2} ry={R * open} fill={palette.ink} stroke="none" />
          : <path d={m} strokeWidth={6 * Math.sqrt(h / 400)} />}
      </g>
    </g>
  );
};

/** An ordinary-looking jar, centred on (x, y). */
const Jar = ({ x, y, s = 1, color, turn = 0 }: { x: number; y: number; s?: number; color: string; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} stroke={palette.ink} strokeWidth={7} strokeLinejoin="round">
    <rect x={-50} y={-50} width={100} height={115} rx={16} fill={color} />
    <rect x={-56} y={-76} width={112} height={28} rx={6} fill={PAPER} />
    <rect x={-32} y={-18} width={64} height={48} rx={5} fill={PAPER} strokeWidth={5} />
  </g>
);

const Cup = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={palette.ink} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M46 -20 Q86 -14 40 22" /><path d="M-50 -34 H50 Q48 40 0 40 Q-48 40 -50 -34 Z" fill={PAPER} />
      {[-18, 18].map((a) => <path key={a} d={`M${a} -52 q${Math.sin(f / 8 + a) * 14} -18 0 -36`} strokeWidth={5} />)}
    </g>
  );
};

const Spoon = ({ x, y, turn, color, flip = 1 }: { x: number; y: number; turn: number; color?: string; flip?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip} 1)`} stroke={palette.ink} strokeWidth={7} strokeLinecap="round">
    <path d="M22 0 H120" /><ellipse rx={27} ry={16} fill={PAPER} />
    {color && <path d="M-22 -4 Q-14 -28 0 -24 Q16 -28 22 -4 Z" fill={color} strokeWidth={5} strokeLinejoin="round" />}
  </g>
);

const Text = ({ x, y, size, p, color = palette.ink, weight = 800, align = "left", children }: {
  x: number; y: number; size: number; p: number; color?: string; weight?: 500 | 800; align?: "left" | "center" | "right"; children: ReactNode;
}) => {
  const style: CSSProperties = {
    position: "absolute", left: x, top: y, fontSize: size, fontWeight: weight, color, lineHeight: 1, whiteSpace: "nowrap",
    letterSpacing: size > 90 ? "-0.03em" : 0, opacity: p, fontVariantNumeric: "tabular-nums",
    transform: `translate(${{ left: "0", center: "-50%", right: "-100%" }[align]}, ${(1 - p) * 24}px)`,
  };
  return <div style={style}>{children}</div>;
};

const Bubble = ({ x, y, w, h, tail }: { x: number; y: number; w: number; h: number; tail: P }) => (
  <g stroke={palette.ink} strokeWidth={8} strokeLinejoin="round" fill={PAPER}>
    <rect x={x} y={y} width={w} height={h} rx={60} />
    <path d={`M${tail[0] - 50} ${y + h - 4} L${tail[0]} ${tail[1]} L${tail[0] + 20} ${y + h - 4}`} />
    <path d={`M${tail[0] - 44} ${y + h - 6} H${tail[0] + 14}`} stroke={PAPER} strokeWidth={12} />
  </g>
);

const Floor = ({ y }: { y: number }) => <path d={`M0 ${y} H1080`} stroke={palette.muted} strokeWidth={6} />;

/** The shopper talks about the red jam and eats the orange one. */
const Mouthful = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const eat = p(cue("wrong") - 16, 14), hit = p(cue("wrong"), 9);
  const sx = mix(640, 482, eat), sy = mix(1000, 836, eat) + Math.sin(f / 7) * 6 * (1 - eat);
  return (
    <>
      <Canvas>
        <Floor y={1270} />
        <Bubble x={120} y={225} w={840} h={420} tail={[470, 745]} />
        <g transform={`rotate(${Math.sin(f / 9) * 4} 330 440)`}><Jar x={330} y={440} s={2} color={palette.accent} /></g>
        <Person id="eater" x={430} y={1270} h={540} mouth={eat > 0.8 ? "smile" : "talk"} tilt={Math.sin(f / 10) * 4 * (1 - eat)}
          l={[330, 1080 + Math.sin(f / 5) * 18]} r={[sx + 108, sy + 42]} />
        <Spoon x={sx} y={sy} turn={20} color={ORANGE} />
        {hit > 0 && <path d="M745 800 Q650 760 530 806 M568 772 L528 807 L578 824" pathLength={1} strokeDasharray={`${hit} 2`} fill="none" stroke={palette.ink} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />}
      </Canvas>
      <Text x={490} y={335} size={76} p={p(-14)}>“I picked</Text>
      <Text x={490} y={420} size={76} p={p(cue("picked") - 4)}>this one</Text>
      <Text x={490} y={505} size={76} p={p(cue("favorite") - 4)} color={palette.accent}>because…”</Text>
      <Text x={755} y={775} size={52} p={hit}>wrong jam</Text>
    </>
  );
};

/** A stall between the shelves, with shoppers walking up to it. */
const Stall = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const count = Math.round(interpolate(f, [cue("180") - 8, cue("compared") + 4], [1, 180], clamp));
  const pick = p(cue("picked") - 4, 14), teas = p(cue("teas,") - 6, 12);
  const come = smooth(interpolate(f, [0, cue("supermarket")], [0, 1], clamp));
  const q = [0, 1, 2].map((i) => mix(-60 - i * 130, 385 - i * 125, come));
  return (
    <>
      <Canvas>
        <g stroke={palette.muted} strokeWidth={5} fill="none">
          {[610, 730].map((y) => <path key={y} d={`M70 ${y} H1010`} />)}
          {Array.from({ length: 22 }, (_, i) => {
            const k = i % 11, y = i < 11 ? 610 : 730, h = 45 + random(`b${i}`) * 35;
            return <rect key={i} x={92 + k * 84} y={y - h} width={46} height={h} rx={5} />;
          })}
        </g>
        <Floor y={1250} />
        <Person id="host" x={835} y={1250} h={430} dir={-1} head={palette.ink} l={[755, 1050]} />
        {q.map((x, i) => <Person key={i} id={`q${i}`} x={x} y={1250} h={390 - i * 14} walk={come > 0.01 && come < 0.99 ? 1 : 0}
          mouth={i === 0 && pick > 0.5 ? "smile" : "flat"} r={i === 0 && come > 0.95 ? [mix(470, 507, pick), mix(1080, 992, pick)] : undefined} />)}
        <path d="M480 1070 H960 V1250 H480 Z" fill={PAPER} stroke={palette.ink} strokeWidth={8} strokeLinejoin="round" />
        <path d="M480 1070 H960 V1112 H480 Z" fill={palette.accent} stroke={palette.ink} strokeWidth={8} strokeLinejoin="round" />
        <g transform={`translate(0 ${-Math.sin(pick * Math.PI) * 40})`}><Jar x={560} y={1010} s={0.85} color={palette.accent} /></g>
        <Jar x={675} y={1010} s={0.85} color={ORANGE} />
        {teas > 0 && <g opacity={teas}><Cup x={900} y={1035} s={0.8} /></g>}
      </Canvas>
      <Text x={70} y={215} size={66} p={p(-14)} weight={500}>A supermarket in Sweden</Text>
      <Text x={66} y={305} size={190} p={p(cue("180") - 8, 8)} color={palette.accent}>{count}</Text>
      <Text x={450} y={410} size={66} p={p(cue("shoppers") - 4)}>shoppers</Text>
    </>
  );
};

/** The jar cut open: two lids, a wall in the middle, and a flip. */
const TrickJar = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const cut = p(cue("jar") + 2, 18), wall = p(cue("different") - 6, 12), ends = p(cue("two") - 4, 12);
  const t = smooth(interpolate(f, [cue("flip,") - 6, cue("flip,") + 20], [0, 1], clamp));
  const dip = smooth(interpolate(f, [cue("second") - 6, cue("second") + 12], [0, 1], clamp));
  const lift = smooth(interpolate(f, [cue("came"), cue("came") + 20], [0, 1], clamp));
  const cy = 770, inJar = lift < 0.3;
  const sx = mix(mix(850, 650, dip), 921, lift);
  const sy = mix(mix(860, 570, dip) - Math.sin(dip * Math.PI) * 330, 926, lift) - Math.sin(lift * Math.PI) * 330;
  const flip = mix(1, -1, lift), turn = mix(-38, -30, lift) * Math.PI / 180;
  const grip: P = [sx + Math.cos(turn) * 105 * flip, sy + Math.sin(turn) * 105 * flip];
  const spoon = <Spoon x={sx} y={sy} turn={turn * 180 / Math.PI} flip={flip} color={dip >= 1 ? ORANGE : undefined} />;
  const lidOff = p(cue("flip,") + 20, 10);
  const end = (up: boolean, color: string) => (
    <g transform={up ? undefined : "rotate(180)"}>
      <path d="M-170 0 V-215 Q-170 -255 -130 -255 H130 Q170 -255 170 -215 V0 Z" fill={color} />
      <path d="M-170 0 V-215 Q-170 -255 -130 -255 H130 Q170 -255 170 -215 V0" fill="none" stroke={palette.ink} strokeWidth={11} strokeLinejoin="round" />
    </g>
  );
  const lid = (up: boolean, off: number, tint: number) => <g transform={up ? undefined : "rotate(180)"}><g transform={`translate(${off * 330} ${off * 40}) rotate(${off * 40})`} opacity={1 - off}>
    <rect x={-182} y={-318} width={364} height={66} rx={14} fill={PAPER} stroke={palette.ink} strokeWidth={11} /><path d={`M-150 -285 H${-150 + 300 * tint}`} stroke={palette.muted} strokeWidth={6} /></g></g>;
  return (
    <>
      <Canvas>
        <Floor y={1270} />
        {dip > 0 && inJar && spoon}
        <g transform={`translate(540 ${cy + Math.sin(f / 13) * 5}) rotate(${t * 180})`}>
          {end(true, palette.accent)}
          {end(false, cut > 0.5 ? ORANGE : palette.accent)}
          {cut < 1 && <g opacity={1 - cut}><rect x={-105} y={-95} width={210} height={190} rx={14} fill={PAPER} stroke={palette.ink} strokeWidth={9} /></g>}
          <path d={`M${-170 * wall} 0 H${170 * wall}`} stroke={palette.ink} strokeWidth={20} opacity={wall} />
          {lid(true, 0, 1)}
          {lid(false, lidOff, 1)}
        </g>
        {ends > 0 && t === 0 && <g opacity={ends} stroke={palette.ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M540 395 V438 M518 416 L540 439 L562 416" /><path d="M540 1155 V1110 M518 1132 L540 1109 L562 1132" />
        </g>}
        <Person id="host2" x={118} y={1270} h={420} head={palette.ink} r={[356, mix(1080, 1040, Math.sin(t * Math.PI))]} />
        <Person id="taster" x={960} y={1270} h={420} dir={-1} r={[1008, 1090]} l={dip > 0 ? [mix(905, grip[0], Math.min(1, dip * 3)), mix(1090, grip[1], Math.min(1, dip * 3))] : [905, 1090]} />
        {!inJar && spoon}
      </Canvas>
      <Text x={540} y={325} size={60} align="center" p={ends * (t > 0 ? 0 : 1)}>end 1</Text>
      <Text x={540} y={1165} size={60} align="center" p={ends * (t > 0 ? 0 : 1)}>end 2</Text>
      <Text x={70} y={215} size={84} p={p(-14) * Math.max(0, 1 - lift * 2.5)}>The trick jar</Text>
      <Text x={70} y={215} size={84} p={Math.max(0, lift * 2.5 - 1.5)}>The rejected jam</Text>
    </>
  );
};

/** Three tasters, one notices. Then the most different pair. */
const Caught = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const see = p(cue("one") - 2, 10), pair = p(cue("cinnamon") - 14, 16), trade = smooth(interpolate(f, [cue("traded") - 4, cue("traded") + 20], [0, 1], clamp));
  const half = p(cue("half") - 14, 20);
  const xs = [220, 540, 860];
  return (
    <>
      <Canvas>
        <g transform={`translate(0 ${-pair * 0})`}>
          <path d="M70 830 H1010" stroke={palette.muted} strokeWidth={6} />
          {xs.map((x, i) => {
            const c = i === 1 ? see : 0, bite = Math.sin(f / 9 + i * 2) * 8;
            return (
              <g key={i} transform={`translate(0 ${-Math.sin(c * Math.PI) * 26})`}>
                <Person id={`t${i}`} x={x} y={830} h={330} mouth={c > 0.5 ? "oh" : "smile"} head={c > 0.5 ? palette.accent : PAPER} l={c > 0.5 ? [x - 95, 555] : undefined}
                  r={[x + 122, c > 0.5 ? 740 : 607 + bite]} />
                <Spoon x={x + 34} y={c > 0.5 ? 693 : 562 + bite} turn={28} color={ORANGE} />
              </g>
            );
          })}
        </g>
        {pair > 0 && <g opacity={pair}>
          <g transform={`translate(${mix(250, 830, trade)} ${1000 - Math.sin(trade * Math.PI) * 60})`} stroke={palette.ink} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round">
            <path d="M0 -42 C-30 -72 -88 -56 -82 0 C-78 52 -36 76 0 58 C36 76 78 52 82 0 C88 -56 30 -72 0 -42 Z" fill={palette.accent} /><path d="M0 -44 Q2 -72 20 -86" fill="none" />
          </g>
          <g transform={`translate(${mix(830, 250, trade)} ${1000 + Math.sin(trade * Math.PI) * 60}) rotate(${trade * 180})`} stroke={palette.ink} strokeWidth={8}>
            <circle r={78} fill={ORANGE} /><circle r={60} fill={PAPER} strokeWidth={4} />
            {Array.from({ length: 8 }, (_, i) => <path key={i} d="M0 -8 L-17 -50 Q0 -58 17 -50 Z" transform={`rotate(${i * 45})`} fill={ORANGE} stroke="none" />)}
          </g>
          <path d="M455 985 H625 M598 962 L626 985 L598 1008 M625 1030 H455 M482 1007 L454 1030 L482 1053" stroke={palette.ink} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>}
        {half > 0 && <g opacity={Math.min(1, half * 2)}>
          <rect x={90} y={1190} width={900} height={76} rx={12} fill={PAPER} stroke={palette.ink} strokeWidth={8} />
          <rect x={94} y={1194} width={446 * half} height={68} rx={8} fill={palette.ink} />
        </g>}
      </Canvas>
      <Text x={70} y={215} size={150} p={p(cue("one") - 6, 9)} color={palette.accent}>1 in 3</Text>
      <Text x={74} y={375} size={62} p={p(cue("swap") - 5)}>jam swaps caught</Text>
      <Text x={625} y={465} size={120} p={see} align="center" color={palette.accent}>!</Text>
      <Text x={250} y={1100} size={46} align="center" p={pair * Math.max(0, 1 - half * 2)}>{trade > 0.5 ? "grapefruit" : "cinnamon apple"}</Text>
      <Text x={830} y={1100} size={46} align="center" p={pair * Math.max(0, 1 - half * 2)}>{trade > 0.5 ? "cinnamon apple" : "grapefruit"}</Text>
      <Text x={90} y={1115} size={56} p={Math.max(0, half * 2 - 1)}>at least half missed</Text>
    </>
  );
};

const Face = ({ hair, x, y, s, turn = 0, back = false, flat = 1 }: { hair: 0 | 1; x: number; y: number; s: number; turn?: number; back?: boolean; flat?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s * flat} ${s})`} stroke={palette.ink} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none">
    <rect x={-95} y={-125} width={190} height={250} rx={10} fill={back ? palette.muted : PAPER} />
    {!back && <>
      {hair ? <path d="M-62 70 Q-86 -92 0 -92 Q86 -92 62 70 Z" fill={palette.ink} /> : <path d="M-58 -10 C-90 -50 -60 -80 -48 -76 C-40 -108 0 -106 6 -94 C40 -108 66 -80 58 -60 C84 -40 66 -10 58 -4 Z" fill={ORANGE} />}
      <ellipse cy={-8} rx={48} ry={58} fill={PAPER} />
      <circle cx={-18} cy={-14} r={5} fill={palette.ink} stroke="none" /><circle cx={18} cy={-14} r={5} fill={palette.ink} stroke="none" />
      <path d={hair ? "M-14 20 H14" : "M-18 14 Q0 34 18 14"} strokeWidth={6} />
      <path d="M-66 122 Q-60 66 0 66 Q60 66 66 122" fill={hair ? palette.accent : palette.muted} />
    </>}
  </g>
);

/** Every square is one swap in a hundred. */
const Hundred = ({ x, y, n, p, pre }: { x: number; y: number; n: number; p: number; pre: number }) => (
  <g>
    {Array.from({ length: 100 }, (_, i) => {
      const on = i < n * p, s = Math.max(0, Math.min(1, pre * 2.5 - (i / 100) * 1.5));
      return <rect key={i} x={x + (i % 10) * 40} y={y + Math.floor(i / 10) * 37.5} width={32} height={30} rx={5} opacity={s} fill={on ? palette.accent : PAPER} stroke={on ? palette.accent : palette.muted} strokeWidth={4} />;
    })}
  </g>
);

const Faces = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const flash = p(cue("photos"), 10), sw = interpolate(f, [cue("faces.") - 4, cue("120") - 8], [0, 1], clamp);
  const shown = Math.cos(sw * Math.PI * 2);
  const g1 = p(cue("120") - 6, 22), n1 = p(cue("13") - 2, 22), g2 = p(cue("Singapore") - 6, 22), n2 = p(cue("17") - 2, 18);
  const hold = Math.sin(f / 10) * 3;
  return (
    <>
      <Canvas>
        <Face hair={sw > 0.25 && sw < 2 ? 1 : 0} back={sw > 0.25 && sw < 0.75} flat={Math.max(0.04, Math.abs(shown))} x={mix(290, 400, g1)} y={mix(720, 370, g1)} s={mix(1.95, 1.15, g1) + Math.sin(flash * Math.PI) * 0.08} turn={-5 + hold} />
        <Face hair={sw > 0.25 ? 0 : 1} back={sw > 0.25 && sw < 0.75} flat={Math.max(0.04, Math.abs(shown))} x={mix(790, 690, g1)} y={mix(720, 370, g1)} s={mix(1.95, 1.15, g1) + Math.sin(flash * Math.PI) * 0.08} turn={5 - hold} />
        <Hundred x={92} y={840} n={13} p={n1} pre={g1} />
        <Hundred x={594} y={840} n={17} p={n2} pre={g2} />
      </Canvas>
      <Text x={92} y={585} size={48} p={g1} weight={500}>First test, Sweden</Text>
      <Text x={88} y={655} size={150} p={p(cue("13") - 4, 10)} color={palette.accent}>13%</Text>
      <Text x={594} y={585} size={48} p={g2} weight={500}>Repeat, Singapore</Text>
      <Text x={590} y={655} size={150} p={p(cue("17") - 4, 10)} color={palette.accent}>17%</Text>
      <Text x={540} y={1238} size={42} p={p(cue("caught") - 4)} align="center" weight={500}>of swaps caught on the spot</Text>
    </>
  );
};

/** The label says one thing until the jar is turned over. */
const Flip = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const at = cue("Subscribe,") - 14;
  const t = smooth(interpolate(f, [at, at + 20], [0, 1], clamp));
  const push = Math.sin(t * Math.PI), empty = p(cue("never") - 4, 12);
  const after = t > 0.5;
  const cy = 660;
  const shout = p(at + 20, 12);
  return (
    <>
      <Canvas>
        <Floor y={1260} />
        <g transform={`translate(540 ${cy}) rotate(${t * 180 + Math.sin(f / 12) * 1.2}) scale(${1 - 0.29 * push})`} stroke={palette.ink} strokeWidth={11} strokeLinejoin="round">
          <path d="M-350 0 V-270 Q-350 -320 -300 -320 H300 Q350 -320 350 -270 V0 Z" fill={palette.accent} />
          <path d="M-350 0 V270 Q-350 320 -300 320 H300 Q350 320 350 270 V0 Z" fill={ORANGE} />
          <rect x={-365} y={-390} width={730} height={74} rx={14} fill={PAPER} /><rect x={-365} y={316} width={730} height={74} rx={14} fill={PAPER} />
          <rect x={-305} y={-150} width={610} height={300} rx={16} fill={PAPER} />
        </g>
        <Person id="lefty" x={120} y={1260} h={330} l={[70, 1090 - push * 60]} r={[mix(205, 220, push), 1035 - push * 50]} tilt={push * 8} mouth={after ? "smile" : "talk"} />
        <Person id="righty" x={960} y={1260} h={330} dir={-1} r={[1010, 1090 - push * 60]} l={[mix(875, 860, push), 1035 - push * 50]} tilt={-push * 8} mouth={after ? "smile" : empty > 0.5 ? "oh" : "flat"} />
        {[-1, 0, 1].map((k) => shout > 0 && <path key={k} d={`M${540 + k * 90} ${1130 + Math.abs(k) * 14 + Math.sin(f / 5 + k) * 5} v${46 * shout}`} transform={`rotate(${-k * 25} ${540 + k * 90} 1130)`} stroke={palette.accent} strokeWidth={12} strokeLinecap="round" />)}
      </Canvas>
      <div style={{ opacity: Math.max(0, 1 - t * 5) }}>
        <Text x={540} y={555} size={76} align="center" p={p(-14)}>a good reason</Text>
        <Text x={540} y={668} size={76} align="center" p={p(cue("proof") - 6)} color={palette.accent}>≠ a real choice</Text>
      </div>
      <Text x={540} y={600} size={112} align="center" p={p(at + 14, 9)} color={palette.accent}>Subscribe</Text>
    </>
  );
};

export const scenes = [Mouthful, Stall, TrickJar, Caught, Faces, Flip];
