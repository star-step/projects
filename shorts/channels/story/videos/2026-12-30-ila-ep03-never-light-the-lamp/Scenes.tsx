import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";
import { Bosun, Ila, Sheet } from "../../cast";

const INK = "#160D0A";
const GLOW = "#FFC766";
const PALE = "#FFF0C8";
const RED = "#B4441A";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A puppet held in a hand: slow, small, never quite regular. */
const useTremor = (seed: number, size = 4) => {
  const f = useCurrentFrame();
  return size * (Math.sin(f / 11 + seed) * 0.6 + Math.sin(f / 6.3 + seed * 2.7) * 0.4);
};

const torn = (cx: number, cy: number, rx: number, ry: number, seed: string, rough = 0.12) => {
  const points = Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * Math.PI * 2, k = 1 - random(`${seed}${i}`) * rough;
    return `${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
};

const Missing = ({ id, holes, children }: { id: string; holes: string[]; children: ReactNode }) => (
  <>
    <mask id={id} maskUnits="userSpaceOnUse" x={-1500} y={-1500} width={4000} height={4000}>
      <rect x={-1500} y={-1500} width={4000} height={4000} fill="#fff" />
      {holes.map((d, i) => <path key={i} d={d} fill="#000" />)}
    </mask>
    <g mask={`url(#${id})`}>{children}</g>
  </>
);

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

const Moon = ({ x, y }: { x: number; y: number }) => {
  const f = useCurrentFrame();
  return (
    <>
      <circle cx={x} cy={y} r={78} fill={PALE} opacity={0.85} />
      {[0, 1].map((i) => <path key={i} d={`M${x - 250 + i * 170 + f * (0.3 + i * 0.15)} ${y + 20 + i * 62} h${210 - i * 40} q44 -4 36 -36 q-16 -26 -40 -8`} fill="none" stroke="#7A3618" strokeWidth={13} strokeLinecap="round" />)}
    </>
  );
};

/** Gold spokes from a lamp. */
const Rays = ({ x, y, on }: { x: number; y: number; on: number }) => {
  const f = useCurrentFrame();
  return (
    <g opacity={on}>
      <g transform={`translate(${x} ${y}) rotate(${f * 0.3})`}>
        {Array.from({ length: 16 }, (_, i) => <path key={i} transform={`rotate(${i * 22.5})`} d={`M0 -60 L-60 ${-1700 * on} H60 Z`} fill={PALE} opacity={0.26} />)}
      </g>
      <circle cx={x} cy={y} r={420 * on * (1 + 0.04 * Math.sin(f / 2.3))} fill="url(#lamp)" />
    </g>
  );
};

const MASTS = [{ x: -240, top: -560 }, { x: 10, top: -660 }, { x: 250, top: -540 }];
const sail = (x: number, y: number, w: number, h: number) =>
  `M${x - w / 2} ${y} H${x + w / 2} Q${x + w / 2 + 34} ${y + h / 2} ${x + w / 2 + 6} ${y + h} Q${x} ${y + h - 26} ${x - w / 2 - 6} ${y + h} Q${x - w / 2 + 26} ${y + h / 2} ${x - w / 2} ${y} Z`;
const SAILS = MASTS.flatMap(({ x, top }) => [[x, top + 40, 150, 150], [x, top + 215, 196, 190]] as [number, number, number, number][]);

const HULL = "M-440 -190 L-300 -178 L-286 -120 H300 Q390 -128 470 -176 Q440 -20 350 60 H-350 Q-420 10 -440 -190 Z";

const Sails = () => (
  <g strokeLinejoin="round">
    {SAILS.map(([x, y, w, h], i) => (
      <g key={i}>
        <path d={sail(x, y, w, h)} fill={i % 2 ? "#C9571F" : RED} stroke={INK} strokeWidth={7} />
        <path d={`M${x - w * 0.3} ${y + h * 0.36} q${w * 0.3} -16 ${w * 0.6} 0 M${x - w * 0.3} ${y + h * 0.64} q${w * 0.3} -16 ${w * 0.6} 0`} fill="none" stroke={GLOW} strokeWidth={6} strokeLinecap="round" strokeDasharray="34 13" />
      </g>
    ))}
  </g>
);
const Rigging = () => (
  <g stroke={INK} strokeLinecap="round" fill="none">
    {MASTS.map(({ x, top }) => <path key={x} d={`M${x} -100 V${top} M${x - 84} ${top + 40} H${x + 84} M${x - 106} ${top + 215} H${x + 106}`} strokeWidth={13} />)}
    <path d="M250 -540 L455 -178 M10 -660 L250 -540 M-240 -560 L10 -660 M-240 -560 L-430 -190" strokeWidth={4} />
    <path d="M440 -168 L600 -250" strokeWidth={14} />
  </g>
);
const Hull = () => (
  <g>
    <path d={HULL} fill={INK} />
    <g fill={GLOW}>
      {[-230, -130, -30, 70, 170, 270].map((x) => <circle key={x} cx={x} cy={-62} r={14} />)}
      <path d="M-412 -150 h36 v34 h-32 Z M-362 -146 h34 v30 h-34 Z" />
    </g>
    <path d="M-396 -96 Q-300 -92 300 -96 Q380 -104 432 -134 M-376 -14 H376" fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round" />
  </g>
);

/** One of the nine. 100 tall. `up` throws both arms in the air. */
const Sailor = ({ i, up = 0 }: { i: number; up?: number }) => (
  <g fill={INK} stroke={INK} strokeLinecap="round">
    <path d="M-7 0 V-34 M7 0 V-34" strokeWidth={9} />
    <path d="M-15 -30 L-12 -70 Q0 -78 12 -70 L15 -30 Z" stroke="none" />
    <circle cy={-86} r={13} stroke="none" />
    <path d={["M-15 -92 H15 L9 -106 H-9 Z", "M-20 -92 H20 L0 -112 Z", "M-13 -90 Q0 -116 15 -92 Z"][i % 3]} stroke="none" />
    <path d={`M-10 -66 L${lerp(-17, -22, up)} ${lerp(-40, -108, up)} M10 -66 L${lerp(17, 22, up)} ${lerp(-40, -108, up)}`} strokeWidth={7} />
    <path d="M-6 -56 H6 M-7 -45 H7" stroke={GLOW} strokeWidth={3} />
  </g>
);

/** The nine: `crowd` pulls them from all along the deck onto the bow half. */
const Crew = ({ crowd = 0, up = 0 }: { crowd?: number; up?: number }) => {
  const f = useCurrentFrame();
  return (
    <>
      {Array.from({ length: 9 }, (_, i) => {
        const hurry = crowd > 0 && crowd < 1 ? Math.abs(Math.sin(f / 2 + i)) * 14 : 0;
        const hop = up * Math.abs(Math.sin(f / 4.5 + i * 1.3)) * 26;
        return <g key={i} transform={`translate(${lerp(-262 + i * 66, 74 + i * 38, crowd)} ${-120 - hurry - hop})`}><Sailor i={i} up={up} /></g>;
      })}
    </>
  );
};

/** A sheet of the letter, centred on 0. */
const Paper = ({ w, h, children }: { w: number; h: number; children?: ReactNode }) => (
  <g>
    <path d={`M${-w / 2} ${-h / 2 + 8} L${-w * 0.2} ${-h / 2} L${w * 0.24} ${-h / 2 + 9} L${w / 2} ${-h / 2} L${w / 2 - 7} ${h * 0.1} L${w / 2} ${h / 2} L${w * 0.1} ${h / 2 - 9} L${-w / 2 + 5} ${h / 2} L${-w / 2 + 9} 0 Z`} fill={PALE} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
    <path d={`M${-w / 2 + 8} 0 H${w / 2 - 8}`} stroke="#C98A45" strokeWidth={3} opacity={0.55} />
    {children}
  </g>
);

const Written = ({ x = 0, y, size, on, fill = INK, children }: { x?: number; y: number; size: number; on: number; fill?: string; children: ReactNode }) => (
  <text x={x} y={y + (1 - on) * 16} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={size} letterSpacing="-0.02em" fill={fill} opacity={on}>{children}</text>
);

const Letter = () => {
  const cue = useCue();
  const p = useProgress();
  const out = p(cue("letter") - 12, 26);
  const open = p(-8, 26);
  const cross = p(cue("lamp") + 4, 10);
  return (
    <Canvas>
      <Sheet x={540} y={620} />
      <Weave />
      <g transform={`rotate(${useTremor(1, 0.8)} 540 200)`}>
        {/* The coat, held open: collar, two sleeves, and a lining with the stitches cut. */}
        <path d="M380 250 Q540 320 700 250 L800 290 Q890 340 920 520 L1000 1010 L880 1040 L812 660 L880 1330 H200 L268 660 L200 1040 L80 1010 L160 520 Q190 340 280 290 Z" fill={INK} stroke={INK} strokeWidth={20} strokeLinejoin="round" />
        <path d={`M540 340 Q${lerp(500, 380, open)} 330 ${lerp(480, 350, open)} 300 L300 650 L250 1330 H830 L780 650 L${lerp(600, 730, open)} 300 Q${lerp(580, 700, open)} 330 540 340 Z`} fill="#8E3517" />
        <g fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round" opacity={0.75}>
          <path d="M322 660 L276 1290 M758 660 L804 1290" strokeDasharray="22 16" />
          <path d="M330 420 q20 -26 40 0 q-20 26 -40 0 M710 420 q20 -26 40 0 q-20 26 -40 0 M108 940 L194 962 M972 940 L886 962 M116 896 L200 918 M964 896 L880 918" />
        </g>
        <path d="M340 340 L540 420 L740 340 L700 268 Q540 340 380 268 Z" fill={INK} />
      </g>
      <g transform={`translate(${540 + useTremor(3, 5)} ${lerp(1070, 800, out)}) rotate(${lerp(-9, -2, out) + useTremor(4, 1)}) scale(${lerp(0.62, 0.78, out)})`}>
        <Paper w={760} h={620}>
          <Written x={-250} y={-240} size={54} on={p(cue("Ila's") - 4, 10)} fill={RED}>To Ila</Written>
          <Written y={-104} size={148} on={p(cue("Never") - 3, 9)}>Never</Written>
          <Written y={16} size={118} on={p(cue("light") - 3, 9)}>light the</Written>
          <g opacity={p(cue("lamp") - 4, 8)}>
            <Written x={-118} y={184} size={160} on={1} fill={RED}>lamp</Written>
            <g transform="translate(205 132) scale(0.88)">
              <path d="M-44 -70 H44 L58 -48 V70 H-58 V-48 Z M-26 -70 q26 -56 52 0" fill="none" stroke={INK} strokeWidth={11} strokeLinejoin="round" />
              <path d="M0 48 C-34 24 -18 -6 0 -36 C18 -6 34 24 0 48 Z" fill={RED} />
              <path d="M-92 92 L92 -96" stroke={RED} strokeWidth={17} strokeLinecap="round" strokeDasharray={264} strokeDashoffset={264 * (1 - cross)} />
            </g>
          </g>
          <Written x={0} y={272} size={42} on={p(cue("one") - 4, 10)}>page 1 of 2</Written>
        </Paper>
      </g>
      {/* The slit in the lining that it came from. */}
      <path d="M268 1052 Q540 1000 812 1052 L830 1330 H250 Z" fill="#8E3517" />
      <path d="M290 1050 Q540 1002 790 1050" fill="none" stroke={INK} strokeWidth={9} />
      <g stroke={GLOW} strokeWidth={9} strokeLinecap="round">
        {Array.from({ length: 11 }, (_, i) => {
          const cut = p(i * 2 - 8, 10);
          return <path key={i} d={`M0 -20 V20`} transform={`translate(${315 + i * 45} ${1036 - 24 * Math.sin((i / 10) * Math.PI) + cut * 40}) rotate(${cut * (random(`c${i}`) * 140 - 70)})`} />;
        })}
      </g>
      <FrontSea y={1310} />
    </Canvas>
  );
};

/** Maren's rowing boat. Deck at y = -40, waterline at 0, about 700 wide. */
const Rowboat = () => (
  <g>
    <path d="M-360 -110 Q-300 -44 -200 -40 H220 Q320 -48 380 -124 Q360 30 250 70 H-240 Q-340 30 -360 -110 Z" fill={INK} />
    <path d="M-320 -46 Q-270 -12 -200 -8 H220 Q300 -14 342 -52 M-250 24 H260" fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round" />
  </g>
);
const Oar = ({ angle }: { angle: number }) => (
  <g transform={`rotate(${angle})`} stroke={INK} strokeLinecap="round">
    <path d="M0 -130 V170" strokeWidth={13} /><path d="M-19 150 H19 L15 260 H-15 Z" fill={INK} strokeWidth={6} />
  </g>
);

/** Maren, 430 tall, facing left. `raise` lifts the near arm; `held` is what is in that hand. */
const Maren = ({ raise = 0, held }: { raise?: number; held?: ReactNode }) => (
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
      <g transform={`translate(-128 8) rotate(${-raise})`}>{held}</g>
      <circle cx={-118} cy={12} r={17} stroke="none" />
    </g>
  </g>
);

const BUOY = "M-62 0 L-30 -150 H30 L62 0 Z M-44 -150 H44 V-168 H-44 Z M-5 -168 V-196 H5 V-168 Z M-84 0 H84 L62 46 H-62 Z";

const Power = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const back = p(cue("bring") - 4, 26);
  const night = p(cue("And") - 8, 18);
  const come = p(cue("And") - 6, 50);
  const lost = p(cue("forgetting") - 2, 44);
  const lampOn = p(-6, 16) * (1 - night);
  const rock = useTremor(5, 1.6);
  const ship = { x: lerp(1650, 735, come), y: 1222 };
  const buoyX = lerp(720, 420, come);
  return (
    <Canvas>
      <Sheet x={lerp(480, 620, night)} y={760} />
      <Dark amount={0.3 * night} />
      <Moon x={250} y={340} />
      <Weave />
      <BackSea y={1080} />
      <g transform={`translate(${ship.x} ${ship.y + useTremor(2, 6)}) rotate(${useTremor(6, 1)}) scale(0.88)`}>
        <Missing id="s2" holes={lost > 0 ? [torn(-430, -470, 330 * lost, 250 * lost, "p2"), torn(560, -540, 420 * lost, 230 * lost, "q2")] : []}>
          <Rigging /><Sails /><Crew /><Hull />
        </Missing>
        <g opacity={lost} fill="none" stroke={INK} strokeWidth={5} strokeDasharray="14 13" strokeLinecap="round">
          {[0, 4].map((i) => <path key={i} d={sail(...SAILS[i])} />)}
        </g>
      </g>
      <g opacity={1 - night}>
        <g transform={`translate(${buoyX} ${1190 + useTremor(3, 8)}) rotate(${Math.sin(f / 9) * 5}) scale(1.75)`}>
          <circle cy={-90} r={190 * back} fill="url(#lamp)" />
          <path d={BUOY} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="10 9" />
          <g opacity={back}>
            <path d={BUOY} fill={INK} />
            <path d="M-14 -44 Q-12 -112 0 -116 Q12 -112 14 -44 L24 -36 H-24 Z" fill={GLOW} />
          </g>
        </g>
      </g>
      <g transform={`translate(${lerp(250, 90, come)} ${1240 + useTremor(1, 6)}) rotate(${rock})`}>
        <Ila x={30} y={-40} scale={1.2} arm={lerp(4, 30, night) + useTremor(3, 1.5)} stride={5} glow={lampOn} />
        <Rowboat />
      </g>
      <FrontSea />
    </Canvas>
  );
};

const HalfLeft = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const crowd = p(cue("Nine") - 8, 44);
  const stern = p(cue("Then"), 36);
  const holes = [
    ...MASTS.map((m, i) => { const t = p(cue("sails") - 4 + i * 6, 22); return t > 0 ? torn(m.x, m.top + 220, 185 * t, 285 * t, `t${i}`, 0.06) : ""; }),
  ].filter(Boolean);
  const eaten = stern > 0 ? [torn(-560, -300, lerp(110, 590, stern), 620, "st", 0.07)] : [];
  const ghost = p(cue("sails") + 16, 16), ghostHull = p(cue("stern") + 8, 18);
  const tip = p(cue("crowded"), 40) * 5;
  return (
    <Canvas>
      <Sheet x={540} y={720} />
      <Dark amount={0.16} />
      <Moon x={860} y={300} />
      <Weave />
      <BackSea y={1110} />
      <g transform={`translate(505 ${1215 + useTremor(2, 7)}) rotate(${tip + useTremor(6, 1.2)}) scale(0.98)`}>
        <Missing id="s3" holes={eaten}>
          <Rigging />
          <Missing id="s3s" holes={holes}><Sails /></Missing>
          <Hull />
        </Missing>
        <g fill="none" stroke={INK} strokeWidth={5} strokeDasharray="14 13" strokeLinecap="round" strokeDashoffset={-f * 0.4}>
          <g opacity={ghost * 0.8}>{SAILS.map((s, i) => <path key={i} d={sail(...s)} />)}</g>
          <path opacity={ghostHull} d="M-20 -120 H-286 L-300 -178 L-440 -190 Q-420 10 -350 60 H-20 M-240 -120 V-560" />
        </g>
        <Crew crowd={crowd} />
      </g>
      {/* Scraps blown off the edge as it goes. */}
      {Array.from({ length: 14 }, (_, i) => {
        const at = cue(i < 7 ? "sails" : "stern") + (i % 7) * 4, t = (f - at) / 46;
        if (t < 0 || t > 1) return null;
        return <path key={i} transform={`translate(${200 + random(`x${i}`) * 560 - t * 190} ${(i < 7 ? 720 : 1040) + random(`y${i}`) * 120 - t * 210}) rotate(${t * 260 + i * 40})`} d="M-15 -9 L13 -13 L17 9 L-9 13 Z" fill={i < 7 ? RED : INK} opacity={1 - t} />;
      })}
      <FrontSea />
    </Canvas>
  );
};

const LightIt = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const plead = p(cue("begged") - 14, 18);
  const lift = p(cue("time") - 6, 24);
  const lit = p(cue("lit") - 1, 9);
  const boat = { x: 420, y: 1240 };
  const arm = lerp(9, -8, lift) + useTremor(3, 1.4);
  const a = (arm * Math.PI) / 180, s = 1.22;
  const lamp = { x: boat.x + 200 + s * (18 + 164 * Math.cos(a) + 132 * Math.sin(a)), y: boat.y - 40 + s * (-268 + 164 * Math.sin(a) - 132 * Math.cos(a)) };
  return (
    <Canvas>
      <Sheet x={lerp(560, lamp.x, lit)} y={740} />
      <Dark amount={0.36 * (1 - lit)} />
      <Rays x={lamp.x} y={lamp.y} on={lit} />
      <Moon x={210} y={320} />
      <Weave />
      <BackSea y={1100} />
      {/* What is left of the ship, still going. */}
      <g transform={`translate(${880 - f * 0.1} ${1150 + useTremor(2, 5)}) rotate(6) scale(0.42)`}>
        <Missing id="s4" holes={[torn(-560, -300, lerp(590, 690, p(0, 150)), 620, "st", 0.07)]}><Rigging /><Hull /></Missing>
        <Crew crowd={1} />
      </g>
      <path d={swell(1172, 340, 26, -f)} fill="#6B2C15" />
      {["One", "Two", "Three"].map((word, i) => {
        const on = p(cue(word) - 2, 8);
        return <path key={word} d="M0 -110 Q14 0 -4 110" transform={`translate(${430 + i * 110} 430) rotate(${8 - i * 5 + useTremor(i, 2)})`} fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" strokeDasharray={222} strokeDashoffset={222 * (1 - on)} opacity={on} />;
      })}
      <g transform={`translate(${boat.x} ${boat.y + useTremor(1, 5)}) rotate(${useTremor(5, 1)})`}>
        <g transform={`translate(-255 -40) scale(${-1.15} 1.15)`}>
          <Maren raise={lerp(-20, 6, plead) + useTremor(4, 3)} held={
            <g transform="translate(-34 -52) rotate(8)">
              <path d="M-52 -66 H52 L48 66 H-50 Z" fill={PALE} strokeWidth={6} />
              <path d="M-32 -36 H32 M-32 -10 H30 M-32 16 H32 M-32 40 H8" stroke={INK} strokeWidth={7} fill="none" />
            </g>} />
        </g>
        <Ila x={200} y={-40} scale={s} arm={arm} stride={6} glow={lit} />
        <Rowboat />
        <g transform="translate(-150 -60)"><Oar angle={34 + useTremor(7, 5)} /></g>
      </g>
      <rect width={1080} height={1920} fill={PALE} opacity={lit > 0 ? 0.55 * Math.max(0, 1 - (f - cue("lit")) / 12) : 0} />
      <FrontSea />
    </Canvas>
  );
};

const TooLate = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const stern = p(cue("Back") + 4, 30);
  const sails = [0, 1, 2].map((i) => p(cue("sails") - 6 + i * 5, 18));
  const cheer = p(cue("nine") - 4, 14);
  const leave = p(cue("There") - 10, 26);
  const enter = p(cue("There") - 6, 22);
  const page = p(cue("second") - 6, 18);
  const nod = p(cue("always") - 4, 14);
  return (
    <Canvas>
      <Sheet x={540} y={760} />
      <Rays x={540} y={760} on={0.95 - 0.35 * leave} />
      <Weave />
      <BackSea y={1110} />
      <g transform={`translate(${lerp(505, 1750, leave)} ${1215 + useTremor(2, 7)}) rotate(${lerp(5, 0, stern) + useTremor(6, 1.2)}) scale(0.98)`}>
        <Missing id="s5" holes={stern < 1 ? [torn(-560, -300, lerp(590, 40, stern), 620, "st", 0.07)] : []}>
          <Rigging />
          <Missing id="s5s" holes={MASTS.flatMap((m, i) => sails[i] < 1 ? [torn(m.x, m.top + 220, 200 * (1 - sails[i]), 300 * (1 - sails[i]), `t${i}`, 0.06)] : [])}><Sails /></Missing>
          <Hull />
        </Missing>
        <Crew crowd={1 - p(cue("stern") + 4, 34)} up={cheer} />
      </g>
      <g transform={`translate(0 ${(1 - enter) * 900})`}>
        <Bosun x={350} y={1290} scale={2.25} neck={lerp(0, 8, nod) + useTremor(6, 1.5)} beak={5} turnKey={f * 9} />
        <g transform={`translate(${815 + useTremor(3, 4)} ${lerp(1180, 850, page) + nod * 34}) rotate(${5 + Math.sin(f / 10) * 3}) scale(${page})`}>
          <Paper w={350} h={440}>
            <Written y={-128} size={54} on={1}>page</Written>
            <Written y={96} size={260} on={1} fill={RED}>2</Written>
            <Written y={180} size={54} on={1}>of 2</Written>
          </Paper>
        </g>
      </g>
      <FrontSea y={1290} />
    </Canvas>
  );
};

/** The harbour town, 860 wide, standing on y = 0. */
const Harbour = () => (
  <g>
    {[[-430, 90, 90], [-325, 76, 126], [-235, 100, 84], [-15, 84, 118], [84, 104, 86], [204, 78, 134], [298, 110, 88]].map(([x, w, h], i) => (
      <g key={i} transform={`translate(${x} 0)`}>
        <path d={`M0 0 V${-h} H${-w * 0.1} L${w / 2} ${-h - w * 0.5} L${w * 1.1} ${-h} H${w} V0 Z`} fill={INK} />
        <path d={`M${w * 0.18} ${-h * 0.8} h${w * 0.22} v${h * 0.32} h${-w * 0.22} Z M${w * 0.58} ${-h * 0.8} h${w * 0.22} v${h * 0.32} h${-w * 0.22} Z`} fill={GLOW} />
      </g>
    ))}
    <path d="M-120 0 V-190 H-132 L-78 -262 L-24 -190 H-36 V0 Z" fill={INK} />
    <circle cx={-78} cy={-160} r={22} fill={GLOW} /><path d="M-78 -160 V-176 M-78 -160 L-68 -154" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    <path d="M-460 -8 H440 V60 H-460 Z" fill={INK} />
    <path d="M-440 12 H420" stroke={GLOW} strokeWidth={4} strokeDasharray="40 14" />
  </g>
);

const Signed = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const gone = p(cue("harbour") + 2, 26);
  const turn = p(cue("Behind") - 4, 14);
  const face = lerp(1, -1, turn);
  const sign = p(cue("Ila") - 5, 12);
  const line = p(cue("signed") - 6, 16);
  const ask = [..."Subscribe"].map((_, i) => p(cue("Subscribe") - 4 + i * 2, 10));
  const hole = torn(540, 865, 490 * gone, 150 * gone, "hb", 0.08);
  return (
    <Canvas>
      <Sheet x={540} y={700} />
      <Weave />
      <BackSea y={990} />
      <path d={hole} fill="#FFF3D2" />
      <Missing id="s6" holes={gone > 0 ? [torn(540, 865, 640 * gone, 330 * gone, "hc", 0.08)] : []}>
        <g transform="translate(545 975) scale(0.9)"><Harbour /></g>
      </Missing>
      <g transform={`translate(${540 + useTremor(3, 4)} ${lerp(420, 462, p(-10, 20))}) rotate(${useTremor(4, 0.8)})`}>
        <Paper w={840} h={510}>
          <Written y={-158} size={63} on={p(cue("What") - 6, 10)}>What the lamp gives back,</Written>
          <Written y={-68} size={63} on={p(cue("sea") - 6, 10)}>the sea takes</Written>
          <Written y={22} size={63} on={p(cue("somewhere") - 6, 10)}>from somewhere else.</Written>
          <path d="M-190 212 H190" stroke={INK} strokeWidth={5} strokeDasharray={380} strokeDashoffset={380 * (1 - line)} />
          <g transform={`translate(0 190) rotate(-5) scale(${lerp(1.5, 1, sign)})`} opacity={sign}>
            <Written y={0} size={150} on={1} fill={RED}>Ila</Written>
          </g>
        </Paper>
      </g>
      <g opacity={p(cue("Subscribe") - 4, 6)}>
        {[..."Subscribe"].length > 0 && (
          <text x={540} y={910} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={158} letterSpacing="-0.02em" fill={INK}>
            {[..."Subscribe"].map((c, i) => <tspan key={i} opacity={ask[i]}>{c}</tspan>)}
          </text>
        )}
      </g>
      <g transform={`translate(540 ${1240 + useTremor(1, 5)}) rotate(${useTremor(5, 1.4)}) scale(0.56)`}>
        <g transform={`translate(70 -40) scale(${Math.abs(face) < 0.12 ? 0.12 : face} 1)`}><Ila x={0} y={0} scale={0.86} arm={16 + useTremor(3, 2)} stride={4} /></g>
        <g transform="translate(-245 -40) scale(-0.72 0.72)"><Maren raise={-20} /></g>
        <Bosun x={290} y={-46} scale={0.72} flip neck={6 + useTremor(6, 2)} turnKey={f * 9} />
        <Rowboat />
      </g>
      <FrontSea y={1262} />
    </Canvas>
  );
};

export const scenes = [Letter, Power, HalfLeft, LightIt, TooLate, Signed];
