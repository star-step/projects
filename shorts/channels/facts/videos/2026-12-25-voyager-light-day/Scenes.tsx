import { random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";

const Stars = ({ speed = 1 }: { speed?: number }) => {
  const frame = useCurrentFrame();
  return (
    <g fill={palette.ink}>
      {Array.from({ length: 90 }, (_, i) => {
        const depth = 0.3 + random(`d${i}`) * 0.7;
        const y = (random(`y${i}`) * 1920 + frame * speed * depth) % 1920;
        return <circle key={i} cx={random(`x${i}`) * 1080} cy={y} r={depth * 2.6} opacity={depth * 0.6} />;
      })}
    </g>
  );
};

/** Dish, body, long magnetometer boom and power-source arm, seen from the side. */
const Voyager = ({ x, y, scale, tilt = -18 }: { x: number; y: number; scale: number; tilt?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${scale})`} strokeLinecap="round" fill="none">
    <path d="M30 20 L300 120" stroke={palette.muted} strokeWidth={6} />
    <path d="M-30 25 L-150 110" stroke={palette.muted} strokeWidth={8} />
    <path d="M-150 110 l-46 32" stroke={palette.accent} strokeWidth={26} />
    <path d="M40 30 L120 -20" stroke={palette.muted} strokeWidth={8} />
    <rect x={112} y={-44} width={40} height={34} rx={5} fill={palette.muted} />
    <rect x={-48} y={0} width={96} height={48} rx={6} fill={palette.accent} />
    <path d="M-120 -62 Q0 40 120 -62 Z" fill={palette.ink} />
    <path d="M-40 -62 L0 -128 L40 -62" stroke={palette.ink} strokeWidth={6} />
    <circle cx={0} cy={-130} r={11} fill={palette.accent} />
  </g>
);

const Earth = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g>
    <clipPath id="earth"><circle cx={x} cy={y} r={r} /></clipPath>
    <circle cx={x} cy={y} r={r} fill="#3E7CD6" />
    <g clipPath="url(#earth)" fill="#63B77C">
      <ellipse cx={x - r * 0.45} cy={y - r * 0.35} rx={r * 0.5} ry={r * 0.32} transform={`rotate(-25 ${x} ${y})`} />
      <ellipse cx={x + r * 0.45} cy={y + r * 0.3} rx={r * 0.34} ry={r * 0.5} />
    </g>
  </g>
);

const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const zoom = 1 / (1 + frame / 28);
  const p = useProgress();
  return (
    <>
      <Canvas>
        <Stars speed={5} />
        <Voyager x={540} y={640} scale={0.35 + 2.4 * zoom} tilt={-18 + frame * 0.08} />
      </Canvas>
      <div style={{ opacity: p(cue("24") - 4, 6) }}>
        <Line at={cue("24") - 4} y={1010} size={190} color={palette.accent}>24 hours</Line>
        <Line at={cue("hours") + 6} y={1150} size={56} weight={500}>at the speed of light</Line>
      </div>
    </>
  );
};

const Journey = () => {
  const cue = useCue();
  const p = useProgress();
  const travel = p(cue("1977"), cue("lightday") - cue("1977"));
  const year = Math.round(1977 + travel * 49);
  const vy = 1080 - travel * 640;
  return (
    <>
      <Canvas>
        <Stars speed={2} />
        <line x1={730} y1={1090} x2={730} y2={vy} stroke={palette.accent} strokeWidth={6} strokeDasharray="4 22" strokeLinecap="round" />
        <Earth x={730} y={1130} r={80} />
        <Voyager x={730} y={vy} scale={0.85} />
      </Canvas>
      <div style={{ position: "absolute", left: 80, top: 660, fontSize: 150, fontWeight: 800, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>{year}</div>
      <div style={{ opacity: p(cue("first")), position: "absolute", left: 86, top: 860, fontSize: 60, fontWeight: 800, color: palette.accent, lineHeight: 1.05 }}>1 light-day<br />from Earth</div>
    </>
  );
};

/** Bar lengths are to scale: 8.3 minutes against 24 hours. */
const Scale = () => {
  const cue = useCue();
  const p = useProgress();
  const full = 900;
  return (
    <>
      <Canvas>
        <Stars />
        <rect x={90} y={520} width={Math.max(5, (full * 8.3) / 1440) * p(cue("Sunlight"))} height={90} fill={palette.accent} />
        <rect x={90} y={860} width={full * p(cue("Voyager"), 50)} height={90} rx={6} fill={palette.accent} />
      </Canvas>
      <div style={{ position: "absolute", left: 90, top: 410, fontSize: 66, fontWeight: 800, opacity: p(cue("Sunlight")) }}>Sun to Earth</div>
      <div style={{ position: "absolute", left: 125, top: 533, fontSize: 56, fontWeight: 500, opacity: p(cue("eight")) }}>8 minutes</div>
      <div style={{ position: "absolute", left: 90, top: 750, fontSize: 66, fontWeight: 800, opacity: p(cue("Voyager")) }}>Earth to Voyager 1</div>
      <div style={{ position: "absolute", left: 90, top: 975, fontSize: 56, fontWeight: 500, opacity: p(cue("26")) }}>24 hours: 26,000,000,000 km</div>
    </>
  );
};

const Hello = () => {
  const cue = useCue();
  const p = useProgress();
  const out = p(cue("hello"), 40);
  const back = p(cue("reply"), 40);
  const top = 480, bottom = 1090;
  const y = back > 0 ? top + (bottom - top) * back : bottom - (bottom - top) * out;
  return (
    <>
      <Canvas>
        <Stars />
        <line x1={300} y1={top} x2={300} y2={bottom} stroke={palette.muted} strokeWidth={5} strokeDasharray="3 20" strokeLinecap="round" />
        <Voyager x={300} y={top - 60} scale={0.8} />
        <Earth x={300} y={bottom + 50} r={90} />
        <g opacity={p(cue("hello"), 5)}>
          {[0, 1, 2].map((i) => <circle key={i} cx={300} cy={y} r={22 + i * 24} fill="none" stroke={palette.accent} strokeWidth={8} opacity={1 - i * 0.3} />)}
        </g>
      </Canvas>
      <div style={{ position: "absolute", left: 480, top: 660, opacity: p(cue("hello")) }}>
        <div style={{ fontSize: 60, fontWeight: 500 }}>“Hello” up</div>
        <div style={{ fontSize: 110, fontWeight: 800, color: palette.accent }}>1 day</div>
      </div>
      <div style={{ position: "absolute", left: 480, top: 890, opacity: p(cue("reply")) }}>
        <div style={{ fontSize: 60, fontWeight: 500 }}>“Hello” back</div>
        <div style={{ fontSize: 110, fontWeight: 800, color: palette.accent }}>+1 day</div>
      </div>
    </>
  );
};

/** Areas are to scale: 68 KB against a 3 MB photo. */
const Memory = () => {
  const cue = useCue();
  const p = useProgress();
  const photo = 640, voyager = photo * Math.sqrt(68 / 3000);
  const grow = p(cue("photo"), 24);
  return (
    <>
      <Canvas>
        <Stars />
        <g opacity={1 - p(cue("68") - 8, 8)}><Voyager x={540} y={760} scale={1.7} /></g>
        <g opacity={grow}>
          <rect x={220} y={520} width={photo} height={photo} rx={28} fill={palette.muted} />
          <circle cx={690} cy={680} r={62} fill={palette.ink} />
          <path d="M220 1070 L430 800 L570 960 L680 850 L860 1050 V1132 Q860 1160 832 1160 H248 Q220 1160 220 1132 Z" fill={palette.bg} />
        </g>
        <rect x={260} y={560} width={voyager} height={voyager} rx={10} fill={palette.accent} opacity={p(cue("68"))} />
      </Canvas>
      <Line at={cue("68")} y={350} size={150} color={palette.accent}>68 KB</Line>
      <Line at={cue("memory")} y={460} size={52} weight={500}>all of Voyager’s memory</Line>
      <Line at={cue("phone")} y={1225} size={52} weight={500}>one phone photo, about 3 MB</Line>
    </>
  );
};

const Leaving = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const calling = frame >= cue("calling");
  const t = frame / frames;
  const x = 420 + t * 260, y = 860 - t * 330;
  return (
    <Canvas>
      <Stars speed={3} />
      <Voyager x={x} y={y} scale={2.1 - t * 1.1} />
      {calling && [0, 1, 2].map((i) => {
        const r = ((frame - cue("calling")) * 9 + i * 130) % 390;
        return <circle key={i} cx={x} cy={y} r={120 + r} fill="none" stroke={palette.accent} strokeWidth={7} opacity={1 - r / 390} />;
      })}
    </Canvas>
  );
};

export const scenes = [Opening, Journey, Scale, Hello, Memory, Leaving];
