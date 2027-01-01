import { ThreeCanvas } from "@remotion/three";
import { useMemo, type ReactNode } from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { LAND } from "./land";

export type V3 = [number, number, number];
export const SUN = new THREE.Vector3(-0.72, 0.38, 0.58).normalize();
/** Canvas point to world point: one world unit is one canvas pixel. */
export const at = (x: number, y: number, z = 0): V3 => [x - 540, 960 - y, z];

export const Space = ({ seed, drift = 0.12, children }: { seed: string; drift?: number; children: ReactNode }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 150 }, (_, i) => {
          const r = 0.7 + random(`${seed}r${i}`) ** 5 * 2.3;
          return <circle key={i} cx={(random(`${seed}x${i}`) * 1100 + frame * drift * r) % 1100} cy={random(`${seed}y${i}`) * 1920} r={r} fill="#E8FBFF" opacity={0.12 + random(`${seed}o${i}`) * 0.45} />;
        })}
      </svg>
      <ThreeCanvas width={1080} height={1920} flat orthographic camera={{ zoom: 1, position: [0, 0, 4000], near: 1, far: 9000 }}>
        <ambientLight intensity={0.25} />
        <directionalLight position={SUN.clone().multiplyScalar(3000).toArray()} intensity={3.4} />
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const NOISE = `
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.07 + 9.1; a *= 0.5; } return s; }`;
const BALL = `varying vec3 vN; varying vec3 vP; varying vec2 vU; void main() { vN = normalize(mat3(modelMatrix) * normal); vP = normalize(position); vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Enceladus: bright ice, old craters in the north, four blue cracks at the south pole. `cut` opens the front right quarter. */
export const Moon = ({ radius, turn = 0, lean = 0, cut = false }: { radius: number; turn?: number; lean?: number; cut?: boolean }) => {
  const uniforms = useMemo(() => ({ sun: { value: SUN } }), []);
  return (
    <mesh rotation={[lean, turn, 0]} scale={radius}>
      <sphereGeometry key={String(cut)} args={cut ? [1, 128, 96, Math.PI, Math.PI * 1.5] : [1, 96, 72]} />
      <shaderMaterial uniforms={uniforms} side={THREE.DoubleSide} vertexShader={BALL}
        fragmentShader={`uniform vec3 sun; varying vec3 vN; varying vec3 vP; ${NOISE}
          float crater(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 1.0;
            for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)); vec3 o = vec3(hash(i + g), hash(i + g + 7.3), hash(i + g + 3.1)); d = min(d, length(g + o - f)); }
            return smoothstep(0.16, 0.3, d) - 0.5 * smoothstep(0.42, 0.3, d) * smoothstep(0.22, 0.3, d); }
          void main() {
            vec3 p = vP + vec3(5.3, 8.1, 3.7);
            float north = smoothstep(-0.25, 0.35, vP.y + 0.3 * (noise(p * 2.0) - 0.5));
            float ridge = abs(noise(p * 4.0 + fbm(p * 3.0)) - 0.5);
            vec3 c = mix(vec3(0.72, 0.82, 0.86), vec3(0.97, 1.0, 1.0), fbm(p * 3.0) + 0.15);
            c *= mix(1.0, 0.55 + 0.45 * crater(p * 5.0), north);
            c = mix(c, vec3(0.45, 0.66, 0.74), (1.0 - smoothstep(0.0, 0.035, ridge)) * 0.55);
            float pole = smoothstep(-0.78, -0.9, vP.y);
            float stripe = 1.0 - smoothstep(0.02, 0.05, abs(fract((vP.x + 0.05 * sin(vP.z * 14.0)) * 5.5 + 0.5) - 0.5) / 1.0);
            c = mix(c, vec3(0.1, 0.62, 0.66), pole * stripe);
            float l = max(dot(normalize(vN), sun), 0.0);
            gl_FragColor = vec4(c * (pow(l, 0.8) * 1.05 + 0.055), 1.0);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  );
};

/** Water leaving the south pole, downward from the origin. `length` is its full reach; `reach` (0 to 1) is how far it has got. */
export const Spray = ({ length, t, reach = 1, spread = 0.2, count = 5200, size = 4, alpha = 1, mouth = 0 }: { length: number; t: number; reach?: number; spread?: number; count?: number; size?: number; alpha?: number; mouth?: number }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) p[i] = random(`w${i}`);
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, [count]);
  const uniforms = useMemo(() => ({ len: { value: 1 }, t: { value: 0 }, reach: { value: 1 }, spread: { value: 1 }, size: { value: 1 }, alpha: { value: 1 }, mouth: { value: 0 } }), []);
  const head = `uniform float len, t, reach, spread, size, alpha, mouth;`;
  const set = { "uniforms-len-value": length, "uniforms-t-value": t, "uniforms-reach-value": reach, "uniforms-spread-value": spread, "uniforms-size-value": size, "uniforms-alpha-value": alpha, "uniforms-mouth-value": mouth };
  return (
    <group>
      <mesh position={[0, 0, 1]} frustumCulled={false}>
        <planeGeometry args={[2, 1]} />
        <shaderMaterial uniforms={uniforms} {...set} transparent depthWrite={false} side={THREE.DoubleSide}
          vertexShader={`${head} varying vec2 q; void main() { q = vec2(position.x, 0.5 - position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(q.x * (len * 0.55 + mouth), -q.y * len, 0.0, 1.0); }`}
          fragmentShader={`${head} varying vec2 q; ${NOISE}
            void main() {
              float w = (q.x * (len * 0.55 + mouth)) / (mouth + q.y * len * tan(spread) * 1.35 + 1.0);
              float streak = 0.45 + 0.75 * fbm(vec3(w * 5.0, q.y * 2.2 - t * 0.55, 2.0));
              float a = exp(-w * w * 2.6) * streak * mix(0.85, 0.3, pow(q.y, 0.6)) * smoothstep(0.0, min(0.01, 8.0 / len), q.y) * (1.0 - smoothstep(reach - 0.05, reach, q.y));
              gl_FragColor = vec4(mix(vec3(0.85, 1.0, 1.0), vec3(0.36, 0.95, 0.85), q.y), clamp(a * alpha, 0.0, 1.0));
            }`} />
      </mesh>
      <points geometry={geometry} frustumCulled={false} position={[0, 0, 2]}>
        <shaderMaterial uniforms={uniforms} {...set} transparent depthWrite={false}
          vertexShader={`${head} varying float v; void main() {
            float f = fract(position.x * 7.0 + t * (0.1 + 0.08 * position.y)), a = (position.z + fract(position.z * 91.7) - 1.0) * spread * 1.25;
            float r = f * len; v = (1.0 - 0.65 * f) * step(f, reach) * smoothstep(0.0, min(0.02, 8.0 / len), f);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * r + (fract(position.z * 37.1) - 0.5) * mouth * 1.5, -cos(a) * r, 0.0, 1.0);
            gl_PointSize = size * (0.5 + fract(position.y * 53.0)); }`}
          fragmentShader={`${head} varying float v; void main() { gl_FragColor = vec4(0.9, 1.0, 1.0, v * alpha * 0.75 * smoothstep(1.0, 0.2, length(gl_PointCoord - 0.5) * 2.0)); }`} />
      </points>
    </group>
  );
};

/** Earth with its real coastlines. `turn` 0 faces 90 degrees west. */
export const Earth = ({ radius, turn }: { radius: number; turn: number }) => {
  const uniforms = useMemo(() => {
    const bits = Uint8Array.from(atob(LAND), (c) => c.charCodeAt(0)), data = new Uint8Array(360 * 180 * 4);
    for (let i = 0; i < 360 * 180; i++) data[i * 4] = (bits[i >> 3] >> (7 - (i & 7))) & 1 ? 255 : 0;
    const land = new THREE.DataTexture(data, 360, 180, THREE.RGBAFormat);
    land.magFilter = land.minFilter = THREE.LinearFilter; land.wrapS = THREE.RepeatWrapping; land.needsUpdate = true;
    return { sun: { value: SUN }, land: { value: land } };
  }, []);
  return (
    <mesh rotation={[0.1, turn, 0]} scale={radius}>
      <sphereGeometry args={[1, 160, 120]} />
      <shaderMaterial uniforms={uniforms} vertexShader={BALL}
        fragmentShader={`uniform vec3 sun; uniform sampler2D land; varying vec3 vN; varying vec3 vP; varying vec2 vU; ${NOISE}
          void main() {
            vec3 p = vP + 4.0; vec2 wob = vec2(noise(p * 40.0), noise(p * 40.0 + 9.0)) - 0.5;
            float l = smoothstep(0.42, 0.58, texture2D(land, vU + wob * vec2(0.006, 0.012)).r), lat = abs(vP.y);
            vec3 ground = mix(vec3(0.1, 0.27, 0.07), vec3(0.5, 0.38, 0.18), smoothstep(0.4, 0.62, fbm(p * 5.0)));
            ground = mix(ground, vec3(0.9), smoothstep(0.86, 0.94, lat + 0.1 * noise(p * 8.0)));
            vec3 c = mix(mix(vec3(0.01, 0.06, 0.2), vec3(0.02, 0.15, 0.36), fbm(p * 2.0)), ground, l);
            float cloud = smoothstep(0.53, 0.75, fbm(p * vec3(3.0, 5.5, 3.0) + fbm(p * 4.0)));
            c = mix(c, vec3(0.9, 0.95, 1.0), cloud * 0.6);
            float d = dot(normalize(vN), sun), rim = pow(1.0 - max(normalize(vN).z, 0.0), 3.0);
            gl_FragColor = vec4(c * (max(d, 0.0) * 0.95 + 0.06) + vec3(0.2, 0.5, 0.9) * rim * smoothstep(-0.2, 0.5, d) * 0.8, 1.0);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  );
};

const LAYERS = { rock: 0.6, sea: 0.83 };
/** Enceladus with a quarter removed: rock, ocean, ice, and one crack at the pole. Turned so that both cut faces show. */
export const Cutaway = ({ radius, t, glow }: { radius: number; t: number; glow: number }) => {
  const uniforms = useMemo(() => ({ t: { value: 0 }, glow: { value: 0 } }), []);
  const half = (a: number, b: number, material: ReactNode) => [0, -Math.PI / 2].map((r) => (
    <mesh key={r} rotation={[0, r, 0]}><ringGeometry args={[a, b, 96, 1, -Math.PI / 2, Math.PI]} />{material}</mesh>
  ));
  return (
    <group scale={radius}>
      <Moon radius={1} cut />
      <mesh><sphereGeometry args={[LAYERS.rock, 64, 48]} /><meshStandardMaterial color="#8A6A52" roughness={1} /></mesh>
      {half(LAYERS.sea, 1, <meshBasicMaterial color="#CFE6EA" side={THREE.DoubleSide} />)}
      {half(LAYERS.rock - 0.01, LAYERS.sea, (
        <shaderMaterial uniforms={uniforms} uniforms-t-value={t} uniforms-glow-value={glow} side={THREE.DoubleSide}
          vertexShader={`varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={`uniform float t, glow; varying vec3 p; ${NOISE} void main() { float n = fbm(vec3(p.xy * 7.0, t * 0.5)); gl_FragColor = vec4(mix(vec3(0.0, 0.2, 0.42), vec3(0.06, 0.66, 0.72), n * (0.7 + 0.7 * glow)), 1.0); }`} />
      ))}
      <mesh position={[0.012, -(LAYERS.sea + 1) / 2, 0.012]}><boxGeometry args={[0.05, 1.02 - LAYERS.sea, 0.05]} /><meshBasicMaterial color="#1FC7C4" /></mesh>
    </group>
  );
};

/** A 50 by 25 meter pool, 12.4 pixels a meter, with a glass front so the level shows. Depth is stretched. */
export const Pool = ({ level, t }: { level: number; t: number }) => {
  const L = 620, W = 310, D = 130;
  const uniforms = useMemo(() => ({ t: { value: 0 } }), []);
  const tile = <meshStandardMaterial color="#CFE9EA" roughness={0.8} side={THREE.DoubleSide} />;
  return (
    <group>
      <mesh position={[0, -4, 0]}><boxGeometry args={[L + 40, 8, W + 40]} /><meshStandardMaterial color="#5E7F84" /></mesh>
      <mesh position={[0, D / 2, -W / 2]}><boxGeometry args={[L, D, 8]} />{tile}</mesh>
      <mesh position={[-L / 2, D / 2, 0]}><boxGeometry args={[8, D, W]} />{tile}</mesh>
      <mesh position={[L / 2, D / 2, 0]}><boxGeometry args={[8, D, W]} />{tile}</mesh>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0, 1, -W / 2 + (W / 10) * (i + 1)]}><boxGeometry args={[L - 60, 3, 5]} /><meshBasicMaterial color="#21535E" /></mesh>)}
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[-L / 2 - 2, D + 10, -W / 2 + (W / 10) * (i + 0.5)]}><boxGeometry args={[22, 18, 16]} /><meshStandardMaterial color="#F1FBF8" /></mesh>)}
      {level > 0.005 && (
        <group>
          <mesh position={[0, (level * D) / 2, W / 2 - 2]}><planeGeometry args={[L - 8, level * D]} /><meshBasicMaterial color="#12929C" transparent opacity={0.72} /></mesh>
          <mesh position={[0, level * D, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[L - 8, W - 8]} />
            <shaderMaterial uniforms={uniforms} uniforms-t-value={t} transparent
              vertexShader={`varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
              fragmentShader={`uniform float t; varying vec2 p; ${NOISE} void main() {
                float d = length(p), ring = 0.5 + 0.5 * sin(d * 0.16 - t * 9.0), n = noise(vec3(p * 0.045, t * 1.4));
                vec3 c = mix(vec3(0.05, 0.5, 0.58), vec3(0.45, 0.95, 0.9), ring * exp(-d / 130.0) * 0.8 + smoothstep(0.6, 0.85, n) * 0.5);
                gl_FragColor = vec4(c, 0.8); }`} />
          </mesh>
        </group>
      )}
      <mesh position={[0, D, W / 2]}><boxGeometry args={[L + 8, 5, 5]} /><meshBasicMaterial color="#F1FBF8" /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[(s * L) / 2, D / 2, W / 2]}><boxGeometry args={[6, D, 6]} /><meshBasicMaterial color="#F1FBF8" /></mesh>)}
    </group>
  );
};

/** Vapor on a circle of radius r in the xz plane. It exists from angle `from` to `to`, and thins with age. */
export const Vapor = ({ r, thick, from, to, t }: { r: number; thick: number; from: number; to: number; t: number }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry(), n = 6500, p = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) p[i] = random(`v${i}`);
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  const uniforms = useMemo(() => ({ r: { value: 0 }, thick: { value: 0 }, from: { value: 0 }, to: { value: 0 }, t: { value: 0 } }), []);
  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} uniforms-r-value={r} uniforms-thick-value={thick} uniforms-from-value={from} uniforms-to-value={to} uniforms-t-value={t} transparent depthWrite={false}
        vertexShader={`uniform float r, thick, from, to, t; varying float v; void main() {
          float a = from + position.x * 6.2831853, age = to - a, q = position.y * 6.2831853 + t * 0.4;
          float w = thick * sqrt(position.z) * clamp(0.15 + age * 0.3, 0.0, 1.0), rr = r + cos(q) * w;
          v = smoothstep(0.0, 0.12, age) * 0.16;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(a) * rr, sin(q) * w, -sin(a) * rr, 1.0); gl_PointSize = 9.0 + 24.0 * fract(position.x * 977.0); }`}
        fragmentShader={`varying float v; void main() { gl_FragColor = vec4(0.45, 0.97, 0.87, v * smoothstep(1.0, 0.0, length(gl_PointCoord - 0.5) * 2.0)); }`} />
    </points>
  );
};

/** Simplified Cassini: dish on top, stacked body in gold foil, long boom, and the Huygens shield at the side. */
export const Cassini = () => {
  const dish = useMemo(() => new THREE.LatheGeometry(Array.from({ length: 24 }, (_, i) => new THREE.Vector2((i / 23) * 2, (i / 23) ** 2 * 0.7)), 64), []);
  const gold = <meshStandardMaterial color="#E0A23A" roughness={0.45} metalness={0.25} />, rod = <meshStandardMaterial color="#D5DEE2" roughness={0.6} />;
  return (
    <group>
      <mesh geometry={dish} position={[0, 1.6, 0]}><meshStandardMaterial color="#F7FAFA" roughness={0.7} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 2.9, 0]}><cylinderGeometry args={[0.28, 0.2, 0.4, 20]} />{rod}</mesh>
      {[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3; return <mesh key={i} position={[Math.cos(a) * 0.55, 2.45, Math.sin(a) * 0.55]} rotation={[0, -a, 0.75]}><cylinderGeometry args={[0.035, 0.035, 1.3, 8]} />{rod}</mesh>; })}
      <mesh position={[0, 1.15, 0]}><cylinderGeometry args={[0.95, 0.95, 0.8, 12]} />{gold}</mesh>
      <mesh position={[0, -0.3, 0]}><cylinderGeometry args={[0.62, 0.62, 2.2, 16]} />{gold}</mesh>
      <mesh position={[0, -1.6, 0]}><cylinderGeometry args={[0.85, 0.85, 0.45, 12]} />{rod}</mesh>
      {[-0.35, 0.35].map((x) => <mesh key={x} position={[x, -2.1, 0]}><coneGeometry args={[0.28, 0.6, 20, 1, true]} /><meshStandardMaterial color="#8C989C" side={THREE.DoubleSide} /></mesh>)}
      <mesh position={[0.95, -0.2, 0.5]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[1, 0.5, 40]} />{gold}</mesh>
      <mesh position={[-3.4, 1.1, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 5, 8]} />{rod}</mesh>
      {[0, 1, 2].map((i) => { const a = 0.5 + (i * Math.PI * 2) / 3; return <mesh key={i} position={[Math.cos(a) * 1.3, -1.6, Math.sin(a) * 1.3]} rotation={[0, -a, Math.PI / 2 - 0.3]}><cylinderGeometry args={[0.2, 0.2, 1.1, 14]} /><meshStandardMaterial color="#59676B" /></mesh>; })}
    </group>
  );
};
