import { interpolate, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";

const SUN = "#FF9D1C";
const GLOW = "#FFD27A";
const SNOW = "#FFFFFF";
const DUSK = "#A9CBE2";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = (t: number) => t * t * (3 - 2 * t);

const Sun = ({ x, y, r, rays = 12 }: { x: number; y: number; r: number; rays?: number }) => {
  const frame = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${frame * 0.4})`} stroke={SUN} strokeWidth={r * 0.13} strokeLinecap="round">
        {Array.from({ length: rays }, (_, i) => <line key={i} x1={r * 1.25} x2={r * (1.5 + 0.06 * Math.sin(frame / 7 + i * 2))} y1={0} y2={0} transform={`rotate(${(i * 360) / rays})`} />)}
      </g>
      <circle r={r} fill={SUN} />
    </g>
  );
};

const Earth = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 50})`}>
    <circle r={50} fill="#2467A8" />
    <path d="M-34 -30Q-12 -46 4 -34Q10 -20 -6 -14Q-10 4 -24 2Q-42 -8 -34 -30Z M10 0Q32 -10 38 8Q32 32 16 36Q4 22 10 0Z" fill="#7CC576" />
  </g>
);

const Snowfall = ({ until }: { until: number }) => {
  const frame = useCurrentFrame();
  return (
    <g fill={SNOW}>
      {Array.from({ length: 46 }, (_, i) => {
        const y = (i * 197 + frame * (4 + (i % 4))) % until;
        return <circle key={i} cx={((i * 353) % 1080) + Math.sin(frame / 20 + i) * 18} cy={y} r={6 + (i % 3) * 3} />;
      })}
    </g>
  );
};

const Pine = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-10} y={-30} width={20} height={34} fill="#5A3B2A" />
    {[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(0 ${-30 - i * 58}) scale(${1 - i * 0.2})`}>
        <path d="M-84 0L0 -110L84 0Z" fill="#1E5A56" />
        <path d="M-32 -68L0 -110L32 -68Q14 -54 0 -66Q-16 -54 -32 -68Z" fill={SNOW} />
      </g>
    ))}
  </g>
);

const Opening = () => {
  const cue = useCue();
  const p = useProgress();
  const near = p(cue("closest") - 6, 30);
  return (
    <>
      <Canvas>
        <rect width={1080} height={1920} fill={palette.muted} />
        <Sun x={540} y={560 + near * 60} r={130 + near * 150} />
        <Snowfall until={1140} />
        <path d="M0 1080Q260 990 560 1060T1080 1030V1920H0Z" fill={SNOW} />
        <Pine x={170} y={1110} s={1.25} />
        <Pine x={930} y={1100} s={1.5} />
        <g transform="translate(500 1130)">
          <rect x={-130} y={-170} width={260} height={170} fill={palette.accent} />
          <path d="M-170 -160L0 -290L170 -160Z" fill={palette.ink} />
          <path d="M-184 -166Q-176 -196 -140 -210L0 -318L140 -210Q176 -196 184 -166Q150 -160 128 -184Q90 -196 70 -222Q30 -240 0 -262Q-40 -230 -76 -212Q-110 -180 -140 -172Q-166 -152 -184 -166Z" fill={SNOW} />
          <rect x={-96} y={-120} width={66} height={62} fill={GLOW} />
          <path d="M-63 -120V-58M-96 -89H-30" stroke={palette.ink} strokeWidth={6} />
          <rect x={30} y={-116} width={62} height={116} fill={palette.ink} />
        </g>
        <g transform="translate(745 1180)">
          <circle cy={-46} r={56} fill={DUSK} /><circle cy={-128} r={40} fill={DUSK} />
          <path d="M-36 -98Q0 -84 36 -98L34 -82Q0 -68 -34 -82Z" fill={palette.accent} />
          <circle cx={-13} cy={-136} r={5} fill={palette.ink} /><circle cx={13} cy={-136} r={5} fill={palette.ink} />
          <path d="M0 -128L34 -120L0 -116Z" fill={SUN} />
        </g>
      </Canvas>
    </>
  );
};

/** Earth's orbit to scale: a circle of radius a, with the Sun off centre by 1.67 percent of a. */
const Orbit = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const a = 390, cx = 540, cy = 760, sunY = cy - a * 0.0167;
  const go = ease(interpolate(frame, [cue("away") + 4, cue("July") + 8], [0, 1], clamp));
  const angle = -Math.PI / 2 + go * Math.PI + Math.sin(frame / 14) * 0.012;
  const ex = cx + a * Math.cos(angle), ey = cy + a * Math.sin(angle);
  const jan = p(cue("147")), jul = p(cue("5"));
  const tag = { position: "absolute" as const, left: 0, right: 0, textAlign: "center" as const, fontWeight: 800, fontSize: 66, lineHeight: 1 };
  const label = (top: number, n: string, o: number, color: string) => (
    <div style={{ position: "absolute", left: 572, top, opacity: o, color }}>
      <div style={{ fontSize: 124, fontWeight: 800, lineHeight: 0.95, letterSpacing: "-0.04em" }}>{n}</div>
      <div style={{ fontSize: 46, fontWeight: 800 }}>million km</div>
    </div>
  );
  return (
    <>
      <Canvas>
        <circle cx={cx} cy={cy} r={a} fill="none" stroke={palette.muted} strokeWidth={8} />
        <line x1={cx} x2={cx} y1={sunY} y2={sunY - (sunY - (cy - a)) * jan} stroke={palette.accent} strokeWidth={10} />
        <line x1={cx} x2={cx} y1={sunY} y2={sunY + (cy + a - sunY) * jul} stroke={palette.ink} strokeWidth={10} />
        <Sun x={cx} y={sunY} r={56} />
        <Earth x={ex} y={ey} r={40} />
      </Canvas>
      <div style={{ ...tag, top: 238, color: palette.accent }}>January</div>
      <div style={{ ...tag, top: 1206, opacity: p(cue("July")) }}>July</div>
      {label(440, "147", jan, palette.accent)}
      {label(835, "152", jul, palette.ink)}
      <div style={{ position: "absolute", left: 70, width: 260, top: 235, fontSize: 34, fontWeight: 500, lineHeight: 1.15 }}>Orbit to scale. Sun and Earth enlarged.</div>
    </>
  );
};

/** 13 hops, each the Earth to Moon distance, along a 5 million km line. */
const Hops = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const { frames } = useTiming();
  const p = useProgress();
  const n = 13, x0 = 90, w = 900 / n, y = 960;
  const end = Math.min(cue("Moon") + 8, frames - 12);
  const t = interpolate(frame, [2, end], [0.4, n], clamp);
  const arc = 150;
  return (
    <>
      <Canvas>
        <line x1={x0} x2={x0 + 900} y1={y} y2={y} stroke={palette.muted} strokeWidth={12} strokeLinecap="round" />
        {Array.from({ length: n }, (_, i) => {
          const s = Math.min(1, Math.max(0, t - i));
          return <path key={i} d={`M${x0 + i * w} ${y}Q${x0 + (i + 0.5) * w} ${y - arc * 2} ${x0 + (i + 1) * w} ${y}`} pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - s}
            fill="none" stroke={i === 0 ? palette.accent : palette.ink} strokeWidth={10} strokeLinecap="round" opacity={s > 0 ? 1 : 0} />;
        })}
        <Earth x={x0} y={y + 6} r={46} />
        {(() => { const s = t >= n ? 1 : t % 1; const i = t >= n ? n - 1 : Math.floor(t); return (
          <g transform={`translate(${x0 + (i + s) * w} ${y - 4 * arc * s * (1 - s)})`}>
            <circle r={27} fill="#F6F1E4" stroke={palette.ink} strokeWidth={6} /><circle cx={-8} cy={-6} r={6} fill={DUSK} /><circle cx={9} cy={7} r={4} fill={DUSK} />
          </g>); })()}
      </Canvas>
      <Line at={-20} y={330} size={120}>5 million km</Line>
      <div style={{ position: "absolute", left: 0, right: 0, top: 440, textAlign: "center", fontSize: 280, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.05em", color: palette.accent, opacity: p(cue("13") - 2, 8) }}>13×</div>
      <Line at={cue("distance")} y={1115} size={70}>Earth to the Moon</Line>
      <Line at={cue("distance")} y={1195} size={36} weight={500}>Distances to scale. Earth and Moon enlarged.</Line>
    </>
  );
};

/** 100 squares of July sunlight, and 7 more for January. */
const Sunlight = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const s = 72, x0 = 300, bottom = 1262;
  return (
    <>
      <Canvas>
        {Array.from({ length: 107 }, (_, i) => {
          const extra = i >= 100;
          const g = extra ? p(cue("7") - 2 + (i - 100) * 3, 10) : p(-10 + Math.floor(i / 10) * 3, 10);
          const pulse = 1 + 0.07 * Math.sin(frame / 8 - (i % 10) * 0.5 - Math.floor(i / 10) * 0.5);
          return <circle key={i} cx={x0 + (i % 10) * s + s / 2} cy={bottom - Math.floor(i / 10) * s - s / 2 - (extra ? 14 : 0)} r={27 * g * pulse} fill={extra ? palette.accent : SUN} />;
        })}
      </Canvas>
      <Line at={cue("7") - 2} y={310} size={200} color={palette.accent}>+7%</Line>
      <div style={{ position: "absolute", left: 70, width: 220, top: 860, fontSize: 70, fontWeight: 800, lineHeight: 1 }}>July<div style={{ fontSize: 100 }}>100</div></div>
      <div style={{ position: "absolute", left: 830, top: 455, fontSize: 45, fontWeight: 800, color: palette.accent, opacity: p(cue("7")), whiteSpace: "nowrap", lineHeight: "72px" }}>January</div>
    </>
  );
};

/** Side view of the globe on a northern winter day. Sunlight comes from the left. */
const Tilt = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const cx = 610, cy = 790, R = 310;
  const deg = 23.4 * ease(interpolate(frame, [cue("tilted") - 4, cue("tilted") + 24], [0, 1], clamp));
  const th = (deg * Math.PI) / 180;
  const n = [Math.sin(th), -Math.cos(th)], e = [Math.cos(th), Math.sin(th)];
  const lat = (phi: number) => {
    const f = (phi * Math.PI) / 180, c = [cx + R * Math.sin(f) * n[0], cy + R * Math.sin(f) * n[1]], h = R * Math.cos(f);
    const t = -(R * Math.sin(f) * n[0]) / e[0];
    const at = (k: number) => [c[0] + e[0] * k, c[1] + e[1] * k];
    return { a: at(-h), m: at(t), b: at(h) };
  };
  const band = (phi: number, o: number) => {
    const { a, m, b } = lat(phi);
    return (
      <g strokeWidth={24} strokeLinecap="butt" opacity={o}>
        <line x1={a[0]} y1={a[1]} x2={m[0]} y2={m[1]} stroke={SUN} />
        <line x1={m[0]} y1={m[1]} x2={b[0]} y2={b[1]} stroke="#6F8FB3" />
      </g>
    );
  };
  const north = p(cue("north")), south = p(cue("south"));
  const side = { position: "absolute" as const, fontWeight: 800, lineHeight: 1 };
  return (
    <>
      <Canvas>
        <clipPath id="globe"><circle cx={cx} cy={cy} r={R} /></clipPath>
        <g stroke={SUN} strokeWidth={14} strokeLinecap="round">
          {Array.from({ length: 7 }, (_, i) => {
            const y = cy - 270 + i * 90, stop = cx - Math.sqrt(R * R - (y - cy) ** 2) - 24;
            return <line key={i} x1={0} x2={stop} y1={y} y2={y} strokeDasharray="70 46" strokeDashoffset={-frame * 5 - i * 30} />;
          })}
        </g>
        <g clipPath="url(#globe)">
          <rect x={cx - R} y={cy - R} width={R} height={2 * R} fill="#3E8FD0" />
          <rect x={cx} y={cy - R} width={R} height={2 * R} fill={palette.ink} />
          <line x1={cx - e[0] * R} y1={cy - e[1] * R} x2={cx + e[0] * R} y2={cy + e[1] * R} stroke={palette.bg} strokeWidth={5} strokeDasharray="16 14" />
          {band(50, 0.25 + 0.75 * north)}
          {band(-50, 0.25 + 0.75 * south)}
        </g>
        {[1, -1].map((s) => <line key={s} x1={cx + s * n[0] * (R + 6)} y1={cy + s * n[1] * (R + 6)} x2={cx + s * n[0] * (R + 80)} y2={cy + s * n[1] * (R + 80)} stroke={palette.accent} strokeWidth={16} strokeLinecap="round" />)}
      </Canvas>
      <Line at={-20} y={275} size={92} color={palette.accent}>{frame < cue("tilted") - 4 ? "Why the cold?" : "23.4° tilt"}</Line>
      <div style={{ ...side, left: 70, top: 385, fontSize: 60, opacity: north }}>North</div>
      <div style={{ ...side, left: 70, top: 450, fontSize: 44, fontWeight: 500, opacity: p(cue("days")) }}>short days</div>
      <div style={{ ...side, left: 70, top: 1130, fontSize: 60, opacity: south }}>South</div>
      <div style={{ ...side, left: 70, top: 1195, fontSize: 44, fontWeight: 500, opacity: p(cue("summer")) }}>long days</div>
    </>
  );
};

/** The orbit is stretched so that the change of speed shows. The day bars are to scale. */
const Speed = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const a = 390, ec = 0.5, b = a * Math.sqrt(1 - ec * ec) * 0.62, cx = 540, cy = 480;
  const pos = (f: number) => {
    const M = (f / 95) * 2 * Math.PI - 0.9;
    let E = M;
    for (let i = 0; i < 12; i++) E -= (E - ec * Math.sin(E) - M) / (1 - ec * Math.cos(E));
    return [cx - a * Math.cos(E), cy + b * Math.sin(E)];
  };
  const [ex, ey] = pos(frame);
  const bar = (y: number, days: number, start: number, color: string) => {
    const shown = Math.floor(interpolate(frame, [start, start + 28], [0, Math.ceil(days)], clamp));
    return Array.from({ length: shown }, (_, i) => <rect key={i} x={75 + i * 9.9} y={y} width={7 * Math.min(1, days - i)} height={88} fill={color} />);
  };
  const w = cue("northern"), s = cue("Summer");
  const row = (top: number, name: string, value: string, o: number, ov: number, color: string) => (
    <div style={{ position: "absolute", left: 75, right: 75, top, display: "flex", justifyContent: "space-between", fontSize: 68, fontWeight: 800, lineHeight: 1, color }}>
      <span style={{ opacity: o }}>{name}</span><span style={{ opacity: ov }}>{value}</span>
    </div>
  );
  return (
    <>
      <Canvas>
        <ellipse cx={cx} cy={cy} rx={a} ry={b} fill="none" stroke={palette.muted} strokeWidth={8} />
        <Sun x={cx - a * ec} y={cy} r={62} />
        {Array.from({ length: 9 }, (_, i) => { const [x, y] = pos(frame - (i + 1) * 1.3); return <circle key={i} cx={x} cy={y} r={24 - i * 2.2} fill={palette.accent} opacity={0.5 - i * 0.05} />; })}
        <Earth x={ex} y={ey} r={38} />
        {bar(905, 89, w, palette.ink)}
        {bar(1125, 93.6, s, palette.accent)}
      </Canvas>
      <Line at={-20} y={752} size={36} weight={500}>Orbit stretched: illustration</Line>
      {row(828, "Winter", "89 days", p(w), p(cue("89")), palette.ink)}
      {row(1048, "Summer", "93.6 days", p(s), p(cue("94")), palette.accent)}
    </>
  );
};

const Ending = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const sub = p(cue("Subscribe"), 12);
  const up = ease(interpolate(frame, [0, frames * 0.8], [0, 1], clamp));
  const strip = [["Winter", 89, palette.accent], ["Autumn", 89.8, palette.ink], ["Spring", 92.8, palette.ink], ["Summer", 93.6, palette.ink]] as const;
  const show = p(cue("shortest") - 6, 6) * (1 - p(cue("Subscribe") - 8, 8));
  const branch = (x: number, y: number, len: number, ang: number, depth: number): string => {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    const here = `M${x} ${y}L${x2} ${y2}`;
    return depth === 0 ? here : here + branch(x2, y2, len * 0.72, ang - 0.42, depth - 1) + branch(x2, y2, len * 0.7, ang + 0.36, depth - 1);
  };
  return (
    <>
      <Canvas>
        <rect width={1080} height={1920} fill={palette.bg} />
        <Sun x={540} y={1130 - up * 170} r={150} />
        <path d="M0 1090Q300 1010 620 1080T1080 1040V1920H0Z" fill={DUSK} />
        <path d="M0 1170Q340 1090 700 1170T1080 1140V1920H0Z" fill={SNOW} />
        <path d={branch(880, 1190, 120, -Math.PI / 2 + Math.sin(frame / 25) * 0.015, 4)} fill="none" stroke={palette.ink} strokeWidth={13} strokeLinecap="round" />
        <Snowfall until={1150} />
      </Canvas>
      <div style={{ position: "absolute", left: 80, right: 80, top: 290, opacity: show }}>
        {strip.map(([name, days, color], i) => (
          <div key={name} style={{ display: "flex", alignItems: "center", height: 104, opacity: p(cue("shortest") - 6 + i * 3, 8), color, fontWeight: 800, fontSize: 52 }}>
            <span style={{ width: 235 }}>{name}</span>
            <span style={{ width: days * 5.3, height: 62, background: color }} />
            <span style={{ marginLeft: 16 }}>{days}</span>
          </div>
        ))}
      </div>
      <Line at={0} y={245} size={62}>{frame < cue("Subscribe") - 8 ? (frame < cue("shortest") - 6 ? "Winter feels endless" : "Days in each northern season") : ""}</Line>
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", fontSize: 184, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, color: palette.accent, opacity: sub, transform: `translateY(${(1 - sub) * 60}px)` }}>Subscribe</div>
      <Line at={cue("true")} y={640} size={64}>feels true, but it isn’t</Line>
    </>
  );
};

export const scenes = [Opening, Orbit, Hops, Sunlight, Tilt, Speed, Ending];
