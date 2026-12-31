import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { AbsoluteFill, random } from "remotion";
import * as THREE from "three";
import { palette } from "../../../../src/current";

export type V3 = [number, number, number];

const Eye = ({ from, to }: { from: V3; to: V3 }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...from);
  camera.up.set(0, 1, 0);
  camera.lookAt(...to);
  camera.updateMatrixWorld();
  return null;
};

/** fov 40: at distance d the 1920 px height spans 0.728 d. */
export const View = ({ from, to, far = 400, children }: { from: V3; to: V3; far?: number; children: ReactNode }) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} flat camera={{ fov: 40, position: from, near: far / 8000, far }}>
      <color attach="background" args={[palette.bg]} />
      <Eye from={from} to={to} />
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);
export const PX = 1920 / (2 * Math.tan((20 * Math.PI) / 180));

export type Cloud = { position: Float32Array; color: Float32Array; size: Float32Array };

const HUES = ["#FFE3C8", "#FFC48F", "#FF9E86", "#FFF6EE", "#CFE0FF", "#FFD2B0"].map((h) => new THREE.Color(h));

export const cloud = (count: number, seed: string, place: (i: number, r: (k: string) => number) => V3, size: (r: number) => number): Cloud => {
  const c: Cloud = { position: new Float32Array(count * 3), color: new Float32Array(count * 3), size: new Float32Array(count) };
  for (let i = 0; i < count; i++) {
    const r = (k: string) => random(`${seed}${k}${i}`);
    c.position.set(place(i, r), i * 3);
    const hue = HUES[Math.floor(r("h") * HUES.length)];
    const s = size(r("s")), glow = 0.45 + 0.55 * r("b");
    c.color.set([hue.r * glow, hue.g * glow, hue.b * glow], i * 3);
    c.size[i] = s;
  }
  return c;
};

/** Soft round stars. `size` is a world diameter; `cells` of 28 tiles of the picture are shown. */
export const Points = ({ of, opacity = 1, cells = 28, min = 1.6, max = 60 }: { of: Cloud; opacity?: number; cells?: number; min?: number; max?: number }) => {
  const uniforms = useMemo(() => ({ px: { value: PX }, opacity: { value: 1 }, cells: { value: 28 }, low: { value: 1 }, high: { value: 60 } }), []);
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[of.position, 3]} />
        <bufferAttribute attach="attributes-tint" args={[of.color, 3]} />
        <bufferAttribute attach="attributes-size" args={[of.size, 1]} />
      </bufferGeometry>
      <shaderMaterial uniforms={uniforms} uniforms-opacity-value={opacity} uniforms-cells-value={cells} uniforms-low-value={min} uniforms-high-value={max} transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`attribute vec3 tint; attribute float size; uniform float px; uniform float cells; uniform float low; uniform float high; varying vec3 vC;
          void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p;
            float want = size * length(modelMatrix[0].xyz) * px / max(0.01, -p.z);
            gl_PointSize = clamp(want, low, high);
            vC = tint * clamp(want / low, 0.35, 1.0);
            float col = floor((position.x / ${W.toFixed(3)} + 0.5) * 7.0), row = floor((0.5 - position.y / ${H.toFixed(3)}) * 4.0);
            if (cells < 27.99 && row * 7.0 + col >= cells) gl_Position = vec4(9.0, 9.0, 9.0, 1.0); }`}
        fragmentShader={`uniform float opacity; varying vec3 vC;
          void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); gl_FragColor = vec4(vC * (a + a * a * a * 1.2) * opacity, 1.0); }`} />
    </points>
  );
};

/** The picture's proportions, in world units: 97,501 by 107,819 pixels. */
export const H = 10, W = (H * 97501) / 107819;

const wave = (x: number, y: number) =>
  Math.sin(x * 1.3 + 2 * Math.sin(y * 0.9 + 1)) + 0.6 * Math.sin(y * 2.7 - x * 1.9 + 2) + 0.35 * Math.sin(x * 6.1 + y * 3.3);

/** An invented star field: a crowded band with dark dust lanes across it. */
export const pictureCloud = (count: number, seed = "p"): Cloud => cloud(count, seed, (_, r) => {
  let x = 0, y = 0;
  for (let k = 0; k < 14; k++) {
    x = (r(`x${k}`) - 0.5) * W; y = (r(`y${k}`) - 0.5) * H;
    const off = y - x * 0.55;
    const crowd = 0.22 + 0.78 * Math.exp(-(off * off) / 7);
    const dust = 1 / (1 + Math.exp(-(wave(x, y) + 0.75) * 5));
    if (r(`k${k}`) < crowd * (0.05 + 0.95 * dust)) break;
  }
  return [x, y, 0];
}, (s) => 0.02 + s ** 18 * 0.13);

export const Frame = ({ color, opacity = 1, thick = 0.09 }: { color: string; opacity?: number; thick?: number }) => (
  <group>
    {([[0, H / 2, W + thick, thick], [0, -H / 2, W + thick, thick], [W / 2, 0, thick, H], [-W / 2, 0, thick, H]] as const).map(([x, y, w, h], i) => (
      <mesh key={i} position={[x, y, 0.02]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={color} transparent opacity={opacity} /></mesh>
    ))}
  </group>
);

/** A glowing ball: bright core and a halo facing the camera. */
export const Glow = ({ radius, color, halo = 3.2, strength = 1 }: { radius: number; color: string; halo?: number; strength?: number }) => {
  const uniforms = useMemo(() => ({ tint: { value: new THREE.Color(color) }, k: { value: 1 } }), [color]);
  return (
    <group>
      <mesh><sphereGeometry args={[radius, 64, 48]} /><meshBasicMaterial color="#FFF3E2" /></mesh>
      <mesh>
        <planeGeometry args={[radius * halo * 2, radius * halo * 2]} />
        <shaderMaterial uniforms={uniforms} uniforms-k-value={strength} transparent depthWrite={false} blending={THREE.AdditiveBlending}
          vertexShader={`varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy; gl_Position = projectionMatrix * c; }`}
          fragmentShader={`uniform vec3 tint; uniform float k; varying vec2 vU; void main() { float a = pow(max(0.0, 1.0 - length(vU)), 2.4); gl_FragColor = vec4(tint * a * 1.5 * k, 1.0); }`} />
      </mesh>
    </group>
  );
};

/** Earth or any other ball with land-like patches, lit from `sun` (view-independent world direction). */
export const Ball = ({ radius, sun, sea, land, turn = 0 }: { radius: number; sun: V3; sea: string; land: string; turn?: number }) => {
  const uniforms = useMemo(() => ({ sun: { value: new THREE.Vector3() }, sea: { value: new THREE.Color(sea) }, land: { value: new THREE.Color(land) }, turn: { value: 0 } }), [sea, land]);
  const toward = new THREE.Vector3(...sun).normalize();
  return (
    <mesh>
      <sphereGeometry args={[radius, 64, 48]} />
      <shaderMaterial uniforms={uniforms} uniforms-sun-value={toward} uniforms-turn-value={turn}
        vertexShader={`varying vec3 vN; void main() { vN = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={`uniform vec3 sun; uniform vec3 sea; uniform vec3 land; uniform float turn; varying vec3 vN;
          void main() { vec3 n = normalize(vN); float c = cos(turn), s = sin(turn); vec3 q = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z);
            float w = sin(q.x * 4.0 + 2.0 * sin(q.y * 3.0)) + sin(q.z * 5.0 + 1.7 * sin(q.x * 4.0 + 1.0)) + 0.5 * sin(q.y * 11.0 + q.x * 7.0);
            vec3 col = mix(sea, land, smoothstep(0.35, 0.55, w)); col = mix(col, vec3(0.95), smoothstep(0.86, 0.92, abs(n.y)));
            gl_FragColor = vec4(col * (pow(max(dot(n, sun), 0.0), 0.8) * 1.25 + 0.05), 1.0);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  );
};

/** A simplified Roman: barrel, open door, equipment bay and a flat wall of solar panels. Points along +y. */
export const Telescope = () => (
  <group>
    <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[1, 1, 3.4, 48, 1, true]} /><meshStandardMaterial color="#B9BCC8" metalness={0.35} roughness={0.45} side={THREE.DoubleSide} /></mesh>
    {[-0.6, 0.5, 1.6, 2.58].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.01, 0.045, 12, 64]} /><meshStandardMaterial color="#E8E2D8" metalness={0.3} roughness={0.4} /></mesh>)}
    <mesh position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.98, 48]} /><meshStandardMaterial color="#F6D9A0" metalness={0.2} roughness={0.3} /></mesh>
    <mesh position={[0, 3.25, -1.12]} rotation={[-0.22, 0, 0]}><boxGeometry args={[1.9, 1.5, 0.06]} /><meshStandardMaterial color="#C98E4B" metalness={0.3} roughness={0.5} /></mesh>
    <mesh position={[0, -1.5, 0]}><cylinderGeometry args={[1.25, 1.25, 1.5, 6]} /><meshStandardMaterial color="#D2A24E" metalness={0.35} roughness={0.5} flatShading /></mesh>
    {[-2, -1, 0, 1, 2].map((i) => (
      <group key={i} position={[i * 1.04, 0.1, -1.4 + (Math.abs(i) === 2 ? 0.16 : 0)]} rotation={[0, i === 2 ? -0.3 : i === -2 ? 0.3 : 0, 0]}>
        <mesh><boxGeometry args={[1, 4.2, 0.07]} /><meshStandardMaterial color="#26356F" roughness={0.35} metalness={0.2} /></mesh>
        {[-1.4, -0.7, 0, 0.7, 1.4].map((y) => <mesh key={y} position={[0, y, 0.04]}><boxGeometry args={[1, 0.035, 0.02]} /><meshBasicMaterial color="#8492CF" /></mesh>)}
      </group>
    ))}
  </group>
);

/** 55-inch televisions, in meters, in a wall with the picture's proportions. */
export const TV_W = 1.218, TV_H = 0.685, COLS = 25, ROWS = 50;
export const TvWall = () => {
  const body = useRef<THREE.InstancedMesh>(null), glass = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < COLS * ROWS; i++) {
      const x = ((i % COLS) - (COLS - 1) / 2) * TV_W, y = (Math.floor(i / COLS) + 0.5) * TV_H;
      body.current!.setMatrixAt(i, m.makeTranslation(x, y, 0));
      glass.current!.setMatrixAt(i, m.makeTranslation(x, y, 0.045));
      glass.current!.setColorAt(i, new THREE.Color("#2A1532").multiplyScalar(0.7 + random(`tv${i}`) * 0.6));
    }
    for (const r of [body, glass]) r.current!.instanceMatrix.needsUpdate = true;
    glass.current!.instanceColor!.needsUpdate = true;
  }, []);
  return (
    <group>
      <instancedMesh ref={body} args={[undefined, undefined, COLS * ROWS]} frustumCulled={false}><boxGeometry args={[TV_W * 0.995, TV_H * 0.99, 0.08]} /><meshStandardMaterial color="#6C6480" roughness={0.6} /></instancedMesh>
      <instancedMesh ref={glass} args={[undefined, undefined, COLS * ROWS]} frustumCulled={false}><planeGeometry args={[TV_W * 0.95, TV_H * 0.92]} /><meshBasicMaterial /></instancedMesh>
    </group>
  );
};

/** 1.75 m tall, feet on the ground. */
export const Person = ({ color }: { color: string }) => (
  <group>
    <mesh position={[0, 1.62, 0]}><sphereGeometry args={[0.13, 24, 18]} /><meshStandardMaterial color={color} /></mesh>
    <mesh position={[0, 1.15, 0]}><capsuleGeometry args={[0.2, 0.36, 8, 20]} /><meshStandardMaterial color={color} /></mesh>
    {[-1, 1].map((s) => <group key={s}>
      <mesh position={[s * 0.1, 0.44, 0]}><capsuleGeometry args={[0.085, 0.7, 6, 16]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[s * 0.25, 1.12, 0]} rotation={[0, 0, s * 0.12]}><capsuleGeometry args={[0.055, 0.56, 6, 16]} /><meshStandardMaterial color={color} /></mesh>
    </group>)}
  </group>
);

/** A square field of `n` by `n` small night skies, each one unit wide, centered on the middle one. */
export const Skies = ({ n, unit, opacity, accent }: { n: number; unit: number; opacity: number; accent: string }) => {
  const uniforms = useMemo(() => ({ n: { value: n }, unit: { value: 1 }, opacity: { value: 1 }, accent: { value: new THREE.Color(accent) } }), [n, accent]);
  return (
    <mesh>
      <planeGeometry args={[n, n]} />
      <shaderMaterial uniforms={uniforms} uniforms-unit-value={unit} uniforms-opacity-value={opacity} transparent
        vertexShader={`varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={`uniform float n; uniform float unit; uniform float opacity; uniform vec3 accent; varying vec2 vU;
          void main() { vec2 g = vU * n; vec2 id = floor(g); float d = length(fract(g) - 0.5);
            float h = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5);
            float e = 1.0 / unit; float a = 1.0 - smoothstep(0.46 - e, 0.46 + e, d);
            a = mix(0.72, a, smoothstep(2.5, 6.0, unit));
            vec2 m = abs(id - floor(n / 2.0)); bool mid = max(m.x, m.y) < 0.5;
            vec3 c = mix(vec3(0.20, 0.17, 0.42), vec3(0.62, 0.50, 0.82), h * h);
            gl_FragColor = vec4(mid ? accent : c, a * (mid ? 0.0 : opacity)); }`} />
    </mesh>
  );
};
