import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo, type ReactNode } from "react";
import { AbsoluteFill, random } from "remotion";
import * as THREE from "three";

type V3 = [number, number, number];

/** Pixels per world unit at the origin, for the camera in `Stage`. */
export const PX = 160;
const FOV = 40;
const DISTANCE = 960 / PX / Math.tan(((FOV / 2) * Math.PI) / 180);

/** Puts the world origin at (540, cy) on the canvas, seen from slightly above. */
const Eye = ({ cy, turn, lift }: { cy: number; turn: number; lift: number }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(Math.sin(turn) * Math.cos(lift), Math.sin(lift), Math.cos(turn) * Math.cos(lift)).multiplyScalar(DISTANCE);
  camera.lookAt(0, 0, 0);
  camera.setViewOffset(1080, 1920, 0, 960 - cy, 1080, 1920);
  camera.updateMatrixWorld();
  return null;
};

export const Stage = ({ cy = 700, turn = 0, lift = 0.2, children }: { cy?: number; turn?: number; lift?: number; children: ReactNode }) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} flat camera={{ fov: FOV, position: [0, 0, DISTANCE], near: 0.1, far: 200 }}>
      <Eye cy={cy} turn={turn} lift={lift} />
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);

const surfaceVertex = `
  varying vec3 vN; varying vec3 vP; varying vec3 vE;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal); vP = normalize(position); vE = normalize(-eye.xyz);
    gl_Position = projectionMatrix * eye;
  }`;

/** `smear` 0 is a sharp surface; 1 is the same surface blurred along the direction of spin. */
const surfaceFragment = `
  uniform float smear; uniform float caps; uniform vec3 pole; uniform vec3 low; uniform vec3 mid; uniform vec3 high;
  varying vec3 vN; varying vec3 vP; varying vec3 vE;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main() {
    float mu = clamp(dot(normalize(vN), normalize(vE)), 0.0, 1.0);
    float sharp = noise(vP * 4.0 + 17.3) * 0.5 + noise(vP * 9.0 + 31.7) * 0.3 + noise(vP * 22.0 + 53.1) * 0.2;
    float bands = noise(vec3(3.0, vP.y * 9.0 + 20.0, 1.0)) * 0.5 + noise(vec3(1.0, vP.y * 34.0 + 60.0, 5.0)) * 0.5;
    float t = mix(smoothstep(0.25, 0.75, sharp), smoothstep(0.15, 0.85, bands), smear);
    float spot = smoothstep(0.86, 0.97, abs(dot(vP, normalize(pole)))) * (1.0 - smear)
               + smear * 0.5 * smoothstep(0.16, 0.0, abs(abs(vP.y) - normalize(pole).y));
    vec3 color = mix(low, mid, t);
    color = mix(color, high, spot * caps);
    color *= 0.28 + 0.72 * pow(mu, 0.7);
    color += mid * pow(1.0 - mu, 3.0) * 0.55;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }`;

const TILT = 0.62;
const POLE = new THREE.Vector3(Math.sin(TILT), Math.cos(TILT), 0);

export const Ball = ({ radius, smear = 0, warm = false }: { radius: number; smear?: number; warm?: boolean }) => {
  const uniforms = useMemo(() => ({
    smear: { value: 0 }, caps: { value: warm ? 0 : 1 }, pole: { value: POLE },
    low: { value: new THREE.Color(warm ? "#8A2204" : "#0C3F9A") },
    mid: { value: new THREE.Color(warm ? "#FF9A3C" : "#7CCBFF") },
    high: { value: new THREE.Color(warm ? "#FFB05A" : "#FFFFFF") },
  }), [warm]);
  uniforms.smear.value = smear;
  return (
    <mesh>
      <sphereGeometry args={[radius, 96, 64]} />
      <shaderMaterial vertexShader={surfaceVertex} fragmentShader={surfaceFragment} uniforms={uniforms} />
    </mesh>
  );
};

export const Glow = ({ radius, color, strength = 0.5 }: { radius: number; color: string; strength?: number }) => {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const fill = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    fill.addColorStop(0, "rgba(255,255,255,1)");
    fill.addColorStop(0.4, "rgba(255,255,255,0.6)");
    fill.addColorStop(0.6, "rgba(255,255,255,0.18)");
    fill.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <sprite scale={radius * 4.4} renderOrder={-1}>
      <spriteMaterial map={map} color={color} opacity={strength} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
};

const beamVertex = `
  varying float vAlong; varying vec3 vN; varying vec3 vE;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vAlong = uv.y; vN = normalize(normalMatrix * normal); vE = normalize(-eye.xyz);
    gl_Position = projectionMatrix * eye;
  }`;
const beamFragment = `
  uniform float strength; varying float vAlong; varying vec3 vN; varying vec3 vE;
  void main() {
    float soft = pow(abs(dot(normalize(vN), normalize(vE))), 1.6);
    float fade = pow(1.0 - vAlong, 1.5);
    gl_FragColor = vec4(vec3(0.62, 0.86, 1.0), soft * fade * strength);
  }`;

const Beam = ({ length, strength, down }: { length: number; strength: number; down?: boolean }) => {
  const uniforms = useMemo(() => ({ strength: { value: 0 } }), []);
  uniforms.strength.value = strength;
  return (
    <group rotation={[0, 0, (down ? Math.PI : 0) - TILT]}>
      <mesh position={[0, length / 2, 0]}>
        <cylinderGeometry args={[length * 0.13, 0.06, length, 40, 1, true]} />
        <shaderMaterial vertexShader={beamVertex} fragmentShader={beamFragment} uniforms={uniforms}
          transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
};

/** `angle` is the turn of the star. When smeared, the beams become the cones they sweep out. */
export const Pulsar = ({ radius = 1.2, angle, smear = 0, beam = 3.4 }: { radius?: number; angle: number; smear?: number; beam?: number }) => {
  const copies = smear > 0 ? 28 : 1;
  return (
    <group>
      <Glow radius={radius} color="#3E9BFF" strength={0.6} />
      <group rotation={[0, angle, 0]}>
        <Ball radius={radius} smear={smear} />
        {beam > 0 && Array.from({ length: copies }, (_, i) => (
          <group key={i} rotation={[0, (i / copies) * Math.PI * 2, 0]}>
            <Beam length={beam} strength={smear > 0 ? 0.075 : 0.8} />
            <Beam length={beam} strength={smear > 0 ? 0.075 : 0.8} down />
          </group>
        ))}
      </group>
    </group>
  );
};

/** Soft glowing dots. `place` gives each one's position, brightness and size. */
export const Dots = ({ count, color, place }: { count: number; color: string; place: (i: number) => { at: V3; light: number; size: number } }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("look", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    return g;
  }, [count]);
  const uniforms = useMemo(() => ({ color: { value: new THREE.Color(color) } }), [color]);
  for (let i = 0; i < count; i++) {
    const d = place(i);
    geometry.attributes.position.setXYZ(i, ...d.at);
    geometry.attributes.look.setXY(i, d.light, d.size);
  }
  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.look.needsUpdate = true;
  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`attribute vec2 look; varying float vLight;
          void main() { vLight = look.x; gl_PointSize = look.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={`uniform vec3 color; varying float vLight;
          void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(color, vec3(1.0), 0.35 * (1.0 - d)), vLight * pow(max(0.0, 1.0 - d), 1.4)); }`} />
    </points>
  );
};

/** A fixed random direction for dot `i`. */
export const direction = (seed: string, i: number): V3 => {
  const z = random(`${seed}z${i}`) * 2 - 1, a = random(`${seed}a${i}`) * Math.PI * 2, r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), z, r * Math.sin(a)];
};

export const Sky = ({ seed }: { seed: string }) => (
  <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
    {Array.from({ length: 130 }, (_, i) => (
      <circle key={i} cx={random(`${seed}x${i}`) * 1080} cy={random(`${seed}y${i}`) * 1920}
        r={0.7 + random(`${seed}r${i}`) ** 5 * 2.2} fill="#DDE8FF" opacity={0.12 + random(`${seed}o${i}`) * 0.5} />
    ))}
  </svg>
);
