import type { ReactNode } from "react";
import { useMemo } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { Ball, cloud, COLS, Frame, Glow, H, Person, pictureCloud, Points, PX, ROWS, Skies, Telescope, TV_H, TV_W, TvWall, View, W, type V3 } from "./Stars3D";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = { ...clamp, easing: Easing.inOut(Easing.cubic) };

const Note = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top: 1236, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);
/** Dark edges, so that text and captions stay readable over stars. */
const Shade = ({ top = 470, bottom = 1130 }: { top?: number; bottom?: number }) => (
  <>
    {top > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: top, background: `linear-gradient(${palette.bg} 70%, transparent)` }} />}
    <div style={{ position: "absolute", left: 0, right: 0, top: bottom, bottom: 0, background: `linear-gradient(transparent, ${palette.bg} 110px)` }} />
  </>
);
const Count = ({ y, size, color = palette.ink, children }: { y: number; size: number; color?: string; children: ReactNode }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: y - size / 2, textAlign: "center", fontSize: size, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.03em", color, fontVariantNumeric: "tabular-nums" }}>{children}</div>
);
/** Moves the camera so that the point it faces sits at canvas height `y`. */
const lift = (d: number, y: number) => ((y - 960) * d) / PX;

const Picture = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const stars = useMemo(() => pictureCloud(60000), []);
  const out = interpolate(frame, [0, Math.min(cue("million") + 6, frames - 14)], [0, 1], smooth);
  const d = Math.exp(interpolate(out, [0, 1], [Math.log(5), Math.log(35)])) + Math.max(0, frame - cue("million")) * 0.01;
  const y = lift(d, 820), x = (1 - out) * 0.9 - frame * 0.002;
  return (
    <>
      <View from={[x, y, d]} to={[x, y, 0]}>
        <Points of={stars} />
        <Frame color={palette.ink} />
      </View>
      <Shade top={interpolate(out, [0, 1], [500, 430])} bottom={interpolate(out, [0.6, 1], [1090, 1205], clamp)} />
      <Line at={-14} y={250} size={92}>One picture</Line>
      <Line at={cue("300") - 3} y={360} size={118} color={palette.accent}>300 million stars</Line>
      <Note>Illustration, not the NASA image</Note>
    </>
  );
};

const Years = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const years = interpolate(frame, [0, Math.min(cue("half") + 8, frames - 8)], [0.02, 9.5], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const stars = years >= 9.5 ? 300_000_000 : Math.floor((years * 300_000_000) / 9.5);
  const angle = years * Math.PI * 2;
  const back = useMemo(() => cloud(900, "back", (_, r) => [(r("x") - 0.5) * 60, (r("y") - 0.5) * 70, -30], (s) => 0.03 + s ** 8 * 0.1), []);
  const R = 4.3, spot = (a: number): V3 => [Math.sin(a) * R, 0, Math.cos(a) * R];
  const d = 27, tilt = 0.5;
  const up = lift(d, 745);
  return (
    <>
      <View from={[0, up, d]} to={[0, up, 0]}>
        <Points of={back} opacity={0.6} />
        <group rotation={[tilt, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[R, 0.022, 8, 200]} /><meshBasicMaterial color="#5B4C78" /></mesh>
          <Glow radius={0.85} color="#FFB45E" />
          {Array.from({ length: 36 }, (_, i) => {
            const a = angle - (i + 1) * 0.045;
            return a > 0 && <mesh key={i} position={spot(a)}><sphereGeometry args={[0.13 * (1 - i / 36), 12, 10]} /><meshBasicMaterial color={palette.accent} transparent opacity={0.8 * (1 - i / 36)} /></mesh>;
          })}
          <group position={spot(angle)}><Ball radius={0.56} sun={spot(angle + Math.PI)} sea="#2F6FD6" land="#5FA860" turn={frame * 0.05} /></group>
        </group>
      </View>
      <Line at={-14} y={250} size={84}>One star a second</Line>
      <Count y={370} size={136} color={palette.accent}>{stars.toLocaleString("en-US")}</Count>
      <Count y={1145} size={104}>{years.toFixed(1)} years</Count>
      <Note>Sizes and distances not to scale</Note>
    </>
  );
};

const Tiles = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const stars = useMemo(() => pictureCloud(26000), []);
  const n = interpolate(frame, [0, Math.min(cue("28") + 4, frames - 16)], [1, 28], clamp);
  const cells = Math.floor(n), now = Math.min(27, cells - 1);
  const d = 40, k = 0.8, up = lift(d, 960);
  const tileX = (i: number) => (((i % 7) + 0.5) / 7 - 0.5) * W, tileY = (i: number) => (0.5 - (Math.floor(i / 7) + 0.5) / 4) * H;
  const px = (PX / d) * k, cx = 540, cy = 670;
  const join = useProgress()(cue("into") - 6, 16);
  const aim = (tileX(now) / W) * 0.35;
  return (
    <>
      <View from={[0, up, d]} to={[0, up, 0]}>
        <directionalLight position={[-14, 16, 20]} intensity={3.6} /><ambientLight intensity={0.25} />
        <group position={[0, ((960 - cy) / px) * k, 0]} scale={k}><Points of={stars} cells={cells} /></group>
        <group position={[0, ((960 - 1119) / px) * k, 0]} rotation={[0.3, 0.45 + frame * 0.002, -aim * 0.5]} scale={0.7}><Telescope /></group>
      </View>
      <Canvas>
        {Array.from({ length: 28 }, (_, i) => {
          const w = (W / 7) * px, h = (H / 4) * px;
          return <rect key={i} x={cx + tileX(i) * px - w / 2 + 2} y={cy - tileY(i) * px - h / 2 + 2} width={w - 4} height={h - 4} fill="none"
            stroke={i === now && join < 0.1 ? palette.accent : "#8374A6"} strokeWidth={i === now && join < 0.1 ? 6 : 2} opacity={(i < cells ? 1 : 0.35) * (1 - join)} />;
        })}
        <rect x={cx - (W * px) / 2} y={cy - (H * px) / 2} width={W * px} height={H * px} fill="none" stroke={palette.ink} strokeWidth={6} opacity={join} />
      </Canvas>
      <Line at={cue("less") - 4} y={232} size={92} color={palette.accent}>Less than a day</Line>
      <Count y={345} size={92}>{cells} {cells === 1 ? "view" : "views"}</Count>
      <Note>Illustration. Tile layout simplified</Note>
    </>
  );
};

const Wall = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const stars = useMemo(() => pictureCloud(26000), []);
  const back = interpolate(frame, [cue("see") - 8, Math.min(cue("televisions") + 8, frames - 10)], [0, 1], smooth);
  const wide = COLS * TV_W, tall = ROWS * TV_H;
  const d = Math.exp(interpolate(back, [0, 1], [Math.log(8.5), Math.log(120)])) - frame * 0.004;
  // The floor stays at y 1190.
  const up = lift(d, 1190), side = interpolate(back, [0, 1], [3.2, 0]) + frame * 0.002;
  const px = PX / d;
  return (
    <>
      <View from={[side, up, d]} to={[side, up, 0]} far={600}>
        <directionalLight position={[-20, 40, 50]} intensity={2.6} /><ambientLight intensity={0.5} />
        <TvWall />
        <group position={[0, tall / 2, 0.1]} scale={[wide / W, tall / H, 1]}><Points of={stars} max={26} min={1.5} /></group>
        <group position={[3.2, 0, 1.2]}><Person color="#FFF3DC" /></group>
        <mesh position={[0, -10, 0]}><boxGeometry args={[400, 20, 8]} /><meshStandardMaterial color="#1B1428" /></mesh>
      </View>
      <Shade top={interpolate(back, [0.85, 1], [600, 440], clamp)} bottom={1200} />
      <Line at={cue("10") - 6} y={250} size={96}>10 billion pixels</Line>
      <Line at={cue("1,200") - 4} y={355} size={100} color={palette.accent}>1,200+ 4K TVs</Line>
      <Canvas>
        <g opacity={interpolate(back, [0.9, 1], [0, 1], clamp)}>
          <circle cx={540 + (3.2 - side) * px} cy={1190 - 0.9 * px} r={42} fill="none" stroke={palette.accent} strokeWidth={5} />
        </g>
      </Canvas>
      <Note>55-inch TVs and person to scale</Note>
    </>
  );
};

const Eyes = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const N = 245; // 245 x 245 = 60,025 skies
  // Exactly 4,500 stars, spread evenly over half a sphere and flattened into one round sky.
  const sky = useMemo(() => cloud(4500, "sky", (_, r) => {
    const z = r("z"), a = r("a") * Math.PI * 2, q = (Math.acos(z) / (Math.PI / 2)) * 0.45;
    return [Math.cos(a) * q, Math.sin(a) * q, 0.001];
  }, (s) => 0.0035 + s ** 10 * 0.008), []);
  const out = interpolate(frame, [cue("need") - 8, Math.min(cue("60,000") + 34, frames - 10)], [0, 1], smooth);
  const unit = Math.exp(interpolate(out, [0, 1], [Math.log(880), Math.log(860 / N)]));
  const d = PX / unit, up = lift(d, 780);
  const spin = frame * 0.0012;
  const show = interpolate(unit, [60, 200], [0, 1], clamp);
  const R = Math.max(0.46 * unit, 13);
  return (
    <>
      <View from={[0, up, d]} to={[0, up, 0]} far={4000}>
        <Skies n={N} unit={unit} opacity={interpolate(out, [0, 0.06], [0, 1], clamp)} accent={palette.accent} />
        <group rotation={[0, 0, spin]}>{show > 0 && <Points of={sky} opacity={show} min={2.4} />}</group>
      </View>
      <Canvas>
        <circle cx={540} cy={780} r={R} fill={unit < 60 ? palette.bg : "none"} fillOpacity={interpolate(unit, [4, 60], [1, 0], clamp)} stroke={palette.accent} strokeWidth={5} />
        {unit < 40 && <circle cx={540} cy={780} r={5} fill={palette.accent} />}
      </Canvas>
      <Shade top={400} bottom={out > 0 ? interpolate(out, [0, 0.05, 0.9, 1], [1215, 1090, 1090, 1215], clamp) : 1215} />
      {frame < cue("need")
        ? <><Line at={-14} y={222} size={72}>One dark night sky</Line><Line at={cue("4,500") - 4} y={305} size={92} color={palette.accent}>4,500 stars</Line></>
        : <Line at={cue("60,000") - 4} y={265} size={108} color={palette.accent}>60,000+ skies</Line>}
      <Note>Drawn: {frame < cue("need") ? "exactly 4,500 dots" : "60,025 skies, 245 by 245"}</Note>
    </>
  );
};

const Galaxy = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const disc = useMemo(() => cloud(46000, "gal", (i, r) => {
    const g = (k: string) => (r(k + "1") + r(k + "2") + r(k + "3") - 1.5) / 1.5;
    if (i % 4 === 0) { const s = 1.5 * r("q") ** 0.7; return [g("x") * s * 1.7, g("y") * s, g("z") * s * 1.1]; }
    const q = 0.7 + 5.3 * r("q") ** 0.8, arm = Math.floor(r("m") * 4) * (Math.PI / 2);
    const a = arm + Math.log(q / 0.7) * 2.7 + g("a") * 0.62;
    return [Math.cos(a) * q, g("y") * 0.18, Math.sin(a) * q];
  }, (s) => 0.022 + s ** 12 * 0.07), []);
  const d = 39 - frame * 0.012, up = lift(d, 645);
  const lit = p(cue("one") - 4, 14);
  const dots = p(cue("This") - 10, 24);
  return (
    <>
      <View from={[0, up, d]} to={[0, up, 0]}>
        <group rotation={[0.5, 0, 0.14]}><group rotation={[0, frame * 0.005, 0]}><Points of={disc} opacity={0.75} /></group></group>
      </View>
      <Line at={-14} y={232} size={84}>Our whole galaxy</Line>
      <Line at={cue("100") - 4} y={330} size={96} color={palette.accent}>100+ billion stars</Line>
      <Canvas>
        {Array.from({ length: 300 }, (_, i) => {
          const x = 105 + (i % 30) * 30, y = 955 + Math.floor(i / 30) * 20, mine = i === 137;
          const on = Math.min(1, Math.max(0, dots * 40 - (i % 30)));
          return mine ? null : <circle key={i} cx={x} cy={y} r={7 * on} fill="#6D5F92" />;
        })}
        <circle cx={105 + 17 * 30} cy={955 + 4 * 20} r={7 * dots + 11 * lit} fill={lit > 0.01 ? palette.accent : "#6D5F92"} stroke={palette.bg} strokeWidth={5 * lit} />
      </Canvas>
      <Line at={cue("one") - 2} y={1178} size={56}>At most 1 in 300</Line>
      <Note>Galaxy is an illustration</Note>
    </>
  );
};

const Next = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const sub = cue("Subscribe") - 3;
  const field = useMemo(() => cloud(9000, "next", (_, r) => {
    const x = (r("x") - 0.5) * 34, y = (r("y") - 0.5) * 44, z = -4 - r("z") * 40;
    return [x, y, z];
  }, (s) => 0.035 + s ** 12 * 0.22), []);
  const near = interpolate(frame, [cue("flickers") - 6, cue("planets") + 4], [0, 1], smooth);
  const since = frame - cue("flickers") + 6;
  const flick = since > 0 && since < 46 ? Math.abs(Math.sin(since * 0.42)) * (1 - since / 46) : 0;
  const d = 22 - near * 6 - frame * 0.004, up = lift(d, 820);
  const a = -0.9 + frame * 0.028, R = 2.35;
  const spot: V3 = [Math.sin(a) * R, 0, Math.cos(a) * R];
  const grow = interpolate(near, [0.35, 1], [0, 1], clamp);
  return (
    <>
      <View from={[0, up, d]} to={[0, up, 0]}>
        <Points of={field} opacity={1 - 0.45 * near} />
        <group scale={0.16 + 0.84 * near + flick * 0.35}><Glow radius={1} color="#FF9A78" strength={0.8 + flick} /></group>
        <group rotation={[0.28, 0, 0.12]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[R, 0.018, 8, 160]} /><meshBasicMaterial color={palette.accent} transparent opacity={0.6 * grow} /></mesh>
          <group position={spot} scale={Math.max(0.001, grow)}><Ball radius={0.36} sun={[-spot[0], 0, -spot[2]]} sea="#7B5BD0" land="#C79BEA" turn={frame * 0.03} /></group>
        </group>
      </View>
      <Shade top={470} bottom={1130} />
      {frame < sub
        ? <><Line at={-14} y={250} size={84}>Next: flickers</Line><Line at={cue("hidden") - 4} y={355} size={100} color={palette.accent}>Hidden planets</Line></>
        : <><Line at={sub} y={285} size={186} color={palette.accent}>Subscribe</Line><Line at={cue("one") - 4} y={425} size={64}>So much in one small patch</Line></>}
      <Note>Illustration, not to scale</Note>
    </>
  );
};

export const scenes: (() => ReactNode)[] = [Picture, Years, Tiles, Wall, Eyes, Galaxy, Next];
