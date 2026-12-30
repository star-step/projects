import type { ReactNode } from "react";
import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const DARK = "#170323";
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Shows its children between two frames, slammed in slightly too big. */
const Cut = ({ from, to = Infinity, children }: { from: number; to?: number; children: ReactNode }) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f >= to - from) return null;
  return <div style={{ position: "absolute", inset: 0, transform: `scale(${[1.06, 1.02][f] ?? 1})`, transformOrigin: "540px 740px" }}>{children}</div>;
};

const T = ({ x = 70, y, size, color = palette.ink, children }: { x?: number; y: number; size: number; color?: string; children: ReactNode }) => (
  <text x={x} y={y} fontSize={size} fontWeight={800} letterSpacing={size > 90 ? "-0.04em" : "-0.01em"} fill={color}>{children}</text>
);

/** The crystal ball: a disc of triangles that twinkle. */
const Crystal = ({ x, y, r }: { x: number; y: number; r: number }) => {
  const frame = useCurrentFrame();
  const n = 9, s = (2 * r) / n, h = s * 0.87, id = `c${Math.round(r)}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={id}><circle r={r} /></clipPath>
      <circle r={r} fill={palette.muted} />
      <g clipPath={`url(#${id})`}>
        {Array.from({ length: 13 }, (_, row) => Array.from({ length: 24 }, (_, c) => {
          const X = -r - s + (c * s) / 2, Y = -r - h / 2 + row * h, up = (row + c) % 2 === 0;
          const k = random(`${row}-${c}-${Math.floor((frame + row * 3 + c * 5) / 14)}`);
          return <path key={`${row}-${c}`} d={up ? `M${X} ${Y + h} L${X + s / 2} ${Y} L${X + s} ${Y + h} Z` : `M${X} ${Y} L${X + s} ${Y} L${X + s / 2} ${Y + h} Z`}
            fill={k > 0.8 ? palette.ink : k > 0.42 ? palette.accent : palette.muted} stroke={palette.bg} strokeWidth={r / 55} />;
        }))}
      </g>
    </g>
  );
};

const bulbs = [[1, 0], [6, 0.17], [12, 0.34], [18, 0.51], [25, 0.68], [38, 0.86]].flatMap(([n, k]) =>
  Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2, k })));

/** The 1907 ball: exactly 100 bulbs on a dark frame. */
const Bulbs = ({ x, y, r, lit = 100 }: { x: number; y: number; r: number; lit?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={DARK} stroke={palette.muted} strokeWidth={r * 0.05} />
    {bulbs.map((b, i) => <circle key={i} cx={Math.cos(b.a) * b.k * r} cy={Math.sin(b.a) * b.k * r} r={r * 0.052} fill={i < lit ? palette.accent : palette.muted} />)}
  </g>
);

const Opening = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const back = cue("backwards"), since = cue("since"), year = cue("1907");
  const turn = p(back + 12, 12);
  return (
    <Canvas>
      <rect x={852} y={frame >= back && frame < since ? 440 : 215} width={16} height={frame >= back && frame < since ? 840 : 1065} fill={palette.ink} />
      {/* it falls, then runs back up the mast as the word lands */}
      <Crystal x={860} y={frame < back ? lerp(640, 1080, Math.min(1, frame / back)) : lerp(1080, 690, p(back, 26)) + Math.sin(frame / 14) * 8} r={190} />
      <foreignObject x={0} y={0} width={1080} height={1920}>
        <Cut from={0} to={back}>
          <Canvas><T y={420} size={138}>TIMES</T><T y={555} size={138}>SQUARE</T><T y={760} size={230} color={palette.accent}>BALL</T></Canvas>
        </Cut>
        <Cut from={back} to={since}>
          <Canvas>
            <g transform={`translate(540 340) scale(${lerp(-1, 1, turn)} 1)`}>
              <text textAnchor="middle" fontSize={150} fontWeight={800} letterSpacing="-0.04em" fill={palette.accent}>BACKWARDS</text>
            </g>
          </Canvas>
        </Cut>
        <Cut from={since}>
          <Canvas><T y={340} size={120}>SINCE THE</T><T y={460} size={120}>FIRST ONE</T>
            {frame >= year && <T x={60} y={1190} size={250} color={palette.accent}>1907</T>}
          </Canvas>
        </Cut>
      </foreignObject>
    </Canvas>
  );
};

/** The turret at Greenwich, simplified. `ball` runs from 0 (bottom of the mast) to 1 (top). */
const Turret = ({ x, y, s, ball, hot }: { x: number; y: number; s: number; ball: number; hot: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-150} y={-330} width={300} height={330} fill={palette.muted} />
    <rect x={-172} y={-350} width={344} height={30} fill={palette.ink} />
    {[-1, 1].map((k) => <path key={k} d="M-32 0 V-150 A32 32 0 0 1 32 -150 V0 Z" transform={`translate(${k * 72} -70)`} fill={DARK} />)}
    <path d="M-120 -350 C-130 -440 -40 -455 0 -500 C40 -455 130 -440 120 -350 Z" fill={DARK} stroke={palette.ink} strokeWidth={8} />
    <rect x={-7} y={-900} width={14} height={410} fill={palette.ink} />
    <path d="M-46 -905 H46 M0 -950 V-890" stroke={palette.ink} strokeWidth={12} />
    <circle cy={lerp(-545, -825, ball)} r={58} fill={hot ? palette.accent : palette.ink} />
  </g>
);

const Greenwich = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const year = cue("1833"), drop = cue("dropping"), every = cue("daily"), one = cue("one");
  const sweep = p(0, Math.max(20, year - 6));
  const fall = Math.min(1, Math.max(0, (frame - drop) / 12)) ** 2;
  return (
    <>
      <Cut from={0} to={year}>
        <Canvas>
          <T y={360} size={150}>A CLOCK</T><T y={500} size={150} color={palette.accent}>FOR SHIPS</T>
          <circle cx={540} cy={880} r={300} fill={DARK} stroke={palette.ink} strokeWidth={26} />
          {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-7} y={-262} width={14} height={i % 3 ? 26 : 50} fill={i % 3 ? palette.muted : palette.ink} transform={`translate(540 880) rotate(${i * 30})`} />)}
          <g transform="translate(540 880)" strokeLinecap="round">
            <line y2={-140} stroke={palette.ink} strokeWidth={26} transform={`rotate(${30 * sweep})`} />
            <line y2={-215} stroke={palette.accent} strokeWidth={18} transform={`rotate(${360 * sweep})`} />
          </g>
          <circle cx={540} cy={880} r={24} fill={palette.accent} />
        </Canvas>
      </Cut>
      <Cut from={year}>
        <Canvas>
          <Turret x={760} y={1270} s={1.08} ball={frame < drop ? p(year, 24) : 1 - fall} hot={frame >= drop} />
          <T x={60} y={420} size={250} color={palette.accent}>1833</T>
          {frame >= cue("Greenwich") && frame < every && <T y={560} size={84}>GREENWICH</T>}
          {frame >= every && <><T y={560} size={84}>EVERY DAY</T></>}
          {frame >= one && <><T y={840} size={230}>1:00</T><T y={920} size={64} color={palette.accent}>o'clock</T></>}
        </Canvas>
      </Cut>
    </>
  );
};

const Ship = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-210 0 H230 L170 90 H-160 Z" fill={DARK} stroke={palette.ink} strokeWidth={8} />
    {[-100, 20, 130].map((m, i) => <g key={m}><rect x={m - 5} y={-300 + (i === 1 ? -30 : 0)} width={10} height={300 + (i === 1 ? 30 : 0)} fill={palette.ink} />
      {[0, 1].map((j) => <path key={j} d={`M${m - 48} ${-270 + j * 120} H${m + 48} Q${m + 74} ${-220 + j * 120} ${m + 52} ${-165 + j * 120} H${m - 52} Q${m - 26} ${-220 + j * 120} ${m - 48} ${-270 + j * 120} Z`} fill={palette.ink} />)}
    </g>)}
    <path d="M230 0 L310 -50" stroke={palette.ink} strokeWidth={10} />
  </g>
);

const Water = ({ y }: { y: number }) => {
  const frame = useCurrentFrame();
  return <path d={`${Array.from({ length: 28 }, (_, i) => `${i ? "L" : "M"}${i * 40} ${y + Math.sin(frame / 9 + i * 0.8) * 9}`).join(" ")} V1280 H0 Z`} fill={palette.muted} />;
};

const Signal = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const signal = cue("by"), now = cue("instant"), landing = cue("landing"), nothing = cue("nothing");
  const top = 440, bottom = 1130;
  const y = frame < now ? top : frame < landing ? top + 70 * p(now, 30) : lerp(top + 70, bottom, Math.min(1, (frame - landing) / 9) ** 2);
  return (
    <>
      <Cut from={0} to={signal}>
        <Canvas>
          <T y={350} size={140}>SET YOUR</T><T y={490} size={140} color={palette.accent}>CLOCKS</T>
          <Turret x={870} y={1150} s={0.55} ball={1} hot />
          <Ship x={330} y={1080 + Math.sin(frame / 11) * 8} s={1.05} />
          <Water y={1150} />
        </Canvas>
      </Cut>
      <Cut from={signal}>
        <Canvas>
          <rect x={832} y={230} width={16} height={1050} fill={palette.ink} />
          <rect x={690} y={1255} width={300} height={25} fill={palette.ink} />
          <line x1={70} x2={690} y1={top} y2={top} stroke={frame >= now ? palette.accent : palette.muted} strokeWidth={8} strokeDasharray="22 16" strokeDashoffset={-frame * 2} />
          <circle cx={840} cy={y} r={125} fill={frame >= now && frame < landing ? palette.accent : palette.ink} />
          {frame < now && <T y={390} size={120}>SIGNAL?</T>}
          {frame >= now && <><T x={62} y={400} size={210} color={palette.accent}>NOW</T><T y={520} size={60}>as it starts to fall</T></>}
          {frame >= landing && <T y={1090} size={100} color={palette.ink}>LANDING</T>}
          {frame >= nothing && <><T y={1200} size={100} color={palette.muted}>NOTHING</T><rect x={62} y={1052} width={lerp(0, 480, p(nothing, 8))} height={16} fill={palette.accent} /></>}
        </Canvas>
      </Cut>
    </>
  );
};

const Burst = ({ x, y, r, t, color }: { x: number; y: number; r: number; t: number; color: string }) => {
  if (t < 0 || t > 1) return null;
  const k = 1 - (1 - t) ** 3;
  return <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth={12} strokeLinecap="round" opacity={Math.min(1, (1 - t) * 3)}>
    {Array.from({ length: 14 }, (_, i) => <line key={i} x1={r * k * 0.45} x2={r * k} transform={`rotate(${(i * 360) / 14})`} />)}
  </g>;
};

const Tower = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-120} y={-560} width={240} height={560} fill={DARK} stroke={palette.ink} strokeWidth={8} />
    <rect x={-138} y={-585} width={276} height={30} fill={palette.ink} />
    {Array.from({ length: 32 }, (_, i) => <rect key={i} x={-92 + (i % 4) * 50} y={-520 + Math.floor(i / 4) * 63} width={32} height={40} fill={random(`w${i}`) > 0.4 ? palette.accent : palette.muted} />)}
  </g>
);

const Fireworks = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const fire = cue("fireworks"), banned = cue("banned");
  const live = frame < banned;
  return (
    <Canvas>
      <Tower x={540} y={1280} s={0.95} />
      {live && Array.from({ length: 9 }, (_, i) => <Burst key={i} x={[230, 850, 540, 190, 840, 400, 700, 260, 800][i]} y={[760, 700, 560, 1000, 960, 640, 820, 620, 1080][i]} r={150 + (i % 3) * 25} t={((frame + 12 + i * 11) % 50) / 40} color={i % 2 ? palette.ink : palette.accent} />)}
      {live && frame < fire && <T y={330} size={130}>NEW YORK</T>}
      {live && frame >= fire && <T x={62} y={340} size={160} color={palette.accent}>FIREWORKS</T>}
      {!live && <>
        {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={130 + i * 56} cy={620 + random(`e${i}`) * 200 + (frame - banned) * (3 + random(`f${i}`) * 4)} r={8} fill={palette.muted} opacity={Math.max(0, 1 - (frame - banned) / 40)} />)}
        <g transform={`translate(540 470) rotate(-6) scale(${lerp(1.5, 1, p(banned, 6))})`}>
          <rect x={-460} y={-140} width={920} height={250} fill={palette.accent} />
          <text textAnchor="middle" y={62} fontSize={220} fontWeight={800} letterSpacing="-0.04em" fill={palette.bg}>BANNED</text>
        </g>
      </>}
    </Canvas>
  );
};

const FirstBall = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const pound = cue("700"), hundred = cue("100"), but = cue("This"), bottom = cue("bottom"), lit = cue("1908");
  const k = Math.min(1, Math.max(0, (frame - but) / (bottom - but)));
  const on = frame >= lit;
  return (
    <>
      <Cut from={0} to={but}>
        <Canvas>
          <rect x={532} y={480} width={16} height={200} fill={palette.ink} />
          <Bulbs x={540} y={900 + Math.sin(frame / 12) * 10} r={340} lit={frame < hundred ? 0 : Math.round(100 * p(hundred, 20))} />
          {frame < hundred
            ? <T x={62} y={400} size={210} color={frame >= pound ? palette.accent : palette.ink}>{frame >= pound ? "700 LB" : "SO..."}</T>
            : <T x={62} y={390} size={172} color={palette.accent}>100 BULBS</T>}
        </Canvas>
      </Cut>
      <Cut from={but}>
        <Canvas>
          <rect x={792} y={220} width={16} height={760} fill={palette.ink} />
          <Bulbs x={800} y={lerp(330, 870, k)} r={110} />
          <T y={350} size={110}>LANDING</T>
          <T y={465} size={110} color={palette.accent}>= SIGNAL</T>
          <rect x={70} y={980} width={940} height={300} fill={DARK} stroke={palette.ink} strokeWidth={10} />
          <text x={540} y={1222} textAnchor="middle" fontSize={270} fontWeight={800} fill={on && frame - lit !== 3 ? palette.accent : "#4A2560"}>1908</text>
          {on && Array.from({ length: 9 }, (_, i) => <line key={i} x1={110 + i * 60} x2={110 + i * 60} y1={955} y2={955 - 60 * p(lit, 8) * (0.7 + 0.3 * Math.sin(frame / 4 + i))} stroke={palette.accent} strokeWidth={10} strokeLinecap="round" />)}
        </Canvas>
      </Cut>
    </>
  );
};

const Today = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const heavy = cue("12,000"), falls = cue("falls"), by = cue("By"), start = cue("start"), early = cue("early");
  const k = Math.min(1, Math.max(0, (frame - falls) / (by - falls)));
  const px = 50; // one foot
  return (
    <>
      <Cut from={0} to={falls}>
        <Canvas>
          <Bulbs x={205} y={1160 - 2.5 * px} r={2.5 * px} />
          <Crystal x={685} y={1160 - 6.25 * px} r={6.25 * px * lerp(0.85, 1, p(0, 10))} />
          <rect x={70} y={1160} width={940} height={10} fill={palette.ink} />
          <T x={125} y={1235} size={54}>1907</T><T x={610} y={1235} size={54}>TODAY</T>
          {frame < heavy ? <T y={400} size={180}>TODAY</T> : <T x={62} y={400} size={205} color={palette.accent}>12,350 LB</T>}
        </Canvas>
      </Cut>
      <Cut from={falls} to={by}>
        <Canvas>
          <rect x={832} y={215} width={16} height={1065} fill={palette.ink} />
          <Crystal x={840} y={lerp(380, 1090, k)} r={165} />
          <T x={56} y={760} size={400} color={palette.accent}>{Math.round(60 * (1 - k))}</T>
          <T y={870} size={90}>SECONDS</T>
        </Canvas>
      </Cut>
      <Cut from={by}>
        <Canvas>
          <rect x={892} y={215} width={16} height={1065} fill={palette.ink} />
          <Crystal x={900} y={lerp(410, 1130, Math.min(1, Math.max(0, (frame - by) / 110)))} r={105} />
          <T y={300} size={62}>sailors' rule</T>
          <T x={64} y={450} size={170} color={palette.accent}>11:59</T>
          <T y={1060} size={62}>Times Square</T>
          <T x={64} y={1210} size={170}>12:00</T>
          <g opacity={p(start, 6)}>
            <path d={`M130 960 V${lerp(960, 540, p(start, 14))}`} stroke={palette.accent} strokeWidth={18} />
            <path d="M85 575 L130 505 L175 575 Z" fill={palette.accent} opacity={p(start + 8, 6)} />
          </g>
          {frame >= early && <><T x={220} y={730} size={120}>1 MINUTE</T><T x={220} y={850} size={120} color={palette.accent}>EARLY</T></>}
        </Canvas>
      </Cut>
    </>
  );
};

const Hat = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-150 -20 C-170 -170 170 -170 150 -20 Z" fill={palette.ink} />
    <path d="M-175 -65 Q0 -20 175 -65 L160 30 Q0 75 -160 30 Z" fill={palette.ink} stroke={palette.bg} strokeWidth={9} />
  </g>
);

/** A plain figure with both arms up. */
const Cheer = ({ x, y, s, at, hat, fill }: { x: number; y: number; s: number; at: number; hat: number; fill: string }) => {
  const frame = useCurrentFrame();
  const up = useProgress()(at, 8), w = Math.sin(frame / 4 + x) * 8 * up;
  return (
    <g transform={`translate(${x} ${y - Math.abs(Math.sin(frame / 6 + x)) * 22 * up}) scale(${s})`}>
      {[-1, 1].map((k) => <line key={k} x1={k * 75} y1={-190} x2={k * lerp(110, 150, up)} y2={lerp(-40, -400, up) + w * k} stroke={fill} strokeWidth={48} strokeLinecap="round" />)}
      <path d="M-105 0 V-140 Q-105 -230 0 -230 Q105 -230 105 -140 V0 Z" fill={fill} />
      <circle cy={-310} r={82} fill={fill} />
      {hat > 0 && <Hat x={0} y={lerp(-640, -385, hat)} s={0.62} />}
    </g>
  );
};

const End = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const cheer = cue("cheer"), moves = cue("moves"), wrong = cue("wrong"), sailor = cue("sailor"), sub = cue("Subscribe"), trace = cue("trace");
  const back = p(trace, 40), k = back * 0.72;
  const quad = (a: number, b: number, c: number) => (1 - k) ** 2 * a + 2 * k * (1 - k) * b + k * k * c;
  const qx = quad(900, 560, 190), qy = quad(690, 1020, 793);
  return (
    <>
      <Cut from={0} to={sub}>
        <Canvas>
          {Array.from({ length: 40 }, (_, i) => <rect key={i} x={random(`x${i}`) * 1040} y={210 + ((random(`y${i}`) * 1000 + frame * (4 + random(`v${i}`) * 5)) % 1020)} width={16} height={26} fill={i % 3 ? palette.muted : palette.accent} transform={`rotate(${0})`} opacity={p(cheer, 8)} />)}
          {[[205, 0.85], [875, 0.85], [540, 1.2]].map(([x, s], i) => <Cheer key={x} x={x} y={1280} s={s} at={cheer + i * 2} hat={i === 2 ? p(sailor - 4, 9) : 0} fill={i === 2 ? palette.accent : palette.muted} />)}
          <rect x={0} y={210} width={1080} height={280} fill={palette.bg} />
          {frame < moves && <T x={62} y={400} size={200}>IT MOVED!</T>}
          {frame >= moves && frame < sailor && <T x={62} y={400} size={152} color={frame >= wrong ? palette.accent : palette.ink}>NOT WRONG</T>}
          {frame >= sailor && <T x={62} y={410} size={236} color={palette.accent}>SAILOR</T>}
        </Canvas>
      </Cut>
      <Cut from={sub}>
        <Canvas>
          <T x={58} y={420} size={208} color={palette.accent}>Subscribe</T>
          {/* the ball travels back along the rope to its starting point */}
          <path d="M900 690 Q560 1020 190 793" fill="none" stroke={palette.muted} strokeWidth={14} strokeDasharray="4 30" strokeLinecap="round" />
          <Turret x={190} y={1270} s={0.62} ball={0.8} hot={back > 0.95} />
          <g transform={`translate(${qx} ${qy + Math.sin(frame / 10) * 8}) rotate(${-120 * back})`}><Crystal x={0} y={0} r={115} /></g>
          <T x={470} y={1130} size={68}>TODAY'S CRAZE,</T>
          <T x={470} y={1210} size={68} color={palette.accent}>FIRST STORY</T>
        </Canvas>
      </Cut>
    </>
  );
};

export const scenes = [Opening, Greenwich, Signal, Fireworks, FirstBall, Today, End];
