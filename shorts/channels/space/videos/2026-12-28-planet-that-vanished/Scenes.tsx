import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import type { ReactNode } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { Giant, HeadOn, RATIO, Ring, Sky, Star } from "./Space3D";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const PLANET = "#8FC7FF";
const HIDDEN = "#C9A4FF";

const Note = ({ y = 1262, children }: { y?: number; children: ReactNode }) => (
  <div style={{ position: "absolute", left: 70, right: 70, top: y - 18, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);

/** Share of the star's disc hidden by the planet when their centres are `d` star radii apart. */
const hidden = (d: number) => {
  const p = RATIO;
  if (d >= 1 + p) return 0;
  if (d <= 1 - p) return p * p;
  const a = Math.acos((d * d + p * p - 1) / (2 * d * p));
  const b = Math.acos((d * d + 1 - p * p) / (2 * d));
  return (p * p * a + b - 0.5 * Math.sqrt(4 * d * d - (1 + d * d - p * p) ** 2)) / Math.PI;
};

/** Perspective camera that may move, always looking at `target`. */
const Eye = ({ at, target = [0, 0, 0] }: { at: [number, number, number]; target?: [number, number, number] }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...at);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  return null;
};

/** The planet, black against its star, slides off the edge into the dark. Same scale for both. */
const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const R = 860, cy = -40;
  const gone = cue("vanished");
  const y = interpolate(frame, [0, gone - 22, gone + 6], [-0.62, -0.74, -1.2], clamp);
  const x = interpolate(frame, [0, gone + 6], [-0.42, 0.16], clamp);
  return (
    <>
      <Sky seed="a" />
      <HeadOn px={R} cy={cy}>
        <Star grain={44} />
        <mesh position={[x, y, 3]}>
          <sphereGeometry args={[RATIO, 64, 48]} />
          <meshBasicMaterial color={palette.bg} transparent opacity={interpolate(frame, [gone - 2, gone + 8], [1, 0], clamp)} />
        </mesh>
      </HeadOn>
      <Line at={gone} y={1110} size={150} color={palette.accent}>Vanished</Line>
      <Note>Star and planet to the same scale</Note>
    </>
  );
};

/** One lap lasts as long as the count from day 0 to day 8. */
const Lap = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const start = cue("close");
  const end = cue("days");
  const lap = interpolate(frame, [start, end], [0, 1], clamp) + Math.min(0, frame - start) * 0.004 + Math.max(0, frame - end) * 0.008;
  const a = 0.9 - lap * Math.PI * 2;
  const r = 2.5;
  const turn = -0.25 + (frame / frames) * 0.4;
  return (
    <>
      <Sky seed="b" />
      <AbsoluteFill>
        <ThreeCanvas width={1080} height={1920} flat camera={{ fov: 50, position: [0, 5, 10] }}>
          <Eye at={[Math.sin(turn) * 11.4, 5.4, Math.cos(turn) * 11.4]} target={[0, -0.9, 0]} />
          <ambientLight intensity={0.12} />
          <pointLight intensity={60} color="#FFE0BC" />
          <Star radius={0.95} grain={20} />
          <Ring radius={r} color={PLANET} opacity={0.55} width={0.014} />
          <Giant radius={0.3} position={[Math.cos(a) * r, 0, Math.sin(a) * r]} />
        </ThreeCanvas>
      </AbsoluteFill>
      <Line at={cue("about")} y={330} size={104}>1,000 light-years</Line>
      <Line at={cue("away")} y={425} size={54} weight={500}>from Earth</Line>
      <div style={{ opacity: p(start) }}>
        <Line at={start} y={1140} size={120} color={palette.accent}>Day {Math.floor(interpolate(frame, [start, end], [0, 8], clamp))}</Line>
      </div>
      <Note>Sizes and distances not to scale</Note>
    </>
  );
};

const DISC = 330, DISC_Y = 580;

/** Planet and star to scale; the curve below is the light left over at each moment. */
const Dip = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const b = 0.12;
  const x = interpolate(frame, [0, cue("dim") + 10, frames], [-1.35, 0.75, 1.4], clamp);
  const points: string[] = [];
  for (let u = -1.35; u <= x; u += 0.01) points.push(`${540 + u * DISC},${1010 + hidden(Math.hypot(u, b)) * 11000}`);
  return (
    <>
      <Sky seed="c" />
      <HeadOn px={DISC} cy={DISC_Y}>
        <Star />
        <directionalLight position={[0, 0, -5]} intensity={1} />
        <mesh position={[x, -b, 3]}>
          <sphereGeometry args={[RATIO, 48, 32]} />
          <meshBasicMaterial color={Math.abs(x) > 1.05 ? "#241B22" : palette.bg} />
        </mesh>
      </HeadOn>
      <Canvas>
        <line x1={95} x2={985} y1={1010} y2={1010} stroke={palette.muted} strokeWidth={3} strokeDasharray="4 14" />
        <line x1={540 + x * DISC} x2={540 + x * DISC} y1={DISC_Y + b * DISC + 45} y2={1005 + hidden(Math.hypot(x, b)) * 11000} stroke={PLANET} strokeWidth={2} opacity={0.5} />
        <polyline points={points.join(" ")} fill="none" stroke={palette.accent} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={540 + x * DISC} cy={1010 + hidden(Math.hypot(x, b)) * 11000} r={14} fill={palette.ink} />
      </Canvas>
      <Line at={0} y={1185} size={54}>Brightness of the star</Line>
      <Note>Star and planet to scale, dip enlarged</Note>
    </>
  );
};

const YEARS = [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
/** The measured drift, 0.16 star radii a year, set to clear the edge in 2026. */
const offset = (i: number) => 0.1 + 0.16 * i;

const Slide = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const step = cue("2026") / 7;
  const pass = Math.min(7, Math.floor(frame / step));
  const t = Math.min(1, (frame - pass * step) / step);
  const x = -1.32 + t * 2.64;
  return (
    <>
      <Sky seed="d" />
      <HeadOn px={DISC} cy={DISC_Y}>
        <Star />
        <mesh position={[x, -offset(pass), 3]}>
          <sphereGeometry args={[RATIO, 48, 32]} />
          <meshBasicMaterial color={offset(pass) > 1.1 || Math.abs(x) > 1.05 ? "#4A3A44" : palette.bg} />
        </mesh>
      </HeadOn>
      <Canvas>
        {YEARS.slice(0, pass + 1).map((year, i) => {
          const y = DISC_Y + offset(i) * DISC;
          return <line key={year} x1={540 - 1.32 * DISC} x2={540 + (i === pass ? x : 1.32) * DISC} y1={y} y2={y}
            stroke={i === pass ? palette.ink : PLANET} strokeWidth={i === pass ? 4 : 2.5} opacity={i === pass ? 0.9 : 0.55} strokeDasharray="10 9" />;
        })}
        {YEARS.slice(0, pass + 1).map((year, i) => {
          const left = 80 + i * 116;
          const points = Array.from({ length: 81 }, (_, k) => k / 80).filter((k) => i < pass || k <= t)
            .map((k) => `${left + k * 108},${1085 + hidden(Math.hypot(-1.32 + k * 2.64, offset(i))) * 9000}`);
          return (
            <g key={year}>
              <polyline points={points.join(" ")} fill="none" stroke={palette.accent} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
              <text x={left + 54} y={1222} textAnchor="middle" fontSize={36} fontWeight={i === pass ? 800 : 500} fill={i === pass ? palette.ink : palette.muted}>{year}</text>
            </g>
          );
        })}
      </Canvas>
      <Note y={1276}>Illustrated: one crossing for each year</Note>
    </>
  );
};

/** Side view: Earth is far to the right, and looks along the dashed line. */
const Tilt = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const tilt = 0.55 * p(cue("tilting"), 40);
  const r = 2.3;
  const a = -0.9 + frame * 0.055;
  const miss = p(cue("misses"));
  return (
    <>
      <Sky seed="e" />
      <AbsoluteFill>
        <ThreeCanvas width={1080} height={1920} flat camera={{ fov: 50, position: [0, 2, 10] }}>
          <Eye at={[0.4 - (frame / frames) * 0.8, 1.7, 11.5]} target={[0, -0.7, 0]} />
          <ambientLight intensity={0.15} />
          <pointLight intensity={60} color="#FFE0BC" />
          <Star radius={0.72} grain={20} />
          <mesh position={[1.85, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.012, 0.012, 2.3, 8]} />
            <meshBasicMaterial color={palette.ink} />
          </mesh>
          <group rotation={[0, 0, 0]}><Ring radius={r} color={palette.muted} opacity={0.45} dashed /></group>
          <group rotation={[0, 0, -tilt]}>
            <Ring radius={r} color={PLANET} opacity={0.9} width={0.018} />
            <Giant radius={0.22} position={[Math.cos(a) * r, 0, -Math.sin(a) * r]} />
          </group>
        </ThreeCanvas>
      </AbsoluteFill>
      <Line at={0} y={330} size={104}>Still there</Line>
      <Line at={cue("misses")} y={1170} size={84} color={palette.accent}>It misses the star</Line>
      <div style={{ position: "absolute", left: 720, top: 740, width: 290, whiteSpace: "nowrap", textAlign: "right", fontSize: 44, fontWeight: 800, opacity: p(cue("Earth")) }}>to Earth →</div>
      <div style={{ opacity: 0.6 + 0.4 * miss }}><Note>Tilt exaggerated, not to scale</Note></div>
    </>
  );
};

/** Two tilted orbits whose axes swing round, as a top's axis does. */
const Tops = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const seen = p(cue("second"), 24);
  const wobble = p(cue("wobble") - 20, 30);
  const spin = Math.max(0, frame - cue("pulls")) * 0.045;
  const orbit = (phase: number, tilt: number) => {
    const axis = new THREE.Vector3(Math.sin(tilt) * Math.cos(phase), Math.cos(tilt), Math.sin(tilt) * Math.sin(phase));
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  };
  const a = frame * 0.06, c = 2 + frame * 0.03;
  const inner = 1.75, outer = 2.75;
  return (
    <>
      <Sky seed="f" />
      <AbsoluteFill>
        <ThreeCanvas width={1080} height={1920} flat camera={{ fov: 50, position: [0, 4, 11] }}>
          <Eye at={[0, 4.6, 12.2]} target={[0, -0.75, 0]} />
          <ambientLight intensity={0.15} />
          <pointLight intensity={60} color="#FFE0BC" />
          <Star radius={0.62} grain={20} />
          <group quaternion={orbit(spin, 0.24)}>
            <Ring radius={inner} color={PLANET} width={0.018} opacity={0.9} />
            <mesh><cylinderGeometry args={[0.016, 0.016, 3.6 * Math.max(0.001, wobble), 8]} /><meshBasicMaterial color={PLANET} /></mesh>
            <Giant radius={0.2} position={[Math.cos(a) * inner, 0, -Math.sin(a) * inner]} />
          </group>
          <group quaternion={orbit(spin + Math.PI, 0.17)}>
            <Ring radius={outer} color={HIDDEN} width={0.018} opacity={0.9 * seen} dashed />
            <mesh><cylinderGeometry args={[0.016, 0.016, 4.6 * Math.max(0.001, wobble), 8]} /><meshBasicMaterial color={HIDDEN} /></mesh>
            <mesh position={[Math.cos(c) * outer, 0, -Math.sin(c) * outer]} scale={Math.max(0.001, seen)}>
              <sphereGeometry args={[0.24, 14, 10]} />
              <meshBasicMaterial color={HIDDEN} wireframe />
            </mesh>
          </group>
        </ThreeCanvas>
      </AbsoluteFill>
      <Line at={cue("second")} y={320} size={88} color={HIDDEN}>A second planet</Line>
      <Line at={cue("nobody")} y={410} size={54} weight={500}>never seen directly</Line>
      <Note>Tilts exaggerated, not to scale</Note>
    </>
  );
};

/** The planet climbs back onto the star while the years count forward. */
const Return = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  // It touches the star's edge just as the count reaches the earliest return date.
  const y = interpolate(frame, [cue("baby"), cue("watch"), frames], [-1.32, -1.09, -0.72], clamp);
  const x = -0.5 + (frame / frames) * 0.65;
  const X = (year: number) => 130 + ((year - 2026) / 50) * 820;
  const walk = interpolate(frame, [cue("baby"), cue("watch")], [2026, 2056], clamp);
  return (
    <>
      <Sky seed="g" />
      <HeadOn px={DISC} cy={DISC_Y}>
        <Star />
        <mesh position={[x, y, 3]}>
          <sphereGeometry args={[RATIO, 48, 32]} />
          <meshBasicMaterial color={Math.hypot(x, y) > 1.05 ? "#4A3A44" : palette.bg} />
        </mesh>
      </HeadOn>
      <Canvas>
        <line x1={X(2026)} x2={X(2076)} y1={1130} y2={1130} stroke={palette.muted} strokeWidth={8} strokeLinecap="round" />
        <line x1={X(2056)} x2={X(2056) + (X(2076) - X(2056)) * p(cue("thirty"), 40)} y1={1130} y2={1130} stroke={palette.accent} strokeWidth={26} opacity={p(cue("thirty"), 6)} />
        <circle cx={X(walk)} cy={1130} r={20} fill={palette.ink} />
        <g textAnchor="middle" fontSize={50} fontWeight={800} fill={palette.ink}>
          <text x={X(2026)} y={1212}>2026</text>
          <text x={X(2056)} y={1212} opacity={p(cue("thirty"))}>2056</text>
          <text x={X(2076)} y={1212} opacity={p(cue("fifty"))}>2076</text>
          <text x={(X(2056) + X(2076)) / 2} y={1085} fill={palette.accent} opacity={p(cue("fifty"))} fontSize={46}>expected back</text>
          <text x={Math.min(X(walk), 480)} y={1085} fontSize={46} opacity={p(cue("baby"))}>age {Math.floor(walk - 2026)}</text>
        </g>
      </Canvas>
      <Note>Return dates are estimates</Note>
    </>
  );
};

export const scenes = [Opening, Lap, Dip, Slide, Tilt, Tops, Return];
