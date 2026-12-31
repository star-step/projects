import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo, type ReactNode } from "react";
import { AbsoluteFill, random } from "remotion";
import * as THREE from "three";
import { palette } from "../../../../src/current";

export type V3 = [number, number, number];
export const PX = 1920 / (2 * Math.tan(Math.PI / 9));
/** Radius of Neptune's orbit in world units; Earth's, to the same scale. */
export const R = 10, EARTH_R = R / 30.07;

/** Camera at distance d looking straight ahead, with the world origin on canvas point (x, y). */
export type Cam = { d: number; x?: number; y: number; z?: number };
export const project = ({ d, x = 540, y }: Cam, [a, b, c]: V3) => {
  const k = PX / (d - c), ox = ((x - 540) * d) / PX, oy = ((960 - y) * d) / PX;
  return { x: 540 + (a + ox) * k, y: 960 - (b + oy) * k, k };
};

const Eye = ({ d }: { d: number }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(0, 0, d);
  camera.near = d / 200;
  camera.far = d + 900;
  camera.rotation.set(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return null;
};

const Sky = ({ shift }: { shift: number }) => {
  const g = useMemo(() => {
    const b = new THREE.BufferGeometry(), n = 700, p = new Float32Array(n * 3), l = new Float32Array(n);
    for (let i = 0; i < n; i++) { p.set([random(`x${i}`) * 2.6 - 1.3, random(`y${i}`) * 2.2 - 1.1, 0.999], i * 3); l[i] = random(`l${i}`) ** 5; }
    b.setAttribute("position", new THREE.BufferAttribute(p, 3));
    b.setAttribute("l", new THREE.BufferAttribute(l, 1));
    return b;
  }, []);
  const uniforms = useMemo(() => ({ s: { value: 0 } }), []);
  return (
    <points geometry={g} frustumCulled={false} renderOrder={-10}>
      <shaderMaterial uniforms={uniforms} uniforms-s-value={shift} transparent depthWrite={false} depthTest={false}
        vertexShader={`attribute float l; uniform float s; varying float v; void main() { v = 0.18 + 0.6 * l; gl_PointSize = 2.5 + 4.0 * l;
          gl_Position = vec4(mod(position.x + 1.3 + s * (0.3 + l), 2.6) - 1.3, position.y, 0.999, 1.0); }`}
        fragmentShader={`varying float v; void main() { gl_FragColor = vec4(0.82, 0.9, 1.0, v * smoothstep(1.0, 0.3, length(gl_PointCoord - 0.5) * 2.0)); }`} />
    </points>
  );
};

export const View = ({ cam, shift = 0, children }: { cam: Cam; shift?: number; children: ReactNode }) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} flat camera={{ fov: 40, position: [0, 0, cam.d], near: 0.1, far: 1000 }}>
      <color attach="background" args={[palette.bg]} />
      <Eye d={cam.d} />
      <Sky shift={shift} />
      <group position={[(((cam.x ?? 540) - 540) * cam.d) / PX, ((960 - cam.y) * cam.d) / PX, cam.z ?? 0]}>{children}</group>
    </ThreeCanvas>
  </AbsoluteFill>
);

/** A point of a flat orbit, counterclockwise from above, after the orbit is tipped by `tilt` (PI / 2 is seen from above). */
export const spot = (a: number, tilt: number, r = R): V3 => {
  const z = -Math.sin(a) * r;
  return [Math.cos(a) * r, -z * Math.sin(tilt), z * Math.cos(tilt)];
};

export const Arc = ({ tilt, from = 0, turn = Math.PI * 2, r = R, w = 0.05, color, opacity = 1 }: { tilt: number; from?: number; turn?: number; r?: number; w?: number; color: string; opacity?: number }) =>
  turn < 0.002 ? null : (
    <group rotation={[tilt - Math.PI / 2, 0, 0]}>
      <mesh rotation={[0, 0, from]}>
        <torusGeometry args={[r, w, 8, 240, turn]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} />
      </mesh>
    </group>
  );

const face = `varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const Sun = ({ radius }: { radius: number }) => (
  <group>
    <mesh><sphereGeometry args={[radius, 48, 32]} /><meshBasicMaterial color="#FFF6DF" /></mesh>
    <mesh>
      <planeGeometry args={[radius * 9, radius * 9]} />
      <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} vertexShader={face}
        fragmentShader={`varying vec2 vU; void main() { float a = pow(max(0.0, 1.0 - length(vU)), 3.0); gl_FragColor = vec4(vec3(1.0, 0.76, 0.36) * a * 1.7, 1.0); }`} />
    </mesh>
  </group>
);

const vertex = `varying vec3 vN; varying vec3 vP; void main() { vN = normalize(mat3(modelMatrix) * normal); vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const shade = `
  uniform vec3 sun; uniform float kind; varying vec3 vN; varying vec3 vP;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.07 + 9.1; a *= 0.5; } return s; }
  void main() {
    vec3 n = normalize(vN), p = vP + vec3(11.3, 7.7, 5.2), c, air;
    float l = dot(n, sun), day = smoothstep(-0.06, 0.25, l) * (0.3 + 0.7 * max(l, 0.0));
    if (kind < 0.5) {
      float warp = fbm(p * vec3(2.0, 6.0, 2.0));
      float band = 0.5 + 0.5 * sin(vP.y * 13.0 + warp * 3.0);
      c = mix(vec3(0.09, 0.28, 0.62), vec3(0.22, 0.52, 0.82), band * 0.55 + 0.2 * warp);
      float d = length((vP - normalize(vec3(-0.35, -0.38, 0.85))) * vec3(1.0, 2.0, 1.0));
      c *= mix(0.5, 1.0, smoothstep(0.15, 0.3, d));
      float wisp = smoothstep(0.62, 0.8, fbm(p * vec3(3.5, 26.0, 3.5))) * smoothstep(0.7, 0.2, abs(vP.y));
      c = mix(c, vec3(0.9, 0.96, 1.0), wisp * 0.7);
      air = vec3(0.35, 0.65, 1.0);
    } else {
      c = mix(vec3(0.03, 0.14, 0.42), vec3(0.15, 0.34, 0.1), smoothstep(0.5, 0.56, fbm(p * 2.2)));
      c = mix(c, vec3(0.95), smoothstep(0.5, 0.68, fbm(p * 5.0)) * 0.85); air = vec3(0.3, 0.6, 1.0);
    }
    float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
    gl_FragColor = vec4(c * (day * 1.45 + 0.07) + air * rim * day * 0.6, 1.0);
    #include <colorspace_fragment>
  }`;

/** `sun` is the direction to the Sun. The axis leans 28.3 degrees to the right, always the same way. */
export const Planet = ({ at, radius, sun, turn = 0, earth = false, axis = false }: { at: V3; radius: number; sun: V3; turn?: number; earth?: boolean; axis?: boolean }) => {
  const uniforms = useMemo(() => ({ sun: { value: new THREE.Vector3() }, kind: { value: earth ? 1 : 0 } }), [earth]);
  const toward = new THREE.Vector3(...sun).normalize();
  return (
    <group position={at} rotation={[0, 0, -0.494]}>
      <mesh rotation={[0, turn, 0]} scale={radius}>
        <sphereGeometry args={[1, 128, 90]} />
        <shaderMaterial vertexShader={vertex} fragmentShader={shade} uniforms={uniforms} uniforms-sun-value={toward} />
      </mesh>
      {axis && <mesh><cylinderGeometry args={[radius * 0.05, radius * 0.05, radius * 3.1, 12]} /><meshBasicMaterial color={palette.ink} /></mesh>}
    </group>
  );
};

/** Simplified Voyager: dish, ten-sided body, long boom, generator arm and instrument arm. */
export const Voyager = () => {
  const dish = useMemo(() => new THREE.LatheGeometry(Array.from({ length: 24 }, (_, i) => new THREE.Vector2((i / 23) * 1.85, (i / 23) ** 2 * 0.62)), 64), []);
  const gold = <meshStandardMaterial color="#D9A441" metalness={0.3} roughness={0.45} />;
  const rod = <meshStandardMaterial color="#C9D0DC" roughness={0.6} />;
  return (
    <group>
      <mesh geometry={dish}><meshStandardMaterial color="#F3F5FA" roughness={0.7} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 1.0, 0]}><coneGeometry args={[0.24, 0.3, 24]} /><meshStandardMaterial color="#DDE3EE" /></mesh>
      {[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3; return <mesh key={i} position={[Math.cos(a) * 0.55, 0.62, Math.sin(a) * 0.55]} rotation={[0, -a, 0.85]}><cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />{rod}</mesh>; })}
      <mesh position={[0, -0.4, 0]}><cylinderGeometry args={[0.92, 0.92, 0.55, 10]} />{gold}</mesh>
      <mesh position={[3.6, -0.5, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.045, 0.045, 5.6, 8]} />{rod}</mesh>
      <mesh position={[-1.7, -0.5, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 1.8, 8]} />{rod}</mesh>
      {[0, 1, 2].map((i) => <mesh key={i} position={[-2.2 - i * 0.62, -0.5, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.24, 0.24, 0.54, 16]} /><meshStandardMaterial color="#7F8896" roughness={0.5} /></mesh>)}
      <mesh position={[0.4, -1.5, 0.5]} rotation={[0.35, 0, 0.3]}><cylinderGeometry args={[0.05, 0.05, 1.9, 8]} />{rod}</mesh>
      <mesh position={[0.72, -2.45, 0.85]}><boxGeometry args={[0.8, 0.5, 0.5]} />{gold}</mesh>
    </group>
  );
};
