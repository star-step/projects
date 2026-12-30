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

/** Maren's rowing boat. Deck at y = -40, waterline at 0, about 700 wide. */
const Rowboat = () => (
  <g>
    <path d="M-360 -110 Q-300 -44 -200 -40 H220 Q320 -48 380 -124 Q360 30 250 70 H-240 Q-340 30 -360 -110 Z" fill={INK} />
    <path d="M-320 -46 Q-270 -12 -200 -8 H220 Q300 -14 342 -52 M-250 24 H260" fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round" />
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

/** The sea, whose swell can be flattened: `still` 0 to 1, and `at` is the frame its drift is held at. */
const Sea = ({ y, still = 0, at, front }: { y: number; still?: number; at?: number; front?: boolean }) => {
  const now = useCurrentFrame(), f = at === undefined ? now : Math.min(now, at), h = 1 - still;
  return front ? (
    <>
      <path d={swell(y, 460, 40 * h, f * 1.5)} fill="#31140C" />
      <path d={swell(y + 50, 380, 26 * h, -f * 1.9)} fill={INK} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <path key={i} d={`M${((random(`g${i}`) * 1250 + f) % 1250) - 120} ${1580 + (i % 4) * 80} q60 -26 120 0 q-60 -10 -120 0`} fill="#A34F22" opacity={0.5 * h} />
      ))}
    </>
  ) : (
    <><path d={swell(y, 420, 46 * h, f * 0.7)} fill="#A34F22" /><path d={swell(y + 70, 340, 40 * h, -f)} fill="#6B2C15" /></>
  );
};

/** Far water, pale enough for black figures to stand out against it. */
const FarSea = ({ y, still = 0, at }: { y: number; still?: number; at?: number }) => {
  const now = useCurrentFrame(), f = at === undefined ? now : Math.min(now, at), h = 1 - still;
  return (
    <>
      <path d={swell(y, 260, 16 * h, f * 0.4)} fill="#C96F2C" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${((random(`w${i}`) * 1300 + f * (0.3 + (i % 3) * 0.2)) % 1300) - 130} ${y + 50 + i * 34} q50 ${-20 * h} 100 0`} fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round" opacity={0.5} />
      ))}
    </>
  );
};

/** The harbour town, 860 wide, standing on y = 0. `shown` brings each of its eight buildings up. */
const BUILDINGS = [[-430, 90, 90], [-325, 76, 126], [-235, 100, 84], [-120, 84, 0], [-15, 84, 118], [84, 104, 86], [204, 78, 134], [298, 110, 88]];
const roof = (w: number, h: number) => `M0 0 V${-h} H${-w * 0.1} L${w / 2} ${-h - w * 0.5} L${w * 1.1} ${-h} H${w} V0 Z`;
const TOWER = "M0 0 V-190 H-12 L42 -262 L96 -190 H84 V0 Z";
const Harbour = ({ shown = () => 1 }: { shown?: (i: number) => number }) => (
  <g>
    {BUILDINGS.map(([x, w, h], i) => {
      const s = shown(i);
      return s <= 0 ? null : (
        <g key={i} transform={`translate(${x} 0) scale(1 ${s})`}>
          <path d={h ? roof(w, h) : TOWER} fill={INK} />
          {h ? (
            <path d={`M${w * 0.18} ${-h * 0.8} h${w * 0.22} v${h * 0.32} h${-w * 0.22} Z M${w * 0.58} ${-h * 0.8} h${w * 0.22} v${h * 0.32} h${-w * 0.22} Z`} fill={GLOW} />
          ) : <><circle cx={42} cy={-160} r={22} fill={GLOW} /><path d="M42 -160 V-176 M42 -160 L52 -154" stroke={INK} strokeWidth={5} strokeLinecap="round" /></>}
        </g>
      );
    })}
    <path d="M-460 -8 H440 V60 H-460 Z" fill={INK} opacity={Math.min(1, shown(0) * 2)} />
    <path d="M-440 12 H420" stroke={GLOW} strokeWidth={4} strokeDasharray="40 14" opacity={Math.min(1, shown(0) * 2)} />
  </g>
);
/** Where the harbour was: only its outline. */
const NoHarbour = ({ width = 5 }: { width?: number }) => (
  <g fill="none" stroke={INK} strokeWidth={width} strokeDasharray={`${width * 2.6} ${width * 2.4}`} strokeLinecap="round">
    {BUILDINGS.map(([x, w, h], i) => <path key={i} transform={`translate(${x} 0)`} d={h ? roof(w, h) : TOWER} />)}
  </g>
);

const Ship = ({ up = 0 }: { up?: number }) => <><Rigging /><Sails /><Crew up={up} /><Hull /></>;

/** A carved eye, `w` half wide. `open` 0 to 1. The iris is whatever is put in it. */
const Eye = ({ w, open, lash = 1, children }: { w: number; open: number; lash?: number; children: ReactNode }) => {
  const id = `eye${w}`, h = w * 0.94 * open;
  const top = `M${-w} 0 Q0 ${-h * 1.35} ${w} 0`;
  const low = `Q0 ${h * 1.2} ${-w} 0 Z`;
  return (
    <g>
      <clipPath id={id}><path d={`${top} ${low}`} /></clipPath>
      <path d={`${top} ${low}`} fill={PALE} />
      <g clipPath={`url(#${id})`}>{children}</g>
      <path d={`${top} ${low}`} fill="none" stroke={INK} strokeWidth={w * 0.075} strokeLinejoin="round" />
      <g stroke={INK} strokeWidth={w * 0.055} strokeLinecap="round" opacity={lash}>
        {[-0.72, -0.43, -0.14, 0.14, 0.43, 0.72].map((k) => {
          const y = -h * 0.675 * (1 - k * k), dir = lerp(1, -1, open);
          return <path key={k} d={`M${k * w} ${y} L${k * w * 1.2} ${y + dir * w * 0.24}`} />;
        })}
      </g>
    </g>
  );
};

const Unwatched = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const shut = p(cue("nobody") - 2, 9) - p(cue("nobody") + 13, 12);
  const missing = f > cue("nobody") + 9;
  const away = p(cue("Ila") - 8, 16);
  const bob = useTremor(2, 6), sway = useTremor(4, 0.8);
  const turn = lerp(1, -1, p(cue("turned") - 2, 12));
  const gone = p(cue("harbour") - 4, 30);
  const look = p(cue("nobody") + 22, 12) * 16 * Math.sin(f / 4);
  return (
    <Canvas>
      <Sheet x={540} y={720} />
      <Weave />
      {/* The scene she turned away from. */}
      <FarSea y={760} />
      <g transform="translate(715 755)">
        <Missing id="s1" holes={gone > 0 ? [torn(0, -110, 700 * gone, 340 * gone, "h1", 0.08)] : []}><g transform="scale(0.68)"><Harbour /></g></Missing>
        <g transform="scale(0.68)" opacity={p(cue("harbour") + 12, 16)}><NoHarbour /></g>
      </g>
      <Sea y={1130} />
      <g transform={`translate(385 ${1235 + useTremor(1, 6)}) rotate(${useTremor(5, 1.4)}) scale(0.92)`}>
        <g transform={`translate(0 -40) scale(${Math.abs(turn) < 0.14 ? 0.14 : turn} 1)`}><Ila x={0} y={0} scale={0.88} arm={24 + useTremor(3, 2)} stride={5} glow={0} /></g>
        <Rowboat />
      </g>
      {/* The eye: a harbour is in it, it blinks, and the harbour is not. It lifts off the cloth. */}
      {away < 1 && (
        <g opacity={1 - away}>
          <rect width={1080} height={1920} fill="url(#sheet)" /><Weave />
          <g transform={`translate(540 ${740 + bob}) scale(${1 + away * 0.6}) rotate(${sway})`}>
            <path d="M-400 -330 Q-60 -520 400 -340 Q-40 -440 -400 -330 Z" fill={INK} stroke={INK} strokeWidth={16} strokeLinejoin="round" transform={`translate(0 ${shut * 60})`} />
            <Eye w={450} open={Math.max(0.02, 1 - shut)}>
              <g transform={`translate(${look} 0)`}>
                <circle r={262} fill={RED} stroke={INK} strokeWidth={14} />
                <g stroke={GLOW} strokeWidth={6} strokeLinecap="round">
                  {Array.from({ length: 36 }, (_, i) => <path key={i} transform={`rotate(${i * 10})`} d={`M0 -${i % 2 ? 214 : 224} V-246`} />)}
                </g>
                <circle r={204} fill="#FFDD94" stroke={INK} strokeWidth={9} />
                <clipPath id="iris"><circle r={200} /></clipPath>
                <g clipPath="url(#iris)">
                  <g transform="translate(4 42) scale(0.43)">{missing ? <NoHarbour width={9} /> : <Harbour />}</g>
                  <path d={swell(56, 130, 14, f * 0.6)} fill="#A34F22" />
                  <path d={swell(98, 110, 12, -f * 0.6)} fill="#6B2C15" />
                </g>
              </g>
            </Eye>
          </g>
          <Sea front y={1290} />
        </g>
      )}
      <Sea front y={1270} />
    </Canvas>
  );
};

/** Small carved things for the pan the sea takes from. Each stands on y = 0, about 100 across. */
const Tree = () => <><path d="M-7 0 V-60 H7 V0 Z" fill={INK} /><path d="M0 -170 Q58 -150 48 -100 Q70 -60 0 -52 Q-70 -60 -48 -100 Q-58 -150 0 -170 Z" fill={INK} /><path d="M-22 -118 q22 14 44 0 M-28 -88 q28 16 56 0" fill="none" stroke={GLOW} strokeWidth={5} strokeLinecap="round" /></>;
const Bell = () => <><path d="M-50 -14 Q-34 -28 -32 -66 Q-28 -112 0 -114 Q28 -112 32 -66 Q34 -28 50 -14 Z" fill={INK} /><circle cy={-6} r={12} fill={INK} /><circle cy={-122} r={11} fill="none" stroke={INK} strokeWidth={8} /><path d="M-30 -38 H30" stroke={GLOW} strokeWidth={5} /></>;

const Scales = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const back = p(cue("back") - 8, 22);
  const takes = p(cue("takes") - 4, 22);
  const flame = p(-10, 16);
  const tilt = lerp(3, -5, back) + useTremor(2, 0.9);
  const a = (tilt * Math.PI) / 180, R = 300;
  const pan = (side: number) => ({ x: 540 + side * R * Math.cos(a), y: 560 + side * R * Math.sin(a) });
  const L = pan(-1), P = pan(1);
  const things = [[-88, 0.86], [4, 0.78], [92, 0.9]] as const;
  return (
    <Canvas>
      <Sheet x={540} y={480} />
      <Rays x={540} y={420} on={0.75 * flame} />
      <Weave />
      <Sea y={1110} />
      {/* The post, with the lamp as its head. */}
      <path d="M526 540 H554 L566 1240 H514 Z M440 1240 Q540 1150 640 1240 Z" fill={INK} />
      <path d="M540 620 V1130" stroke={GLOW} strokeWidth={5} strokeDasharray="26 18" strokeLinecap="round" />
      <g transform="translate(540 420)">
        <circle r={150} fill="url(#lamp)" />
        <path d="M-46 -76 H46 L64 -48 V70 L46 96 H-46 L-64 70 V-48 Z M-30 -76 q30 -58 60 0" fill="none" stroke={INK} strokeWidth={15} strokeLinejoin="round" />
        <path d={`M0 62 C-36 34 ${-20 + useTremor(3, 7)} -4 0 -40 C${20 + useTremor(4, 7)} -4 36 34 0 62 Z`} fill={RED} />
      </g>
      <g transform={`translate(540 560) rotate(${tilt})`}>
        <path d={`M${-R - 16} -10 Q0 -40 ${R + 16} -10 L${R + 16} 10 Q0 26 ${-R - 16} 10 Z`} fill={INK} />
        <circle r={17} fill={GLOW} />
      </g>
      {[L, P].map(({ x, y }, i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${swing(f, i)})`}>
          <path d="M0 0 L-172 330 M0 0 L172 330" stroke={INK} strokeWidth={7} />
          <g transform="translate(0 330)">
            {i === 0 ? (
              <g transform="scale(0.36)">
                <g opacity={1 - back}><NoHarbour width={11} /></g>
                <Harbour shown={(k) => p(cue("back") - 10 + k * 3, 14)} />
              </g>
            ) : (
              <>
                <Missing id="s2" holes={takes > 0 ? [torn(92, -72, 86 * takes, 118 * takes, "t2", 0.08)] : []}>
                  {things.map(([dx, s], k) => <g key={k} transform={`translate(${dx} 0) scale(${s})`}>{k === 0 ? <Tree /> : k === 1 ? <Bell /> : <g transform="translate(0 -4) scale(0.2)"><Rigging /><Sails /></g>}</g>)}
                </Missing>
                <g opacity={takes} transform="translate(92 -4) scale(0.18)" fill="none" stroke={INK} strokeWidth={22} strokeDasharray="50 46" strokeLinecap="round">
                  {SAILS.map((s, k) => <path key={k} d={sail(...s)} />)}
                </g>
              </>
            )}
            <path d="M-190 0 H190 Q150 62 0 66 Q-150 62 -190 0 Z" fill={INK} />
            <path d="M-150 20 Q0 54 150 20" fill="none" stroke={GLOW} strokeWidth={5} strokeDasharray="20 14" strokeLinecap="round" />
          </g>
        </g>
      ))}
      <Tag x={L.x} y={L.y + 460} on={p(cue("gives,") - 4, 10)}>given</Tag>
      <Tag x={P.x} y={P.y + 460} on={p(cue("takes") - 2, 10)} fill={RED}>taken</Tag>
      <Sea front y={1280} />
    </Canvas>
  );
};
const swing = (f: number, i: number) => Math.sin(f / 15 + i * 2) * 1.6;
const Tag = ({ x, y, on, fill = INK, children }: { x: number; y: number; on: number; fill?: string; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(-3) scale(${0.7 + 0.3 * on})`} opacity={on}>
    <path d="M-128 -48 L122 -54 L132 44 L-120 52 Z" fill={PALE} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <text y={24} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={76} fill={fill} letterSpacing="-0.02em">{children}</text>
  </g>
);

/** What somebody is looking at: a beam of light from an eye, widening to the thing seen. */
const Gaze = ({ from, to, wide, on }: { from: [number, number]; to: [number, number]; wide: number; on: number }) => {
  const dx = (to[0] - from[0]) * on, dy = (to[1] - from[1]) * on, d = Math.hypot(dx, dy) || 1;
  const nx = (-dy / d) * wide * on, ny = (dx / d) * wide * on;
  return <path d={`M${from[0]} ${from[1]} L${from[0] + dx + nx} ${from[1] + dy + ny} L${from[0] + dx - nx} ${from[1] + dy - ny} Z`} fill={PALE} opacity={0.62 * Math.min(1, on * 3)} />;
};

/** A moon with carved seas. */
const FullMoon = ({ r }: { r: number }) => (
  <g>
    <circle r={r * 1.5} fill="url(#lamp)" opacity={0.7} />
    <circle r={r} fill={PALE} stroke="#C98A45" strokeWidth={r * 0.04} />
    <path d={`M${-r * 0.5} ${-r * 0.3} q${r * 0.3} ${-r * 0.3} ${r * 0.5} 0 q${-r * 0.1} ${r * 0.3} ${-r * 0.5} 0 Z M${r * 0.05} ${r * 0.3} q${r * 0.3} ${-r * 0.35} ${r * 0.55} ${-r * 0.1} q${-r * 0.1} ${r * 0.4} ${-r * 0.55} ${r * 0.1} Z M${-r * 0.55} ${r * 0.35} q${r * 0.12} ${-r * 0.16} ${r * 0.28} 0 q${-r * 0.12} ${r * 0.16} ${-r * 0.28} 0 Z`} fill="#F0B766" />
  </g>
);

const Watchers = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const beg = p(cue("Leave") - 6, 12) - p(cue("No,") - 4, 14);
  const turn = lerp(-1, 1, p(cue("everything.") - 4, 14));
  const no = p(cue("No,") - 4, 8) - p(cue("time,"), 12);
  const bob = useTremor(1, 5);
  // The second "Maren", the second "Ila" and the second "watched" are found from the words around them.
  const ship = p(cue("ship.") - 14, 16), old = p(cue("heron,") + 8, 16), shore = p(cue("empty") - 12, 16);
  return (
    <Canvas>
      <Sheet x={560} y={640} />
      <g transform="translate(540 330)"><FullMoon r={86} /></g>
      <Weave />
      <FarSea y={690} />
      <g transform={`translate(225 ${700 + useTremor(2, 4)}) rotate(${useTremor(6, 1)}) scale(0.36)`}><Ship /></g>
      <g transform="translate(822 698) scale(0.44)"><NoHarbour width={11} /></g>
      <Sea y={1140} />
      <Gaze from={[226, 860 + bob]} to={[225, 640]} wide={175} on={ship} />
      <Gaze from={[772, 852 + bob]} to={[822, 650]} wide={215} on={shore} />
      <g transform={`translate(225 ${700 + useTremor(2, 4)}) rotate(${useTremor(6, 1)}) scale(0.36)`} opacity={ship}><Ship /></g>
      <g transform="translate(822 698) scale(0.44)" opacity={shore}><NoHarbour width={11} /></g>
      <g transform={`translate(0 ${bob})`}>
        <g transform={`translate(265 1200) rotate(${beg * 3 - ship * 2})`}>
          <g transform={`scale(${lerp(-1, 1, p(cue("So") - 6, 14)) >= 0 ? 0.95 : -0.95} 0.95)`}><Maren raise={beg * 34 * (0.8 + 0.2 * Math.sin(f / 4)) - 22} /></g>
        </g>
        <Gaze from={[466, 1022]} to={[285, 1000]} wide={165} on={old} />
        <g opacity={old}><g transform={`translate(265 1200) rotate(${-ship * 2}) scale(0.95)`}><Maren raise={-22} /></g></g>
        <Bosun x={575} y={1196} scale={0.78} flip neck={lerp(-6, 8, old) + useTremor(7, 2)} beak={0} turnKey={f * 9} />
        <g transform={`translate(765 1200) rotate(${no * -3})`}>
          <g transform={`scale(${Math.abs(turn) < 0.14 ? 0.14 : turn} 1)`}><Ila x={0} y={0} scale={0.98} arm={lerp(-8, 34, (turn + 1) / 2) + useTremor(3, 1.5)} stride={5} glow={0} /></g>
        </g>
        <g transform="translate(525 1250) scale(1.32 1.05)"><Rowboat /></g>
      </g>
      <Sea front y={1290} />
    </Canvas>
  );
};

const HomeAgain = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const lift = p(cue("Up") - 8, 16);
  const lit = p(cue("Up") + 2, 14);
  const start = cue("house") - 4, step = (cue("home.") - start) / 8;
  const shown = (i: number) => { const t = p(start + i * step, 12); return t * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, t))); };
  const wide = p(cue("Nobody") - 3, 9);
  const bite = p(cue("Nobody") + 2, 40);
  const arm = lerp(34, -4, lift) + useTremor(3, 1.3), a = (arm * Math.PI) / 180, s = 1.02;
  const boat = { x: 400, y: 1235 + useTremor(1, 5) };
  const lamp = { x: boat.x + 150 + s * (18 + 164 * Math.cos(a) + 132 * Math.sin(a)), y: boat.y - 36 + s * (-268 + 164 * Math.sin(a) - 132 * Math.cos(a)) };
  return (
    <Canvas>
      <Sheet x={540} y={760} />
      <Dark amount={0.3 * (1 - lit)} />
      <g transform="translate(890 300)">
        {/* Already going, for anyone who looks up. */}
        <Missing id="s4" holes={bite > 0 ? [torn(150, -110, 150 * bite, 150 * bite, "b4", 0.1)] : []}><FullMoon r={96} /></Missing>
      </g>
      <Rays x={lamp.x} y={lamp.y} on={lit * 0.9} />
      <Weave />
      <FarSea y={665} />
      <g transform="translate(550 660) scale(0.9)"><g opacity={0.7}><NoHarbour /></g><Harbour shown={shown} /></g>
      <Sea y={1130} />
      <g transform={`translate(${boat.x} ${boat.y}) rotate(${useTremor(5, 0.9)})`}>
        <g transform="translate(-245 -36) scale(-0.84 0.84)"><Maren raise={-20} /></g>
        <Bosun x={-25} y={-38} scale={0.62} neck={useTremor(6, 2) - 4} turnKey={f * 9} />
        <Ila x={150} y={-36} scale={s} arm={arm} stride={6} glow={lit} />
        <Rowboat />
      </g>
      {/* Three pairs of eyes, held wide open. */}
      {[RED, GLOW, "#8E3517"].map((iris, i) => (
        <g key={i} transform={`translate(${165 + i * 225} ${300 + useTremor(i, 3)}) scale(${wide})`}>
          <Eye w={92 + i} open={1}>
            <circle cy={14} r={48} fill={iris} stroke={INK} strokeWidth={6} /><circle cy={18} r={22} fill={INK} /><circle cx={12} cy={4} r={8} fill={PALE} />
          </Eye>
        </g>
      ))}
      <Sea front y={1275} />
    </Canvas>
  );
};

const Black = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const halt = cue("tide") + 8;
  const still = p(cue("tide"), 24);
  const night = p(cue("black.") - 12, 20);
  const ship = p(cue("ship") - 6, 12), town = p(cue("town") - 6, 12);
  const calm = 1 - still;
  const sky = p(cue("sky.") - 6, 12);
  const hole = lerp(0.42, 1, p(cue("stopped,") - 4, 44));
  return (
    <Canvas>
      <Sheet x={540} y={560} />
      <Dark amount={0.12 + 0.56 * night} />
      <g transform="translate(540 500)">
        <Missing id="s5" holes={[torn(lerp(330, 0, hole), lerp(-260, 0, hole), 400 * hole, 400 * hole, "m5", 0.07)]}><FullMoon r={225} /></Missing>
        <circle r={225} fill="none" stroke={PALE} strokeWidth={6} strokeDasharray="20 18" strokeLinecap="round" opacity={night * (0.5 + 0.5 * sky)} />
      </g>
      <Weave />
      <FarSea y={985} still={still} at={halt} />
      <g transform="translate(235 0)">
        <circle cy={880} r={235 * ship} fill="url(#lamp)" opacity={0.8 * (1 - night)} />
        <g transform={`translate(0 ${998 + useTremor(2, 5) * calm}) rotate(${useTremor(6, 1.2) * calm}) scale(0.44)`}><Ship up={ship * (1 - still)} /></g>
      </g>
      <g transform="translate(800 0)">
        <circle cy={930} r={260 * town} fill="url(#lamp)" opacity={0.8 * (1 - night)} />
        <g transform="translate(5 990) scale(0.55)"><Harbour /></g>
      </g>
      <g opacity={0.45 * night}><rect y={960} width={1080} height={960} fill="#1C0A06" /></g>
      <Sea front y={1255} still={still} at={halt} />
      <g transform={`translate(560 ${1245 + useTremor(1, 5) * calm}) rotate(${useTremor(5, 1.4) * calm}) scale(0.46)`}>
        <circle cx={190} cy={-300} r={330} fill="url(#lamp)" opacity={0.8} />
        <g transform="translate(-240 -40) scale(0.84)"><Maren raise={-20} /></g>
        <Bosun x={-10} y={-40} scale={0.76} flip neck={useTremor(6, 2) + sky * 14} turnKey={f * 9} />
        <Ila x={130} y={-40} scale={0.95} arm={10 + useTremor(3, 1.4)} stride={5} />
        <Rowboat />
      </g>
      <path d={`M0 1262 H1080 V1330 H0 Z`} fill={INK} opacity={still} />
    </Canvas>
  );
};

const TwoMoons = () => {
  const f = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const again = p(cue("Again,") - 4, 10), two = p(cue("two.") - 10, 20);
  const watch = p(cue("keep") - 2, 14);
  const talk = f > cue("Again,") - 3 && f < cue("two.") + 10;
  const blinkAt = cue("see");
  const blink = p(blinkAt, 5) - p(blinkAt + 6, 7);
  const lamp = { x: 432, y: 905 };
  const glance = 26 * Math.sin(f / 16);
  const sub = [..."Subscribe"].map((_, i) => p(cue("subscribe,") - 4 + i * 2, 10));
  const ghosts = [{ x: 305, y: 380, r: 150, on: 1 }, { x: 765, y: 380, r: 150, on: two }];
  return (
    <Canvas>
      <Sheet x={lamp.x} y={lamp.y} />
      <defs>
        <radialGradient id="night" gradientUnits="userSpaceOnUse" cx={lamp.x + 90} cy={lamp.y + 60} r={820}>
          <stop offset="0" stopColor="#1C0A06" stopOpacity={0} /><stop offset="0.4" stopColor="#1C0A06" stopOpacity={0.25} /><stop offset="0.85" stopColor="#1C0A06" stopOpacity={0.86} />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#night)" />
      <Weave />
      {ghosts.map(({ x, y, r, on }, i) => (
        <g key={i} transform={`translate(${x} ${y + useTremor(i + 2, 3)})`}>
          <circle r={r} fill="none" stroke={PALE} strokeWidth={7} strokeDasharray="19 17" strokeLinecap="round" opacity={on * (1 - watch * 0.6)} transform={`rotate(${f * 0.2}) scale(${0.7 + 0.3 * on})`} />
          {watch > 0 && (
            <Eye w={r + i} open={Math.max(0.03, watch - blink)} lash={0}>
              <circle cx={glance} r={78} fill={RED} stroke={INK} strokeWidth={8} /><circle cx={glance} r={36} fill={INK} /><circle cx={glance + 20} cy={-24} r={12} fill={PALE} />
            </Eye>
          )}
        </g>
      ))}
      <text x={540} y={690} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={184} letterSpacing="-0.02em" fill={palette.accent} stroke={INK} strokeWidth={14} paintOrder="stroke">
        {[..."Subscribe"].map((c, i) => <tspan key={i} opacity={sub[i]}>{c}</tspan>)}
      </text>
      <Sea y={1150} still={0.85} at={0} />
      <circle cx={lamp.x} cy={lamp.y} r={300 * (1 + 0.03 * Math.sin(f / 2.4))} fill="url(#lamp)" opacity={0.8} />
      <Ila x={235} y={1275} scale={1.08} arm={useTremor(3, 1.6)} stride={5} />
      <Bosun x={850} y={1280} scale={1.45} flip neck={lerp(8, -6, again) + useTremor(6, 1.5)} beak={talk ? 8 + 8 * Math.sin(f / 1.9) : 0} turnKey={f * 9} />
      <Sea front y={1285} still={0.85} at={0} />
    </Canvas>
  );
};

export const scenes = [Unwatched, Scales, Watchers, HomeAgain, Black, TwoMoons];
