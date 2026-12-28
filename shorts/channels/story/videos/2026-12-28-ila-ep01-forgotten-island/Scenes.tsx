import type { ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress, useTiming } from "../../../../src/kit";
import { Bosun, Ila, Sheet } from "../../cast";

const INK = "#160D0A";
const GLOW = "#FFC766";
const HORIZON = 1060;

/** Slow, small and never quite regular: a puppet held in a hand. */
const useTremor = (seed: number, size = 4) => {
  const f = useCurrentFrame();
  return size * (Math.sin(f / 11 + seed) * 0.6 + Math.sin(f / 6.3 + seed * 2.7) * 0.4);
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The ragged edge of something missing. */
const ragged = (cx: number, cy: number, r: number, seed: string, ry = r) => {
  const n = 46;
  const points = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 0.84 + random(`${seed}${i}`) * 0.16;
    return `${(cx + Math.cos(a) * r * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
};

/** Everything inside is drawn, except where `holes` are. */
const Forgotten = ({ id, holes, children }: { id: string; holes: string[]; children: ReactNode }) => (
  <>
    <mask id={id} maskUnits="userSpaceOnUse" x={-600} y={0} width={2400} height={1920}>
      <rect x={-600} width={2400} height={1920} fill="#fff" />
      {holes.map((d, i) => <path key={i} d={d} fill="#000" />)}
    </mask>
    <g mask={`url(#${id})`}>{children}</g>
  </>
);

const wave = (y: number, length: number, height: number, shift: number) => {
  let d = `M${-300 - length + (shift % length)} ${y}`;
  for (let i = 0; i < 1900 / length; i++) d += ` q${length * 0.3} ${-height} ${length * 0.62} ${-height * 0.55} q${length * 0.16} ${height * 0.5} ${length * 0.38} ${height * 0.55}`;
  return `${d} V1920 H-400 Z`;
};

/** Three strips of dyed hide, sliding against each other. */
const FarSea = () => {
  const f = useCurrentFrame();
  return (
    <g>
      <path d={wave(HORIZON + 8, 118, 22, f * 0.5)} fill="#A34F22" />
      <path d={wave(HORIZON + 82, 164, 34, 4000 - f * 0.8)} fill="#6B2C15" />
    </g>
  );
};
const NearSea = () => {
  const f = useCurrentFrame();
  return (
    <g>
      <path d={wave(1262, 216, 44, f * 1.3)} fill="#31140C" />
      <path d={wave(1312, 270, 30, 4000 - f * 1.7)} fill={INK} />
      {Array.from({ length: 12 }, (_, i) => {
        const x = ((random(`s${i}`) * 1300 + f * 0.9) % 1300) - 120;
        return <path key={i} d={`M${x} ${1580 + (i % 4) * 78} q60 -26 120 0 q-60 -10 -120 0`} fill="#A34F22" opacity={0.55} />;
      })}
    </g>
  );
};

/** Moon, carved clouds and the weave of the cloth. */
const Sky = ({ x = 800, y = 380 }: { x?: number; y?: number }) => {
  const f = useCurrentFrame();
  const flicker = 0.05 + 0.04 * Math.sin(f / 5) * Math.sin(f / 3.1);
  const cloud = (cx: number, cy: number, s: number) => (
    <g transform={`translate(${cx} ${cy}) scale(${s})`} fill="none" stroke="#8E3F1B" strokeWidth={13} strokeLinecap="round" opacity={0.75}>
      <path d="M-190 40 H150 q56 -4 50 -48 q-12 -44 -58 -30 q-32 14 -14 40 q18 14 30 -4" />
      <path d="M-120 40 q-50 -56 6 -84 q56 -18 70 30 q-2 34 -34 26" />
      <path d="M-150 72 H60" />
    </g>
  );
  return (
    <>
      <circle cx={x} cy={y} r={92} fill="#FFF0C2" />
      <circle cx={x} cy={y} r={112} fill="none" stroke="#FFF0C2" strokeWidth={4} opacity={0.6} />
      {cloud(240 + f * 0.25, 330, 0.8)}
      {cloud(x + 60 - f * 0.2, y + 110, 0.62)}
      <defs>
        <pattern id="weave" width={9} height={9} patternUnits="userSpaceOnUse">
          <path d="M0 0H9M0 0V9" stroke="#5A2412" strokeWidth={1.6} opacity={0.22} />
        </pattern>
      </defs>
      <rect width={1080} height={1920} fill="url(#weave)" />
      <rect width={1080} height={1920} fill="#FFE2A0" opacity={flicker} />
    </>
  );
};

/** 430 tall, standing on y = 0. `lit` is its light, 0 to 1. */
const Lighthouse = ({ lit = 1 }: { lit?: number }) => (
  <g>
    <g opacity={lit} fill="#FFF3C4">
      <path d="M0 -385 L-330 -470 V-310 Z" opacity={0.42} />
      <path d="M0 -385 L330 -470 V-310 Z" opacity={0.42} />
      <circle cy={-385} r={78} opacity={0.5} />
    </g>
    <g fill={INK}>
      <path d="M-62 0 L-38 -340 H38 L62 0 Z" />
      <path d="M-58 -340 h116 v16 h-116 Z M-34 -410 h68 v72 h-68 Z M-46 -410 L0 -462 L46 -410 Z" />
      <path d="M-3 -490 h6 v40 h-6 Z" />
    </g>
    <rect x={-22} y={-402} width={44} height={52} fill={lit > 0.5 ? "#FFF3C4" : "#4A1E14"} />
    <g fill={GLOW}>
      <path d="M-45 -230 L44 -262 L46 -226 L-48 -192 Z" />
      <path d="M-52 -118 L52 -156 L55 -116 L-55 -78 Z" />
      <path d="M-14 0 v-34 q14 -20 28 0 V0 Z" />
    </g>
  </g>
);

const House = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 0 V${-h} L${-w * 0.12} ${-h} L${w / 2} ${-h - w * 0.55} L${w * 1.12} ${-h} H${w} V0 Z`} fill={INK} />
    <rect x={w * 0.74} y={-h - w * 0.5} width={w * 0.14} height={w * 0.4} fill={INK} />
    <rect x={w * 0.18} y={-h * 0.78} width={w * 0.24} height={h * 0.34} fill={GLOW} />
    <rect x={w * 0.58} y={-h * 0.78} width={w * 0.24} height={h * 0.34} fill={GLOW} />
  </g>
);

const Tree = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-7 10 V-90 h14 V10 Z M0 -190 L50 -112 H26 L62 -58 H-62 L-26 -112 H-50 Z" fill={INK} />
    <path d="M-20 -76 L0 -92 L20 -76 Z M-14 -126 L0 -142 L14 -126 Z" fill={GLOW} />
  </g>
);

/** About 700 wide, standing on y = 0, with its middle at x = 0. */
const Island = () => (
  <g>
    <g transform="translate(-170 -190) scale(0.82)"><Lighthouse /></g>
    <Tree x={-50} y={-168} s={0.9} />
    <House x={5} y={-140} w={92} h={74} />
    <House x={122} y={-104} w={78} h={92} />
    <Tree x={236} y={-84} s={0.8} />
    <House x={262} y={-38} w={58} h={50} />
    <path d="M-360 40 Q-330 -60 -270 -110 Q-230 -200 -160 -196 Q-80 -196 0 -148 Q100 -138 190 -104 Q290 -90 370 40 Z" fill={INK} />
    <g fill={GLOW}>
      <path d="M-290 -30 q60 -80 130 -70 q-70 14 -130 70 Z M-130 -60 q80 -60 170 -30 q-90 -6 -170 30 Z M70 -40 q70 -40 140 -10 q-70 -4 -140 10 Z M-190 -20 q70 -34 140 -8 q-70 -6 -140 8 Z" />
    </g>
  </g>
);

/** The boat and the old woman in it. Waterline at y = 0, bow to the right. `wave` lifts her arm. */
const Boat = ({ wave: angle, reach = 0 }: { wave: number; reach?: number }) => (
  <g stroke={INK} strokeLinecap="round" strokeLinejoin="round" fill={INK}>
    <g transform={`translate(-14 -40) rotate(${reach})`}>
      <path d="M-46 10 Q-52 -92 -8 -120 Q40 -108 46 10 Z" stroke="none" />
      <circle cx={2} cy={-142} r={29} stroke="none" />
      <circle cx={24} cy={-168} r={13} stroke="none" />
      <path d="M-25 -150 l-13 11 l14 5 Z" stroke="none" />
      <path d="M-38 -92 L0 -72 L30 -92 M-40 -60 L0 -40 L38 -60" stroke={GLOW} strokeWidth={5} fill="none" />
      <g transform={`translate(-14 -98) rotate(${angle})`}>
        <path d="M0 0 L-40 -34 L-46 -88" strokeWidth={15} fill="none" />
        <circle cx={-46} cy={-94} r={11} stroke="none" />
      </g>
    </g>
    <path d="M-140 -56 Q0 -26 146 -64 Q124 30 70 38 H-70 Q-122 28 -140 -56 Z" stroke="none" />
    <path d="M-112 -28 Q0 -4 116 -32 M-92 0 Q0 18 94 -4" stroke={GLOW} strokeWidth={5} fill="none" />
  </g>
);

/** A wooden pier whose deck is at y. */
const Pier = ({ from, to, y }: { from: number; to: number; y: number }) => (
  <g fill={INK}>
    <rect x={from} y={y} width={to - from} height={26} />
    {Array.from({ length: Math.floor((to - from) / 110) }, (_, i) => <rect key={i} x={to - 40 - i * 110} y={y} width={20} height={210} />)}
    <path d={`M${to - 30} ${y + 100} L${to - 140} ${y + 24} M${to - 140} ${y + 100} L${to - 250} ${y + 24}`} stroke={INK} strokeWidth={10} />
  </g>
);

/** Where Ila's lamp is, on the canvas. */
const lampAt = (x: number, y: number, scale: number, arm: number) => {
  const a = (arm * Math.PI) / 180;
  return { x: x + scale * (18 + 164 * Math.cos(a) + 132 * Math.sin(a)), y: y + scale * (-268 + 164 * Math.sin(a) - 132 * Math.cos(a)) };
};

/** Blank cloth, with the few strokes that were left behind. */
const Blank = ({ d, marks }: { d: string; marks?: [number, number, number][] }) => (
  <g>
    <path d={d} fill="#FFEFC9" opacity={0.6} />
    {marks?.map(([x, y, w], i) => <path key={i} d={`M${x} ${y} q${w / 2} -12 ${w} 0`} fill="none" stroke="#A34F22" strokeWidth={5} strokeDasharray="16 13" strokeLinecap="round" />)}
  </g>
);
const LEFTOVERS: [number, number, number][] = [[400, 1010, 90], [610, 940, 70], [740, 1030, 110], [560, 1090, 90], [800, 1120, 60]];

const Vanished = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const gone = p(cue("forgot"), 34);
  const walk = p(cue("Only") - 6, 44);
  const holes = gone > 0 ? [
    ragged(690, 800, 480 * gone, "a", 420 * gone), ragged(420, 1000, 230 * gone, "b", 190 * gone), ragged(860, 1010, 220 * gone, "c", 170 * gone),
    ragged(420, 640, 460 * gone, "o", 330 * gone),
  ] : [];
  const hole = ragged(620, 980, 420 * gone, "d", 215 * gone);
  const plaque = p(cue("Only") - 14, 14);
  return (
    <Canvas>
      <Sheet x={620} y={800} />
      <Sky x={850} y={360 } />
      <Blank d={hole} marks={gone > 0.9 ? LEFTOVERS : []} />
      <Forgotten id="s1sea" holes={[hole]}><FarSea /></Forgotten>
      <Forgotten id="s1isle" holes={holes}>
        <g transform={`translate(620 ${HORIZON + useTremor(1)})`}><Island /></g>
      </Forgotten>
      <g transform={`translate(${(walk - 1) * 460} 0)`}>
        <Pier from={-600} to={400} y={1190} />
      </g>
      <Ila x={lerp(-460, 215, walk)} y={1192} scale={1.05} arm={24 + useTremor(3, 2)} stride={walk < 1 ? Math.sin(f / 4) * 24 : 4} glow={0.9} />
      <NearSea />
      {/* The title is a puppet too: a plaque on two rods. */}
      <g transform={`translate(0 ${-plaque * 520 + useTremor(5)})`}>
        <path d="M230 -200 V240 M850 -200 V240" stroke={INK} strokeWidth={7} />
        <path d="M130 236 h820 l26 26 v112 l-26 26 h-820 l-26 -26 v-112 Z" fill={INK} />
        <path d="M144 252 h792 l22 20 v92 l-22 20 h-792 l-22 -20 v-92 Z" fill="none" stroke={GLOW} strokeWidth={4} />
        <text x={540} y={341} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={66} fill={palette.accent}>Ila and the Last Lamp</text>
      </g>
    </Canvas>
  );
};

const Remembered = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const up = p(cue("lifted") - 4, 26);
  const arm = lerp(38, -4, up) + useTremor(2, 1.5);
  const lamp = lampAt(190, 1192, 1.15, arm);
  const beam = p(cue("light") - 4, 26);
  const sweep = p(cue("fell"), 70);
  const spot = { x: lerp(560, 720, sweep), y: lerp(860, 900, sweep) + useTremor(4, 6), r: 235 * beam };
  const a = Math.atan2(spot.y - lamp.y, spot.x - lamp.x);
  const edge = (s: number) => `${spot.x - Math.sin(a) * spot.r * s} ${spot.y + Math.cos(a) * spot.r * s}`;
  const hole = ragged(650, 980, 420, "d", 215);
  return (
    <Canvas>
      <Sheet x={620} y={800} />
      <Sky x={850} y={360} />
      <Blank d={hole} marks={LEFTOVERS.map(([x, y, w]) => [x + 30 + Math.sin(f / 20) * 6, y, w])} />
      <Forgotten id="s2sea" holes={[hole]}><FarSea /></Forgotten>
      {beam > 0 && (
        <>
          <path d={`M${lamp.x} ${lamp.y} L${edge(1)} L${edge(-1)} Z`} fill="#FFF6D2" opacity={0.4} />
          <circle cx={spot.x} cy={spot.y} r={spot.r + 14} fill="#FFF6D2" opacity={0.75} />
          <clipPath id="spot"><circle cx={spot.x} cy={spot.y} r={spot.r} /></clipPath>
          <g clipPath="url(#spot)">
            <g transform={`translate(650 ${HORIZON})`}><Island /></g>
            <FarSea />
          </g>
        </>
      )}
      <Pier from={-100} to={400} y={1190} />
      <Ila x={190} y={1192} scale={1.15} arm={arm} stride={5} />
      <NearSea />
    </Canvas>
  );
};

const OneThing = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const talking = (f < cue("said") + 4) || f >= cue("There");
  const bob = Math.round(f / 7) % 2;
  const tell = p(cue("There") - 4, 14);
  const oil = lerp(150, 26, p(cue("oil") - 4, 44));
  const lampY = 720 + useTremor(3, 5);
  return (
    <Canvas>
      <Sheet x={600} y={740} />
      <Sky x={905} y={290} />
      <FarSea />
      <Pier from={-200} to={1300} y={1190} />
      <Bosun x={330} y={1192} scale={2.35} neck={lerp(-7, 5, tell) + bob * 2} beak={talking ? 7 + 9 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
      <g transform={`translate(855 ${lampY}) rotate(${useTremor(8, 2)} 0 -80)`}>
        <circle cy={210} r={250} fill="url(#lamp)" opacity={lerp(1, 0.55, p(cue("oil"), 44))} />
        <path d="M0 -30 q-60 10 -60 70 M0 -30 q60 10 60 70" fill="none" stroke={INK} strokeWidth={11} />
        <path d="M-80 40 H80 L98 76 H-98 Z M-104 356 H104 V392 H-104 Z" fill={INK} />
        <path d="M-88 76 V356 M88 76 V356" stroke={INK} strokeWidth={13} />
        <rect x={-80} y={354 - oil} width={160} height={oil} fill="#B4441A" />
        <path d={`M-80 ${354 - oil} q40 ${-9 * Math.sin(f / 6)} 80 0 t80 0`} fill="none" stroke={INK} strokeWidth={5} />
        <path d={`M0 ${344 - oil} V${318 - oil}`} stroke={INK} strokeWidth={8} />
        <path transform={`translate(0 ${322 - oil}) scale(1 ${1 + 0.12 * Math.sin(f / 2.3)})`} d="M0 0 C-34 -18 -18 -54 0 -88 C18 -54 34 -18 0 0 Z" fill="#FFF7DA" stroke="#D9731F" strokeWidth={5} />
      </g>
      <NearSea />
    </Canvas>
  );
};

const Choice = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const look = p(cue("right,") - 4, 12) - p(cue("One") - 6, 12) + p(cue("turned") - 2, 12);
  const face = lerp(-1, 1, look);
  const tower = p(cue("great") - 10, 14), boat = p(cue("tiny") - 8, 14);
  const lit = p(cue("turned") + 6, 16);
  const wag = Math.sin(f / 5) * 22;
  const left = ragged(215, 860, 300 * tower, "e", 440 * tower), right = ragged(865, 980, 235 * boat, "g", 260 * boat);
  return (
    <Canvas>
      <Sheet x={540} y={760} />
      <Sky x={540} y={330} />
      <Blank d={ragged(540, 1000, 700, "h", 200)} marks={[[380, 1010, 70], [640, 1030, 80], [330, 1130, 80]]} />
      <clipPath id="left"><path d={left} /></clipPath>
      <clipPath id="right"><path d={right} /></clipPath>
      <g clipPath="url(#left)">
        <g transform={`translate(215 ${HORIZON + 40 + useTremor(1, 3)})`} opacity={1 - lit * 0.55}><Lighthouse lit={1 - lit * 0.7} /></g>
        <FarSea />
      </g>
      <circle cx={865} cy={960} r={230} fill="#FFF6D2" opacity={lit * 0.75} />
      <g clipPath="url(#right)">
        <FarSea />
        <g transform={`translate(865 ${HORIZON + 34 + useTremor(6, 7)}) rotate(${useTremor(7, 3)}) scale(0.92)`}><Boat wave={wag} /></g>
      </g>
      <path d="M400 1330 Q410 1200 470 1186 H620 Q672 1200 690 1330 Z" fill={INK} />
      <g transform={`translate(540 0) scale(${Math.abs(face) < 0.12 ? 0.12 : face} 1)`}>
        <Ila x={0} y={1192} scale={0.95} arm={lerp(-6, 10, lit) + useTremor(2, 2)} stride={5} />
      </g>
      {["One", "two", "three"].map((word, i) => {
        const on = p(cue(word) - 2, 8);
        return (
          <g key={word} opacity={on} transform={`translate(${390 + i * 150} ${560 - on * 40}) rotate(${(i - 1) * 5 + useTremor(i, 2)})`}>
            <circle r={58} fill={INK} /><circle r={48} fill="none" stroke={GLOW} strokeWidth={4} />
            <text y={27} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={76} fill={palette.accent}>{i + 1}</text>
          </g>
        );
      })}
      <NearSea />
    </Canvas>
  );
};

const Consequence = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const slide = interpolate(f, [0, cue("Behind"), cue("all")], [0, 0.6, 1], { extrapolateRight: "clamp" });
  const out = p(cue("out") - 1, 6);
  const gone = p(cue("then"), cue("there") - cue("then") + 10);
  const stutter = f < cue("out") && f > cue("lighthouse") ? 0.65 + 0.35 * Math.sin(f * 1.7) : 1;
  const hole = ragged(300, 1010, 330 * gone, "k", 190 * gone);
  return (
    <Canvas>
      <Sheet x={600} y={780} />
      <Sky x={850} y={360} />
      <Blank d={hole} marks={gone > 0.9 ? [[160, 1000, 90], [320, 950, 80], [390, 1080, 90]] : []} />
      <Forgotten id="s5sea" holes={[hole]}><FarSea /></Forgotten>
      <Forgotten id="s5tower" holes={gone > 0 ? [ragged(300, 420, 480 * gone, "m", 420 * gone), ragged(300, 960, 330 * gone, "n", 420 * gone)] : []}>
        <g transform={`translate(300 ${HORIZON + 10}) scale(1.6)`}><Lighthouse lit={(1 - out) * stutter} /></g>
        <path d="M70 1110 Q140 1010 250 1030 Q380 1000 530 1110 Z" fill={INK} />
      </Forgotten>
      <g transform={`translate(${lerp(655, 835, slide)} ${1200 + useTremor(6, 9)}) rotate(${useTremor(7, 4)}) scale(${lerp(1.15, 1.35, slide)})`}><Boat wave={-10 + useTremor(4, 5)} /></g>
      <NearSea />
    </Canvas>
  );
};

const Question = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const dock = p(0, 40);
  const lean = p(cue("stared"), 14);
  const point = p(cue("born") - 6, 16);
  const truth = p(cue("True") - 6, 12);
  const missing = p(cue("why") - 4, 60);
  const speaking = f >= cue("True") - 2 && f < cue("So") - 6;
  const sway = useTremor(6, 6);
  return (
    <Canvas>
      <Sheet x={560} y={780} />
      <Sky x={800} y={340} />
      <FarSea />
      <g transform={`translate(${lerp(905, 868, dock)} ${1200 + sway}) scale(1.05)`}><Boat wave={lerp(20, -52, point)} reach={-lean * 7} /></g>
      <Pier from={-200} to={690} y={1190} />
      <Bosun x={150} y={1192} scale={0.95} neck={truth * 9} beak={speaking ? 9 + 9 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
      <Forgotten id="s6ila" holes={missing > 0 ? [ragged(385, 1050, 88 * missing, "q", 125 * missing), ragged(385, 850, 58 * missing, "r", 62 * missing)] : []}>
        <Ila x={470} y={1192} scale={1.05} arm={lerp(0, 14, missing) + useTremor(2, 2)} stride={4} glow={1 - missing * 0.5} />
      </Forgotten>
      {missing > 0.3 && (
        <g fill="none" stroke={INK} strokeWidth={5} strokeDasharray="13 12" strokeLinecap="round" opacity={(missing - 0.3) / 0.7}>
          <path d="M431 900 L382 1110 Q400 1118 440 1124 M428 788 Q388 806 382 858" />
        </g>
      )}
      <NearSea />
    </Canvas>
  );
};

export const scenes = [Vanished, Remembered, OneThing, Choice, Consequence, Question];
