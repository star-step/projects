import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";
import { Bosun, Ila, Sheet } from "../../cast";

const INK = "#160D0A";
const GLOW = "#FFC766";
const PALE = "#FFF0C8";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Slow and never quite regular: a puppet held in a hand. */
const useTremor = (seed: number, size = 4) => {
  const f = useCurrentFrame();
  return size * (Math.sin(f / 11 + seed) * 0.6 + Math.sin(f / 6.3 + seed * 2.7) * 0.4);
};

/** The torn edge of something missing. */
const torn = (cx: number, cy: number, rx: number, ry: number, seed: string, rough = 0.14) => {
  const points = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2, k = 1 - random(`${seed}${i}`) * rough;
    return `${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
};

const Missing = ({ id, holes, children }: { id: string; holes: string[]; children: ReactNode }) => (
  <>
    <mask id={id} maskUnits="userSpaceOnUse" x={-1000} y={-1500} width={3000} height={4000}>
      <rect x={-1000} y={-1500} width={3000} height={4000} fill="#fff" />
      {holes.map((d, i) => <path key={i} d={d} fill="#000" />)}
    </mask>
    <g mask={`url(#${id})`}>{children}</g>
  </>
);

/** The cloth when no lamp is burning. */
const Dark = ({ amount }: { amount: number }) => <rect width={1080} height={1920} fill="#1C0A06" opacity={amount} />;

const Weave = () => (
  <>
    <defs>
      <pattern id="weave" width={9} height={9} patternUnits="userSpaceOnUse">
        <path d="M0 0H9M0 0V9" stroke="#5A2412" strokeWidth={1.6} opacity={0.22} />
      </pattern>
    </defs>
    <rect width={1080} height={1920} fill="url(#weave)" />
  </>
);

const swell = (y: number, length: number, height: number, shift: number) => {
  let d = `M${-length * 2 + (((shift % length) + length) % length)} ${y}`;
  for (let i = 0; i < 1500 / length + 3; i++) d += ` q${length / 4} ${-height} ${length / 2} 0 t${length / 2} 0`;
  return `${d} V1920 H-900 Z`;
};
const BackSea = ({ y }: { y: number }) => {
  const f = useCurrentFrame();
  return <><path d={swell(y, 420, 46, f * 0.7)} fill="#A34F22" /><path d={swell(y + 70, 340, 40, -f)} fill="#6B2C15" /></>;
};
const FrontSea = ({ y = 1270 }: { y?: number }) => {
  const f = useCurrentFrame();
  return (
    <>
      <path d={swell(y, 460, 40, f * 1.5)} fill="#31140C" />
      <path d={swell(y + 50, 380, 26, -f * 1.9)} fill={INK} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path key={i} d={`M${((random(`g${i}`) * 1250 + f) % 1250) - 120} ${1580 + (i % 4) * 80} q60 -26 120 0 q-60 -10 -120 0`} fill="#A34F22" opacity={0.5} />
      ))}
    </>
  );
};

/** The whole boat, waterline at y = 0, about 960 wide, deck at y = -70. */
const Hull = () => (
  <g>
    <path d="M-490 -150 Q-440 -78 -300 -70 H300 Q430 -80 500 -170 Q470 30 340 90 H-330 Q-460 40 -490 -150 Z" fill={INK} />
    <g fill="none" stroke={GLOW} strokeWidth={6} strokeLinecap="round">
      <path d="M-440 -70 Q-380 -36 -290 -32 H300 Q400 -40 456 -84" />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${-275 + i * 55} -8 q18 -14 36 0 q-18 14 -36 0`} strokeWidth={4} />)}
    </g>
  </g>
);

const FINGERS = [
  { x: 372, top: 590, base: 850, w: 74, tilt: -14 },
  { x: 474, top: 470, base: 820, w: 80, tilt: -5 },
  { x: 582, top: 440, base: 815, w: 82, tilt: 3 },
  { x: 686, top: 500, base: 830, w: 76, tilt: 11 },
];

/** Maren's name board: five places for letters. `shown` counts the letters that are there. */
const NameBoard = ({ y, shown, blank = 1 }: { y: number; shown: (i: number) => number; blank?: number }) => (
  <g transform={`translate(540 ${y})`}>
    <path d="M-370 -78 L-350 -92 H345 L372 -70 L360 78 L338 92 H-352 L-374 70 Z" fill={INK} />
    <path d="M-348 -70 H346 L340 70 H-350 Z" fill="none" stroke={GLOW} strokeWidth={4} />
    {[..."MAREN"].map((letter, i) => (
      <g key={i} transform={`translate(${-260 + i * 130} 0)`}>
        <path d="M-40 50 H40" stroke={GLOW} strokeWidth={6} strokeDasharray="14 11" opacity={blank * (1 - shown(i))} />
        <text y={42} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={118} fill={palette.accent}
          opacity={shown(i)} transform={`scale(${0.6 + 0.4 * shown(i)})`}>{letter}</text>
      </g>
    ))}
  </g>
);

const Vanishing = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const starts = [2, cue("vanishing"), cue("one"), cue("finger")];
  const sway = useTremor(1, 7), turn = useTremor(4, 1.6);
  const thumb = p(cue("time"), 26);
  // Each finger goes from the tip down; the thumb is last.
  const holes = [
    ...FINGERS.map((g, i) => {
      const t = p(starts[i], 24);
      return t > 0 ? torn(g.x + g.tilt * 1.5, lerp(g.top - 270, g.base - 262, t), 92 - 32 * t, 250, `h${i}`, 0.05) : "";
    }),
    thumb > 0 ? torn(535, lerp(420, 605, thumb), 330, 215, "all", 0.05) : "",
    thumb > 0 ? torn(lerp(965, 850, thumb), lerp(690, 780, thumb), 105, 150, "th", 0.05) : "",
  ].filter(Boolean);
  const board = p(cue("sea") - 8, 20);
  return (
    <Canvas>
      <Sheet x={540} y={680} />
      <circle cx={540} cy={690} r={390} fill={PALE} opacity={0.5} />
      <circle cx={540} cy={690} r={425} fill="none" stroke={PALE} strokeWidth={5} opacity={0.5} />
      <Weave />
      <BackSea y={1120} />
      <g transform={`translate(0 ${sway}) rotate(${turn} 540 1200)`}>
        <Missing id="hand" holes={holes}>
          <g stroke={INK} strokeLinecap="round" strokeLinejoin="round" fill={INK}>
            {FINGERS.map((g, i) => <path key={i} d={`M${g.x + g.tilt * 2.4} ${g.top} L${g.x + g.tilt} ${(g.top + g.base) / 2} L${g.x + 14} ${g.base + 40}`} strokeWidth={g.w} fill="none" />)}
            <path d="M700 1010 Q790 930 860 760" strokeWidth={78} fill="none" />
            <path d="M345 830 Q540 760 730 830 Q745 960 690 1060 L660 1180 H430 L395 1060 Q335 950 345 830 Z" stroke="none" />
            <path d="M395 1110 Q540 1070 700 1110 L760 1420 H330 Z" stroke="none" />
          </g>
          <g fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round">
            <path d="M400 900 Q520 860 660 890 M420 960 Q540 910 640 980 M620 870 Q520 940 530 1050" />
            {FINGERS.map((g, i) => <path key={i} d={`M${g.x + g.tilt - 22} ${(g.top + g.base) / 2} q22 10 44 0`} />)}
            <path d="M396 1150 Q540 1110 706 1150" strokeWidth={8} />
          </g>
        </Missing>
      </g>
      <g transform={`translate(0 ${sway}) rotate(${turn} 540 1200)`} fill="none" stroke={INK} strokeWidth={5} strokeDasharray="15 14" strokeLinecap="round">
        {FINGERS.map((g, i) => {
          const h = g.w / 2, x = g.x + g.tilt * 2.4;
          return <path key={i} opacity={0.75 * p(starts[i] + 10, 14)} d={`M${g.x + g.tilt - h + 6} ${g.base - 40} L${x - h} ${g.top} A${h} ${h} 0 0 1 ${x + h} ${g.top} L${g.x + g.tilt + h - 6} ${g.base - 40}`} />;
        })}
        <path opacity={0.75 * p(cue("time") + 10, 14)} d="M770 860 L823 745 A39 39 0 0 1 897 775 L835 905" />
      </g>
      {holes.length > 0 && FINGERS.map((g, i) => (
        <g key={i} opacity={p(starts[i] + 14, 12)}>
          {[0, 1, 2].map((k) => <circle key={k} cx={g.x + g.tilt * 3 + Math.sin(f / 13 + k * 2 + i) * 22} cy={g.top + 40 + k * 75 - ((f * 0.8) % 60)} r={6 - k} fill={INK} opacity={0.7} />)}
        </g>
      ))}
      <FrontSea y={1290} />
      <g transform={`translate(${(board - 1) * 1000} 0) rotate(${useTremor(7, 1.4)} 540 1180)`}>
        <NameBoard y={1180} shown={() => 0} />
        {/* Her name, already too worn to read, washing away. */}
        {[0, 1, 2, 3, 4].map((i) => {
          const gone = p(cue("forgotten") - 2 + i * 4, 14);
          return <path key={i} transform={`translate(${280 + i * 130} ${1168 + gone * 26})`} opacity={1 - gone} fill="none" stroke={palette.accent} strokeWidth={13} strokeLinecap="round" strokeDasharray="26 17"
            d={["M-28 20 L-8 -26 M14 30 L26 2", "M-24 -28 H8 M-14 6 L20 22", "M-26 26 L-10 0 M10 -30 V8", "M-22 -12 L6 -28 M-20 30 H22", "M-26 -26 L-6 -4 M8 28 L28 -20"][i]} />;
        })}
      </g>
    </Canvas>
  );
};

/** Maren, 430 tall, facing left. `raise` lifts the near arm. `carved` shows her face and shawl. */
const Maren = ({ raise = 0 }: { raise?: number }) => (
  <g fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-100 0 Q-86 -190 -44 -282 Q0 -306 46 -280 Q92 -180 104 0 Z" stroke="none" />
    <g transform="translate(-2 -345)">
      <circle r={52} stroke="none" /><circle cx={42} cy={-44} r={25} stroke="none" />
      <path d="M-46 -14 L-74 10 L-44 16 Z" stroke="none" />
      <path d="M-40 32 Q-50 44 -34 50 L-10 48 Z" stroke="none" />
      <path d="M-34 -8 q10 -10 20 0 M-32 26 q10 6 18 0 M6 -40 q34 14 38 -4" fill="none" stroke={GLOW} strokeWidth={4} />
    </g>
    <path d="M-62 -250 L0 -190 L64 -250 M-74 -200 L0 -130 L78 -200" stroke={GLOW} strokeWidth={6} fill="none" />
    <path d="M-88 -34 q22 -22 44 0 q22 -22 44 0 q22 -22 44 0 q22 -22 44 0" stroke={GLOW} strokeWidth={5} fill="none" />
    <g transform={`translate(-34 -246) rotate(${raise})`}>
      <path d="M0 0 L-58 46 L-112 14" strokeWidth={28} fill="none" />
      <path d="M-112 14 L-142 2 M-112 14 L-144 18 M-112 14 L-136 32 M-112 14 L-118 -14" strokeWidth={10} fill="none" />
    </g>
  </g>
);

const Dry = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const up = p(cue("raised") - 4, 18);
  const dry = p(cue("dry") - 8, 14);
  const rock = useTremor(2, 1.8), bob = useTremor(5, 8);
  const beam = (1 - p(cue("So") - 6, 14));
  const gutter = f < cue("So") ? 0.75 + 0.25 * Math.sin(f / 2.1) : 0;
  const face = p(cue("But"), 40);
  const holes = [torn(-150, -225, 95, 85, "m1"), torn(0, 0, 130, 60 + 50 * face, "m2"), ...(face > 0 ? [torn(-78, -345, 85 * face, 75 * face, "m3")] : [])];
  return (
    <Canvas>
      <Sheet x={520} y={760} />
      <Dark amount={0.42 * (1 - beam) + 0.16 * dry} />
      <circle cx={250} cy={370} r={82} fill={PALE} opacity={0.75} />
      {[0, 1, 2].map((i) => <path key={i} d={`M${120 + i * 270 + f * (0.3 + i * 0.1)} ${330 + i * 72} h${250 - i * 30} q44 -4 36 -36 q-16 -26 -40 -8`} fill="none" stroke="#7A3618" strokeWidth={13} strokeLinecap="round" />)}
      <Weave />
      <BackSea y={1060} />
      <g transform={`translate(540 ${1230 + bob}) rotate(${rock})`}>
        <Missing id="fade" holes={[]}>
          <g transform="translate(255 -66) scale(1.22)"><Missing id="maren2" holes={holes}><Maren /></Missing></g>
        </Missing>
        <g transform="translate(-230 -66)">
          <Ila x={0} y={0} scale={1.22} arm={lerp(36, -8, up) + useTremor(3, 1.5)} stride={6} glow={gutter * beam} />
        </g>
        <Hull />
      </g>
      {["One", "two", "three"].map((word, i) => {
        const on = p(cue(word) - 2, 8);
        return <text key={word} x={330 + i * 210} y={340 - on * 20 + useTremor(i, 5)} opacity={on * (1 - p(cue("But") - 4, 10))} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={170} fill={palette.accent} stroke={INK} strokeWidth={16} paintOrder="stroke">{i + 1}</text>;
      })}
      {/* Smoke from a wick with nothing to burn. */}
      <g opacity={dry} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round">
        <path d={`M528 640 q${20 + useTremor(1, 12)} -50 0 -100 t0 -100`} opacity={0.8} />
      </g>
      <FrontSea />
    </Canvas>
  );
};

/** Small carved pictures: a house, a bird, a kite, a star. Each about 100 across. */
const MEMORIES = [
  "M-46 46 V-8 L0 -50 L46 -8 V46 H12 V12 H-12 V46 Z",
  "M-54 -6 Q-20 -40 0 -4 Q24 -40 56 -10 Q24 -14 2 26 Q-20 -12 -54 -6 Z",
  "M0 -56 L36 -8 L0 44 L-36 -8 Z M-4 44 L-22 62 L18 58 L4 44 Z",
  "M0 -52 L14 -16 L52 -14 L22 10 L33 48 L0 26 L-33 48 L-22 10 L-52 -14 L-14 -16 Z",
];

const BosunTells = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const second = cue("memories") - 14; // "It burns memories": "it" is also in the first sentence
  const talking = f < cue("said") || f >= second - 2;
  const lean = p(cue("said") - 2, 14) - p(second - 6, 12);
  const lit = p(second, 24);
  const lampY = 650 + useTremor(3, 6);
  return (
    <Canvas>
      <Sheet x={700} y={700} />
      <Dark amount={0.36 - 0.2 * lit} />
      <Weave />
      <BackSea y={1130} />
      <circle cx={850} cy={lampY + 140} r={330} fill="url(#lamp)" opacity={0.25 + lit * 0.75} />
      <Bosun x={330} y={1290} scale={2.4} neck={lerp(6, -8, lean) + useTremor(6, 1.5)} beak={talking ? 8 + 9 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
      <g transform={`translate(850 ${lampY}) rotate(${useTremor(8, 2)} 0 -100)`}>
        <path d="M0 -440 V-60 M0 -60 q-52 10 -52 62 M0 -60 q52 10 52 62" fill="none" stroke={INK} strokeWidth={12} />
        <path d="M-104 2 H104 L126 42 H-126 Z M-130 330 H130 V372 H-130 Z" fill={INK} />
        <path d="M-114 42 V332 M114 42 V332" stroke={INK} strokeWidth={14} />
        <path d="M-60 330 V306 H60 V330 Z M-7 306 V262 H7 V306 Z" fill={INK} />
        {MEMORIES.map((d, i) => {
          const t = p(second - 2 + i * 7, 34);
          const from = [[-330, -330], [-120, -400], [90, -330], [-420, -110]][i];
          const a = Math.min(1, t * 3);
          return (
            <g key={i} transform={`translate(${lerp(from[0], [-52, 48, -48, 50][i], t)} ${lerp(from[1], [110, 120, 210, 215][i], t)}) scale(${lerp(1.25, 0.72, t)}) rotate(${Math.sin(f / 9 + i) * 9})`} opacity={a}>
              <path d={d} fill={i % 2 ? "#B4441A" : INK} stroke={PALE} strokeWidth={5} strokeLinejoin="round" />
            </g>
          );
        })}
      </g>
      <FrontSea y={1300} />
    </Canvas>
  );
};

/** The carving on the coat, in Ila's own units. It is the same on her mother and on her. */
const Carving = ({ on = 1 }: { on?: number }) => (
  <g fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round" opacity={on}>
    <path d="M-72 -92 Q0 -72 72 -92 M-66 -116 q16 -18 33 0 q16 -18 33 0 q16 -18 33 0 q16 -18 33 0" />
    <path d="M0 -258 V-140" strokeDasharray="1 24" strokeWidth={11} />
    <path d="M-44 -190 q14 -22 26 0 q-12 20 -26 0 M18 -190 q14 -22 26 0 q-12 20 -26 0" />
  </g>
);

/** A grown woman in the coat, 480 tall, feet at 0. Her head is bowed to the right. */
const Mother = () => (
  <g fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-24 -90 L-26 0 H6 M20 -90 L22 0 H52" strokeWidth={24} fill="none" />
    <path d="M-34 -292 Q0 -314 34 -292 L84 -78 Q0 -56 -84 -78 Z" />
    <path d="M-46 -302 L0 -270 L46 -302 L30 -322 H-30 Z" />
    <path d="M-10 -310 L4 -360" strokeWidth={30} />
    <ellipse cx={14} cy={-394} rx={42} ry={48} />
    <path d="M50 -398 l18 16 l-20 8 Z" />
    <path d="M-20 -420 Q-74 -380 -56 -300 Q-46 -260 -66 -220 Q-20 -270 -14 -350 Z" />
  </g>
);

const Song = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const open = p(-6, 22);
  const feed = p(cue("fed") - 2, 40);
  const lamp = { x: 609, y: 908 };
  const bubble = 1 - feed;
  const coat = p(cue("coat") - 10, 16);
  const swing = Math.sin(f / 14) * 3;
  const note = (i: number) => {
    const t = ((f + i * 34) % 136) / 136;
    return <g key={i} transform={`translate(${70 + t * 230 + Math.sin(t * 9 + i) * 16} ${-90 - t * 190}) scale(1.35)`} opacity={Math.sin(t * Math.PI) * p(cue("song") - 6, 12)}>
      <ellipse rx={15} ry={11} transform="rotate(-20)" fill={INK} /><path d="M13 -4 V-60 q22 8 20 30" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
    </g>;
  };
  return (
    <Canvas>
      <Sheet x={540} y={620} />
      <Dark amount={0.62 - 0.12 * feed} />
      <Weave />
      <circle cx={lamp.x} cy={lamp.y} r={260 * feed} fill="url(#lamp)" />
      <Ila x={330} y={1300} scale={1.25} arm={26 + useTremor(2, 1)} stride={4} glow={feed} />
      <g transform={`translate(${lerp(540, lamp.x, feed)} ${lerp(490, lamp.y, feed)}) scale(${open * bubble}) rotate(${feed * 40})`}>
        <path d={torn(0, 0, 440, 305, "mem")} fill="#FFE3A0" />
        <path d={torn(0, 0, 410, 280, "mem2")} fill="#FFF0C8" />
        <clipPath id="mem"><path d={torn(0, 0, 440, 305, "mem")} /></clipPath>
        <g clipPath="url(#mem)">
          <path d="M-460 226 Q0 196 460 226 V400 H-460 Z" fill="#A34F22" />
          <g transform={`translate(-70 236) rotate(${swing}) scale(1.02)`}>
            <Mother />
            <Carving on={coat} />
            {/* The small child she is singing to, held against the coat. */}
            <g fill={INK} stroke={PALE} strokeWidth={5} strokeLinejoin="round">
              <path d="M30 -150 Q36 -262 84 -266 Q134 -250 126 -150 Q80 -128 30 -150 Z" />
              <circle cx={82} cy={-288} r={33} />
              <path d="M108 -300 Q142 -290 140 -250" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
            </g>
            <path d="M-20 -262 Q-4 -176 112 -178" fill="none" stroke={PALE} strokeWidth={40} strokeLinecap="round" />
            <path d="M-20 -262 Q-4 -176 112 -178" fill="none" stroke={INK} strokeWidth={30} strokeLinecap="round" />
          </g>
          {[0, 1, 2, 3].map(note)}
        </g>
      </g>
      <FrontSea y={1300} />
    </Canvas>
  );
};

const Gold = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const flare = p(cue("roared") - 5, 16);
  const hands = p(cue("hands") - 6, 20), face = p(cue("face") - 6, 20);
  const body = p(cue("Back"), 30);
  const flick = 1 + 0.05 * Math.sin(f / 2.3);
  const lamp = { x: 245, y: 640 };
  const holes = [
    ...(hands < 1 ? [torn(-150, -225, 110 * (1 - hands), 95 * (1 - hands), "m1")] : []),
    ...(body < 1 ? [torn(0, -10, 150 * (1 - body), 110 * (1 - body), "m2")] : []),
    ...(face < 1 ? [torn(-10, -355, 110 * (1 - face), 100 * (1 - face), "m3")] : []),
  ];
  return (
    <Canvas>
      <Sheet x={lerp(540, 330, flare)} y={680} />
      <Dark amount={0.5 * (1 - flare)} />
      <g transform={`translate(${lamp.x} ${lamp.y}) rotate(${f * 0.35})`} opacity={flare}>
        {Array.from({ length: 14 }, (_, i) => <path key={i} transform={`rotate(${(i * 360) / 14})`} d={`M0 -190 L${-46} ${-1500 * flare} H46 Z`} fill={PALE} opacity={0.3} />)}
      </g>
      <circle cx={lamp.x} cy={lamp.y} r={430 * flare * flick} fill="url(#lamp)" />
      <Weave />
      <g transform={`translate(${lamp.x} ${lamp.y})`}>
        <path d="M0 -150 V-520" stroke={INK} strokeWidth={12} />
        <path transform={`translate(0 106) scale(${(0.3 + 0.7 * flare) * flick} ${(0.2 + 0.8 * flare) * (1 + 0.09 * Math.sin(f / 1.7))})`} d="M0 0 C-96 -40 -62 -130 -18 -176 C-14 -140 4 -136 14 -216 C70 -150 96 -50 0 0 Z" fill="#FFF7DA" stroke="#D9731F" strokeWidth={9} strokeLinejoin="round" />
        <path d="M-100 -124 H100 L70 -160 H-70 Z M-122 110 H122 V146 H-122 Z" fill={INK} />
        <path d="M-108 -124 V110 M108 -124 V110" stroke={INK} strokeWidth={13} />
      </g>
      <g transform={`translate(${740 + useTremor(3, 5)} 1030) rotate(${useTremor(5, 1.2)}) scale(1.72)`}>
        <Missing id="maren5" holes={holes}><Maren raise={lerp(-8, 14, hands) + useTremor(1, 3)} /></Missing>
        {/* Where she is still missing. */}
        <g fill="none" stroke={INK} strokeWidth={3.5} strokeDasharray="10 9" strokeLinecap="round">
          <path opacity={1 - face} d="M-44 -300 Q-60 -330 -52 -350 L-76 -336 L-54 -362 Q-40 -398 -6 -398 Q20 -420 50 -408 Q72 -380 48 -362 Q56 -326 34 -296" />
          <path opacity={1 - hands} d="M-46 -262 L-92 -216 L-140 -246 M-34 -214 L-90 -180 L-158 -222 M-140 -246 q-22 0 -18 24" />
          <path opacity={1 - body} d="M-88 -100 L-100 0 M92 -100 L104 0" />
        </g>
      </g>
      <BackSea y={1040} />
      <FrontSea y={1300} />
      <g transform={`rotate(${useTremor(7, 1)} 540 1160)`}>
        <NameBoard y={1165} shown={(i) => p(cue("name") - 4 + i * 4, 9)} />
      </g>
    </Canvas>
  );
};

const WhatIs = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const speaking = (f < cue("said")) || (f >= cue("was") - 2 && f < cue("Ila") - 8);
  const show = p(cue("coat") - 10, 20);
  const ghost = p(cue("What") - 4, 34);
  const ask = p(cue("Subscribe") - 6, 16);
  const step = p(cue("Ila") - 6, 24);
  const breath = useTremor(4, 3);
  const at = { x: lerp(330, 400, step), y: 1262 };
  return (
    <Canvas>
      <Sheet x={440} y={760} />
      <Weave />
      <BackSea y={1120} />
      {/* The one who wore it: only an empty place in the cloth, and a few stitches. */}
      <g transform={`translate(${at.x - 20} 1290) scale(${1.84 + breath * 0.004})`} opacity={ghost}>
        <g fill={PALE} stroke={PALE} strokeWidth={26} strokeLinejoin="round" opacity={0.8}>
          <path d="M-34 -292 Q0 -314 34 -292 L104 -78 Q0 -56 -104 -78 Z M-10 -290 L-10 -360 L24 -360 L24 -290 Z" />
          <ellipse cx={10} cy={-382} rx={44} ry={50} />
        </g>
        <path d="M-116 -64 L-46 -304 Q-34 -316 -28 -330 Q-62 -384 -32 -424 Q8 -462 50 -424 Q80 -380 46 -330 Q46 -314 52 -304 L118 -64" fill="none" stroke={INK} strokeWidth={4} strokeDasharray="13 11" strokeDashoffset={-f * 0.5} strokeLinecap="round" />
      </g>
      <g transform={`rotate(${useTremor(2, 0.6)} ${at.x} ${at.y})`}>
        <Ila x={at.x} y={at.y} scale={1.62} arm={14 + useTremor(3, 1.2)} stride={step < 1 ? Math.sin(f / 4) * 14 * (1 - step) + 4 : 4} />
        <g transform={`translate(${at.x} ${at.y}) scale(1.62)`}><Carving on={show * (0.85 + 0.15 * Math.sin(f / 6))} /></g>
      </g>
      <Bosun x={905} y={1262} scale={1.12} flip neck={(speaking ? 4 : 14 * step) + useTremor(6, 1.5)} beak={speaking ? 9 + 9 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
      <path d="M-20 1254 H1100 V1420 H-20 Z" fill={INK} />
      <path d="M-20 1276 H1100" stroke={GLOW} strokeWidth={5} strokeDasharray="70 16" />
      <FrontSea y={1318} />
      <g transform={`translate(0 ${(ask - 1) * 460 + useTremor(5, 4) * ask})`}>
        <path d="M250 -200 V230 M830 -200 V230" stroke={INK} strokeWidth={7} />
        <path d="M150 222 h780 l26 26 v120 l-26 26 h-780 l-26 -26 v-120 Z" fill={INK} />
        <path d="M164 238 h752 l22 20 v100 l-22 20 h-752 l-22 -20 v-100 Z" fill="none" stroke={GLOW} strokeWidth={4} />
        <text x={540} y={350} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={128} letterSpacing="-0.02em" fill={palette.accent}>Subscribe</text>
      </g>
    </Canvas>
  );
};

export const scenes = [Vanishing, Dry, BosunTells, Song, Gold, WhatIs];
