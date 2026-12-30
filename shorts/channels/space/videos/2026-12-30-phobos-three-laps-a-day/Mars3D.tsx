import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo, type ReactNode } from "react";
import { AbsoluteFill, random } from "remotion";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
/** The one hard sun: from the upper left, in front of the drawing. */
const SUN = new THREE.Vector3(-0.72, 0.42, 0.62).normalize();

/** World units are canvas pixels, so `at(x, y)` puts a thing exactly on the drawing. */
export const at = (x: number, y: number, z = 0): V3 => [x - 540, 960 - y, z];

export const Flat = ({ children }: { children: ReactNode }) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} flat orthographic camera={{ zoom: 1, position: [0, 0, 4000], near: 1, far: 9000 }}>
      <directionalLight position={SUN.clone().multiplyScalar(1000)} intensity={4.2} />
      <ambientLight intensity={0.1} />
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);

const vertex = `
  varying vec3 vN; varying vec3 vP;
  void main() {
    vN = normalize(mat3(modelMatrix) * normal); vP = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const fragment = `
  uniform vec3 sun; uniform float kind; varying vec3 vN; varying vec3 vP;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * noise(p); p = p * 2.07 + 9.1; a *= 0.5; } return s; }
  void main() {
    vec3 n = normalize(vN), p = vP + vec3(11.37, 7.73, 5.21);
    float broad = fbm(p * 2.1 + fbm(p * 3.0)), fine = fbm(p * 13.0);
    float lit = dot(n, sun) + (fine - 0.5) * 0.16;
    float day = smoothstep(-0.03, 0.22, lit) * (0.25 + 0.75 * max(lit, 0.0));
    float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
    vec3 color; vec3 air;
    if (kind < 0.5) {
      color = mix(vec3(0.16, 0.05, 0.025), vec3(0.72, 0.25, 0.09), smoothstep(0.38, 0.62, broad));
      color = mix(color, vec3(0.88, 0.45, 0.22), smoothstep(0.55, 0.8, fine) * 0.6);
      color = mix(color, vec3(0.95, 0.9, 0.87), smoothstep(0.955, 0.975, abs(vP.y) + (fine - 0.5) * 0.05));
      air = vec3(0.75, 0.3, 0.15);
    } else {
      color = mix(vec3(0.02, 0.09, 0.3), vec3(0.12, 0.25, 0.07), smoothstep(0.52, 0.56, broad));
      color = mix(color, vec3(0.9), smoothstep(0.5, 0.68, fbm(p * 5.0 + 4.0)) * 0.85);
      air = vec3(0.2, 0.45, 1.0);
    }
    gl_FragColor = vec4(color * (day * 1.3 + 0.1) + air * rim * day * 0.7, 1.0);
    #include <colorspace_fragment>
  }`;

/** `turn` is the planet's rotation, west to east. */
export const Planet = ({ radius, turn = 0, earth = false }: { radius: number; turn?: number; earth?: boolean }) => {
  const uniforms = useMemo(() => ({ sun: { value: SUN }, kind: { value: earth ? 1 : 0 } }), [earth]);
  return (
    <mesh rotation={[0, turn, 0]} scale={radius}>
      <sphereGeometry args={[1, 160, 110]} />
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
    </mesh>
  );
};

const rockShape = () => {
  const sphere = new THREE.SphereGeometry(1, 260, 180);
  sphere.deleteAttribute("uv");
  sphere.deleteAttribute("normal");
  const g = mergeVertices(sphere, 1e-4);
  const craters = Array.from({ length: 95 }, (_, i) => {
    const z = random(`cz${i}`) * 2 - 1, a = random(`ca${i}`) * Math.PI * 2, r = Math.sqrt(1 - z * z);
    return { c: new THREE.Vector3(r * Math.cos(a), z, r * Math.sin(a)), s: 0.05 + random(`cs${i}`) ** 3 * 0.24 };
  });
  craters.push({ c: new THREE.Vector3(-0.75, 0.2, 0.62).normalize(), s: 0.42 });
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let h = 1 + 0.035 * Math.sin(v.x * 4 + 1) * Math.cos(v.y * 5) + 0.03 * Math.sin(v.z * 6 + v.y * 3) + 0.0015 * Math.sin(v.x * 31 + v.y * 23) * Math.sin(v.z * 29);
    for (const { c, s } of craters) {
      const d = v.distanceTo(c) / s;
      if (d < 1) h -= s * 0.3 * (1 - d * d);
      else if (d < 1.5) h += s * 0.07 * (1.5 - d) * 2 * Math.min(1, (d - 1) * 8 + 0.2);
    }
    // Phobos measures about 26 x 23 x 18 km: here over its mean radius of 11 km.
    p.setXYZ(i, v.x * h * 1.17, v.y * h * 0.83, v.z * h * 1.02);
  }
  g.computeVertexNormals();
  return g;
};

/** `radius` is the mean radius. */
export const Phobos = ({ radius, turn = [0, 0, 0], grey = false }: { radius: number; turn?: V3; grey?: boolean }) => {
  const shape = useMemo(rockShape, []);
  return (
    <mesh geometry={shape} rotation={turn} scale={radius}>
      <meshStandardMaterial color={grey ? "#A8A8AC" : "#A58A7C"} roughness={1} />
    </mesh>
  );
};

/** Soft dots; `place` gives position, brightness and size. Planets hide the ones behind them. */
export const Dust = ({ count, color, place }: { count: number; color: string; place: (i: number) => { at: V3; light: number; size: number } }) => {
  const g = useMemo(() => {
    const b = new THREE.BufferGeometry();
    b.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    b.setAttribute("look", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    return b;
  }, [count]);
  const uniforms = useMemo(() => ({ color: { value: new THREE.Color(color) } }), [color]);
  for (let i = 0; i < count; i++) {
    const d = place(i);
    g.attributes.position.setXYZ(i, ...d.at);
    g.attributes.look.setXY(i, d.light, d.size);
  }
  g.attributes.position.needsUpdate = true;
  g.attributes.look.needsUpdate = true;
  return (
    <points geometry={g} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} transparent depthWrite={false}
        vertexShader={`attribute vec2 look; varying float vL; void main() { vL = look.x; gl_PointSize = look.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={`uniform vec3 color; varying float vL; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(color, vL * smoothstep(1.0, 0.4, d)); }`} />
    </points>
  );
};

const height = (x: number, z: number) =>
  0.5 * Math.sin(x * 0.35 + 1) * Math.sin(z * 0.28) + 0.16 * Math.sin(x * 1.3 + z * 0.7) + 0.07 * Math.sin(x * 3.1 - z * 2.3) + 0.03 * Math.sin(x * 7.7 + z * 6.1);

/** Pixels per unit at the distance where Phobos is drawn. */
const FAR = 55, SCALE = 960 / (FAR * Math.tan(Math.PI / 9));
export const HORIZON = 1000;

const Eye = () => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(0, 2.2, 0);
  camera.rotation.set(0, 0, 0);
  camera.setViewOffset(1080, 1920, 0, 960 - HORIZON, 1080, 1920);
  camera.updateMatrixWorld();
  return null;
};

/** The view from the surface, looking north: west is on the left. */
export const Ground = ({ x, y, up, frame }: { x: number; y: number; up: boolean; frame: number }) => {
  const land = useMemo(() => {
    const g = new THREE.PlaneGeometry(70, 48, 280, 200);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    return g;
  }, []);
  const rock = useMemo(rockShape, []);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, height: HORIZON + 170, background: "linear-gradient(#040203 32%, #2A120B 76%, #6B3018 100%)" }} />
      <ThreeCanvas width={1080} height={1920} flat camera={{ fov: 40, position: [0, 2.2, 0], near: 0.1, far: 200 }}>
        <Eye />
        <directionalLight position={[-30, 13, 12]} intensity={3.6} color="#FFE3CC" />
        <ambientLight intensity={0.16} />
        <mesh geometry={land} position={[0, 0, -25]}><meshStandardMaterial color="#A34F2B" roughness={1} /></mesh>
        {Array.from({ length: 46 }, (_, i) => {
          const z = -4.5 - random(`rz${i}`) * 26, px = (random(`rx${i}`) - 0.5) * -z * 0.95, s = 0.05 + random(`rs${i}`) ** 3 * 0.38;
          return <mesh key={i} geometry={rock} position={[px, height(px, z + 25) + s * 0.4, z]} rotation={[i, i * 2, i * 3]} scale={s}><meshStandardMaterial color="#8C4527" roughness={1} /></mesh>;
        })}
        {up && (
          <mesh geometry={rock} position={[(x - 540) / SCALE, 2.2 + (HORIZON - y) / SCALE, -FAR]} rotation={[0.3, 0.5 + frame * 0.004, 0.2]} scale={44 / SCALE}>
            <meshStandardMaterial color="#D9BFB0" roughness={1} />
          </mesh>
        )}
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1130, bottom: 0, background: "linear-gradient(rgba(4,2,3,0), rgba(4,2,3,0.86) 22%, #040203 70%)" }} />
    </AbsoluteFill>
  );
};

export const Sky = ({ seed, drift = 0 }: { seed: string; drift?: number }) => (
  <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
    {Array.from({ length: 120 }, (_, i) => {
      const near = random(`${seed}r${i}`) ** 4;
      const x = (((random(`${seed}x${i}`) * 1080 - drift * (0.3 + near * 2)) % 1080) + 1080) % 1080;
      return <circle key={i} cx={x} cy={random(`${seed}y${i}`) * 1920} r={0.7 + near * 2} fill="#FFEFE4" opacity={0.12 + random(`${seed}o${i}`) * 0.45} />;
    })}
  </svg>
);
