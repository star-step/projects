import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo, type ReactNode } from "react";
import { AbsoluteFill, random } from "remotion";
import * as THREE from "three";
import { LAND } from "./land";

export type V3 = [number, number, number];
/** Canvas point to world point for the flat (orthographic) stage: one unit is one pixel. */
export const at = (x: number, y: number, z = 0): V3 => [x - 540, 960 - y, z];

const Stars = ({ seed, dim = 1 }: { seed: string; dim?: number }) => (
  <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
    {Array.from({ length: 140 }, (_, i) => (
      <circle key={i} cx={random(`${seed}x${i}`) * 1080} cy={random(`${seed}y${i}`) * 1920} r={0.7 + random(`${seed}r${i}`) ** 5 * 2.2} fill="#FFF3DD" opacity={dim * (0.12 + random(`${seed}o${i}`) * 0.45)} />
    ))}
  </svg>
);

/** One pixel per unit, no perspective. `sun` is where the one hard light comes from. */
export const Flat = ({ seed, sun, children }: { seed: string; sun: V3; children: ReactNode }) => (
  <AbsoluteFill>
    <Stars seed={seed} />
    <ThreeCanvas width={1080} height={1920} flat orthographic camera={{ zoom: 1, position: [0, 0, 4000], near: 1, far: 9000 }}>
      <ambientLight intensity={0.3} />
      <directionalLight position={new THREE.Vector3(...sun).normalize().multiplyScalar(3000).toArray()} intensity={3.2} />
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);

const Aim = ({ from, to }: { from: V3; to: V3 }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...from);
  camera.lookAt(...to);
  camera.updateMatrixWorld();
  return null;
};
/** Perspective stage standing on the ground. */
export const Ground3D = ({ seed, from, to, sun, ambient = 0.3, children }: { seed: string; from: V3; to: V3; sun: V3; ambient?: number; children: ReactNode }) => (
  <AbsoluteFill>
    <Stars seed={seed} />
    <ThreeCanvas width={1080} height={1920} flat camera={{ fov: 40, position: from, near: 0.1, far: 400 }}>
      <Aim from={from} to={to} />
      <ambientLight intensity={ambient} />
      <directionalLight position={new THREE.Vector3(...sun).normalize().multiplyScalar(50).toArray()} intensity={3.2} />
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);

const NOISE = `
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.07 + 9.1; a *= 0.5; } return s; }`;

/** Flat slabs of volcanic rock on y = 0. Everything left of x = `night` is dark. `scroll` moves the ground to the left. */
export const Rock = ({ night, scroll = 0, light = 1, grain = 1, heat = 0, soft = 0.5, size = 160, far = 34 }: { night: number; scroll?: number; light?: number; grain?: number; heat?: number; soft?: number; size?: number; far?: number }) => {
  const uniforms = useMemo(() => ({ night: { value: 0 }, scroll: { value: 0 }, light: { value: 1 }, grain: { value: 1 }, heat: { value: 0 }, soft: { value: 1 }, far: { value: 1 } }), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[size, size]} />
      <shaderMaterial uniforms={uniforms} uniforms-night-value={night} uniforms-scroll-value={scroll} uniforms-light-value={light} uniforms-grain-value={grain} uniforms-heat-value={heat} uniforms-soft-value={soft} uniforms-far-value={far}
        vertexShader={`varying vec3 w; void main() { w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`}
        fragmentShader={`uniform float night, scroll, light, grain, heat, soft, far; varying vec3 w; ${NOISE}
          void main() {
            vec3 p = vec3((w.x + scroll) * grain, 3.0, w.z * grain) + 40.0;
            vec2 q = p.xz * 1.5 + 0.35 * vec2(fbm(p * 2.0), fbm(p * 2.0 + 5.0)), c = floor(q); float a = 9.0, b = 9.0; vec2 id = c;
            for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = c + vec2(float(x), float(y)); vec2 o = g + 0.5 + 0.42 * (vec2(hash(vec3(g, 1.0)), hash(vec3(g, 2.0))) * 2.0 - 1.0); float d = length(o - q); if (d < a) { b = a; a = d; id = g; } else if (d < b) b = d; }
            float crack = smoothstep(0.02, 0.12, b - a), depth = smoothstep(far, 0.0, length(w.xz));
            crack = mix(1.0, crack, smoothstep(0.25, 0.75, depth));
            vec3 rock = mix(vec3(0.42, 0.2, 0.09), vec3(0.86, 0.5, 0.24), 0.65 * fbm(p * 5.0) + 0.35 * hash(vec3(id, 4.0)));
            float day = smoothstep(night, night + soft, w.x);
            vec3 col = rock * (0.3 + 0.7 * crack) * mix(0.045, light, day);
            col += vec3(1.0, 0.5, 0.15) * day * (1.0 - smoothstep(0.0, soft * 0.6, abs(w.x - night - soft * 0.5))) * 0.22;
            col += vec3(1.0, 0.25, 0.03) * (1.0 - crack) * heat;
            gl_FragColor = vec4(col * (0.1 + 0.9 * depth), 1.0);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  );
};

const Tube = ({ a, b, r, color }: { a: V3; b: V3; r: number; color: string }) => {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), d = to.clone().sub(from);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const m = from.add(to).multiplyScalar(0.5);
  return <mesh position={[m.x, m.y, m.z]} quaternion={[q.x, q.y, q.z, q.w]}><capsuleGeometry args={[r, d.length(), 6, 14]} /><meshStandardMaterial color={color} roughness={0.55} /></mesh>;
};

/** A bicycle and a rider in a plain suit, facing right, about 1.8 units high, wheels on y = 0. */
export const Bike = ({ go, frame = "#FF6A2B" }: { go: number; frame?: string }) => {
  const W = 0.34, rear: V3 = [-0.52, W, 0], front: V3 = [0.56, W, 0], bb: V3 = [-0.08, 0.29, 0], seat: V3 = [-0.26, 0.9, 0], head: V3 = [0.35, 0.84, 0];
  const crank = -go * 0.45;
  const leg = (side: number) => {
    const a = crank + (side > 0 ? 0 : Math.PI), z = side * 0.1, hip = [-0.24, 1.0], foot = [bb[0] + Math.cos(a) * 0.17, bb[1] + Math.sin(a) * 0.17 + 0.06];
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1], d = Math.min(Math.hypot(dx, dy), 0.879), L = 0.44, h = Math.sqrt(L * L - (d * d) / 4);
    const knee: V3 = [hip[0] + dx / 2 - (dy / d) * h, hip[1] + dy / 2 + (dx / d) * h, z];
    const color = side > 0 ? "#F4EEE2" : "#A99F90";
    return (
      <group key={side}>
        <Tube a={bb} b={[foot[0], foot[1] - 0.06, z * 0.8]} r={0.016} color="#C9C2B6" />
        <Tube a={[hip[0], hip[1], z]} b={knee} r={0.078} color={color} />
        <Tube a={knee} b={[foot[0] - 0.02, foot[1] + 0.03, z]} r={0.056} color={color} />
        <Tube a={[foot[0] - 0.05, foot[1], z]} b={[foot[0] + 0.12, foot[1] - 0.015, z]} r={0.04} color="#3A2D26" />
      </group>
    );
  };
  return (
    <group>
      {[rear, front].map((c, i) => (
        <group key={i} position={c} rotation={[0, 0, -go]}>
          <mesh><torusGeometry args={[W - 0.03, 0.028, 12, 64]} /><meshStandardMaterial color="#57504A" roughness={0.8} /></mesh>
          <mesh><torusGeometry args={[W - 0.062, 0.01, 8, 64]} /><meshStandardMaterial color="#F0E8DA" /></mesh>
          {Array.from({ length: 7 }, (_, k) => <mesh key={k} rotation={[0, 0, (k * Math.PI) / 7]}><boxGeometry args={[0.55, 0.006, 0.006]} /><meshStandardMaterial color="#E6DED0" /></mesh>)}
        </group>
      ))}
      {([[rear, bb], [rear, seat], [seat, bb], [seat, head], [bb, head], [head, front]] as [V3, V3][]).map(([a, b], i) => <Tube key={i} a={a} b={b} r={0.024} color={frame} />)}
      <Tube a={[-0.37, 0.95, 0]} b={[-0.15, 0.95, 0]} r={0.035} color="#3A2D26" />
      <Tube a={head} b={[0.37, 1.0, 0]} r={0.02} color="#C9C2B6" />
      <Tube a={[0.37, 1.0, -0.2]} b={[0.37, 1.0, 0.2]} r={0.02} color="#C9C2B6" />
      {leg(-1)}{leg(1)}
      <Tube a={[-0.23, 1.06, 0]} b={[0.06, 1.44, 0]} r={0.13} color="#F4EEE2" />
      {[-1, 1].map((s) => <group key={s}><Tube a={[0.09, 1.45, s * 0.14]} b={[0.2, 1.17, s * 0.19]} r={0.052} color={s > 0 ? "#FFFAF0" : "#A99F90"} /><Tube a={[0.2, 1.17, s * 0.19]} b={[0.4, 1.03, s * 0.18]} r={0.043} color={s > 0 ? "#FFFAF0" : "#A99F90"} /></group>)}
      <mesh position={[0.2, 1.72, 0]}><sphereGeometry args={[0.165, 32, 24]} /><meshStandardMaterial color="#FFFAF0" roughness={0.4} /></mesh>
      <mesh position={[0.25, 1.72, 0]} scale={[0.95, 0.72, 0.98]}><sphereGeometry args={[0.155, 32, 24]} /><meshStandardMaterial color="#8A4210" roughness={0.2} metalness={0.3} /></mesh>
    </group>
  );
};

const BALL = `varying vec3 vN; varying vec3 vP; varying vec2 vU; void main() { vN = normalize(mat3(modelMatrix) * normal); vP = normalize(position); vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
/** Earth with real coastlines, or the rocky face of Venus without its clouds. Positive `turn` carries the near side to the right. */
export const Globe = ({ radius, turn, sun, earth = false }: { radius: number; turn: number; sun: V3; earth?: boolean }) => {
  const uniforms = useMemo(() => {
    const bits = Uint8Array.from(atob(LAND), (c) => c.charCodeAt(0)), data = new Uint8Array(360 * 180 * 4);
    for (let i = 0; i < 360 * 180; i++) data[i * 4] = (bits[i >> 3] >> (7 - (i & 7))) & 1 ? 255 : 0;
    const land = new THREE.DataTexture(data, 360, 180, THREE.RGBAFormat);
    land.magFilter = land.minFilter = THREE.LinearFilter; land.wrapS = THREE.RepeatWrapping; land.needsUpdate = true;
    return { sun: { value: new THREE.Vector3() }, land: { value: land }, earth: { value: 0 } };
  }, []);
  return (
    <mesh rotation={[0, turn, 0]} scale={radius}>
      <sphereGeometry args={[1, 160, 120]} />
      <shaderMaterial uniforms={uniforms} uniforms-sun-value={new THREE.Vector3(...sun).normalize()} uniforms-earth-value={earth ? 1 : 0} vertexShader={BALL}
        fragmentShader={`uniform vec3 sun; uniform sampler2D land; uniform float earth; varying vec3 vN; varying vec3 vP; varying vec2 vU; ${NOISE}
          void main() {
            vec3 p = vP + 4.0, c, air;
            if (earth > 0.5) {
              vec2 wob = vec2(noise(p * 40.0), noise(p * 40.0 + 9.0)) - 0.5;
              float l = smoothstep(0.42, 0.58, texture2D(land, vU + wob * vec2(0.006, 0.012)).r);
              vec3 g = mix(vec3(0.12, 0.32, 0.08), vec3(0.62, 0.45, 0.2), smoothstep(0.4, 0.62, fbm(p * 5.0)));
              g = mix(g, vec3(0.9), smoothstep(0.86, 0.94, abs(vP.y) + 0.1 * noise(p * 8.0)));
              c = mix(mix(vec3(0.01, 0.08, 0.26), vec3(0.03, 0.2, 0.45), fbm(p * 2.0)), g, l);
              c = mix(c, vec3(0.95), smoothstep(0.55, 0.78, fbm(p * vec3(3.0, 5.5, 3.0) + fbm(p * 4.0))) * 0.5);
              air = vec3(0.2, 0.5, 0.9);
            } else {
              float h = fbm(p * 2.6 + 1.5 * fbm(p * 3.0)), v = abs(fbm(p * 5.0 + 3.0) - 0.48);
              c = mix(vec3(0.34, 0.12, 0.04), vec3(0.92, 0.5, 0.18), smoothstep(0.3, 0.7, h));
              c = mix(c, vec3(1.0, 0.8, 0.46), (1.0 - smoothstep(0.0, 0.035, v)) * 0.6);
              air = vec3(1.0, 0.66, 0.25);
            }
            float d = dot(normalize(vN), sun), rim = pow(1.0 - max(normalize(vN).z, 0.0), 3.0);
            gl_FragColor = vec4(c * (smoothstep(-0.03, 0.12, d) * (0.4 + 0.75 * max(d, 0.0)) + 0.045) + air * rim * smoothstep(-0.1, 0.5, d) * 0.6, 1.0);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  );
};

/** A made-up slender delta-wing jet, nose to the left, 2 units long. */
export const Jet = () => {
  const wing = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-0.55, 0); s.quadraticCurveTo(0.1, 0.16, 0.45, 0.5); s.lineTo(0.8, 0.52); s.lineTo(0.78, -0.52); s.lineTo(0.45, -0.5); s.quadraticCurveTo(0.1, -0.16, -0.55, 0);
    return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false });
  }, []);
  const white = <meshStandardMaterial color="#FFFFFF" roughness={0.4} side={THREE.DoubleSide} />;
  return (
    <group>
      <mesh geometry={wing} rotation={[-Math.PI / 2, 0, 0]}>{white}</mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1]}><cylinderGeometry args={[0.07, 0.07, 1.3, 24]} />{white}</mesh>
      <mesh position={[-0.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.07, 0.5, 24]} />{white}</mesh>
      <mesh position={[0.78, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.07, 0.3, 24]} />{white}</mesh>
      <mesh position={[0.62, 0.17, 0]} rotation={[0, 0, 0.5]}><boxGeometry args={[0.24, 0.3, 0.02]} />{white}</mesh>
      {[-0.26, 0.26].map((z) => <mesh key={z} position={[0.62, -0.05, z]}><boxGeometry args={[0.42, 0.08, 0.13]} /><meshStandardMaterial color="#9AA3AE" /></mesh>)}
    </group>
  );
};

export const SunBall = ({ radius }: { radius: number }) => (
  <group>
    <mesh><sphereGeometry args={[radius, 48, 32]} /><meshBasicMaterial color="#FFF8E6" /></mesh>
    <mesh position={[0, 0, -0.01]}>
      <planeGeometry args={[radius * 8, radius * 8]} />
      <shaderMaterial transparent depthWrite={false}
        vertexShader={`varying vec2 q; void main() { q = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={`varying vec2 q; void main() { float a = pow(max(0.0, 1.0 - length(q)), 3.0); gl_FragColor = vec4(1.0, 0.72, 0.34, a); }`} />
    </mesh>
  </group>
);

/** Simplified Venera lander: crush ring, legs, round body, wide brake disc, antenna drum. About 2.7 units high. */
export const Lander = () => {
  const metal = <meshStandardMaterial color="#D8D2C8" roughness={0.5} metalness={0.25} side={THREE.DoubleSide} />;
  return (
    <group>
      <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.72, 0.14, 20, 72]} /><meshStandardMaterial color="#B4653A" roughness={0.6} /></mesh>
      {Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; return <Tube key={i} a={[Math.cos(a) * 0.72, 0.22, Math.sin(a) * 0.72]} b={[Math.cos(a) * 0.42, 0.72, Math.sin(a) * 0.42]} r={0.022} color="#CFC7BA" />; })}
      <mesh position={[0, 1.0, 0]}><sphereGeometry args={[0.52, 48, 36]} />{metal}</mesh>
      <mesh position={[0, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.525, 0.03, 12, 72]} /><meshStandardMaterial color="#8C8379" /></mesh>
      <mesh position={[0.2, 0.92, 0.47]} rotation={[Math.PI / 2, 0, -0.4]}><cylinderGeometry args={[0.1, 0.1, 0.12, 24]} /><meshStandardMaterial color="#2A211C" /></mesh>
      <mesh position={[0, 1.62, 0]}><cylinderGeometry args={[1.02, 1.02, 0.05, 72]} />{metal}</mesh>
      <mesh position={[0, 2.0, 0]}><cylinderGeometry args={[0.36, 0.36, 0.72, 40]} />{metal}</mesh>
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[0, 1.74 + i * 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.37, 0.018, 8, 60]} /><meshStandardMaterial color="#B4653A" /></mesh>)}
      <Tube a={[0, 2.36, 0]} b={[0, 2.7, 0]} r={0.03} color="#CFC7BA" />
    </group>
  );
};
