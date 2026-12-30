import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo, type ReactNode } from "react";
import { AbsoluteFill, random } from "remotion";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
export const SUN = new THREE.Vector3(-0.62, 0.5, 0.6).normalize();
/** Kilometers: Saturn's equatorial radius, and the outer edge of the A ring. */
export const SATURN = 60268, EDGE = 136775, EARTH = 6371;

export const at = (x: number, y: number, z = 0): V3 => [x - 540, 960 - y, z];

/** World units are canvas pixels. */
export const Flat = ({ children }: { children: ReactNode }) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} flat orthographic camera={{ zoom: 1, position: [0, 0, 4000], near: 1, far: 9000 }}>{children}</ThreeCanvas>
  </AbsoluteFill>
);

const Eye = ({ from, to }: { from: V3; to: V3 }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(...from);
  camera.up.set(0, 1, 0);
  camera.lookAt(...to);
  camera.updateMatrixWorld();
  return null;
};

export const View = ({ from, to, fov, far = 3000, children }: { from: V3; to: V3; fov: number; far?: number; children: ReactNode }) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} flat camera={{ fov, position: from, near: far / 6000, far }}>
      <Eye from={from} to={to} />
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);

const NOISE = `
  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float n1(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
  float band(float a, float b, float r) { return smoothstep(a - 0.004, a + 0.004, r) * (1.0 - smoothstep(b - 0.004, b + 0.004, r)); }
  // How much of the ring is filled at r Saturn radii: C ring, B ring, Cassini Division, A ring with the Encke Gap.
  float fill(float r) {
    float fine = n1(r * 95.0) * 0.55 + n1(r * 260.0) * 0.45;
    float c = band(1.239, 1.527, r) * (0.10 + 0.16 * fine);
    float b = band(1.527, 1.951, r) * (0.70 + 0.30 * fine) * mix(0.8, 1.0, smoothstep(1.58, 1.68, r));
    float gap = band(1.951, 2.027, r) * 0.07;
    float a = band(2.027, 2.269, r) * (0.52 + 0.14 * fine) * (1.0 - 0.85 * band(2.211, 2.219, r));
    return c + b + gap + a;
  }`;

/** Saturn and its main rings, to scale. `radius` is the planet's; `tilt` lifts the rings toward us (0 is edge-on). */
export const Saturn = ({ radius, tilt, roll = 0, rings = 1, frame = 0 }: { radius: number; tilt: number; roll?: number; rings?: number; frame?: number }) => {
  // A new object every frame: the renderer skips a rotation that is the same object as before.
  const turn = new THREE.Euler(tilt, 0, roll, "ZXY");
  const sun = SUN.clone().applyQuaternion(new THREE.Quaternion().setFromEuler(turn).invert());
  const globe = useMemo(() => ({ sun: { value: new THREE.Vector3() }, rings: { value: 1 } }), []);
  const disc = useMemo(() => ({ sun: { value: new THREE.Vector3() }, rings: { value: 1 }, spin: { value: 0 } }), []);
  globe.sun.value.copy(sun); globe.rings.value = rings;
  disc.sun.value.copy(sun); disc.rings.value = rings; disc.spin.value = frame;
  return (
    <group rotation={turn} scale={radius}>
      <mesh scale={[1, 0.902, 1]}>
        <sphereGeometry args={[1, 128, 96]} />
        <shaderMaterial uniforms={globe}
          vertexShader={`varying vec3 vP; varying vec3 vN; varying vec3 vW;
            void main() { vP = position * vec3(1.0, 0.902, 1.0); vN = normalize(position / vec3(1.0, 0.902, 1.0)); vW = normalize(mat3(modelViewMatrix) * (position / vec3(1.0, 0.8136, 1.0)));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={`uniform vec3 sun; uniform float rings; varying vec3 vP; varying vec3 vN; varying vec3 vW; ${NOISE}
            void main() {
              float lit = max(dot(normalize(vN), sun), 0.0);
              float y = vP.y + 0.006 * sin(atan(vP.z, vP.x) * 5.0 + vP.y * 30.0);
              float s = n1(y * 9.0 + 20.0) * 0.6 + n1(y * 27.0 + 50.0) * 0.4;
              vec3 color = mix(vec3(0.62, 0.42, 0.2), vec3(0.95, 0.78, 0.5), smoothstep(0.2, 0.8, s));
              color = mix(color, vec3(0.55, 0.5, 0.4), smoothstep(0.66, 0.88, abs(vP.y)));
              float t = -vP.y / sun.y;
              if (t > 0.0) color *= 1.0 - 0.8 * rings * fill(length(vP.xz + sun.xz * t));
              float limb = pow(clamp(normalize(vW).z, 0.0, 1.0), 0.35);
              gl_FragColor = vec4(color * (pow(lit, 0.85) * 1.15 * limb + 0.012), 1.0);
              #include <colorspace_fragment>
            }`} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} visible={rings > 0}>
        <ringGeometry args={[1.23, 2.28, 300, 1]} />
        <shaderMaterial uniforms={disc} transparent depthWrite={false} side={THREE.DoubleSide}
          vertexShader={`varying vec3 vP; void main() { vP = vec3(position.x, 0.0, -position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={`uniform vec3 sun; uniform float rings; uniform float spin; varying vec3 vP; ${NOISE}
            void main() {
              float r = length(vP), f = fill(r);
              vec3 q = vP / vec3(1.0, 0.902, 1.0), d = normalize(sun / vec3(1.0, 0.902, 1.0));
              float b = dot(q, d), away = sqrt(max(dot(q, q) - b * b, 0.0));
              float light = b < 0.0 ? smoothstep(0.985, 1.015, away) : 1.0;
              float glint = 0.94 + 0.06 * sin(atan(vP.z, vP.x) * 2.0 + spin * 0.03);
              vec3 color = mix(vec3(0.42, 0.36, 0.3), vec3(0.93, 0.82, 0.66), smoothstep(0.05, 0.95, f)) * glint;
              gl_FragColor = vec4(color * mix(0.02, 0.95, light), clamp(f * 1.15, 0.0, 1.0) * rings);
              #include <colorspace_fragment>
            }`} />
      </mesh>
    </group>
  );
};

export const Earth = ({ radius, turn }: { radius: number; turn: number }) => {
  const uniforms = useMemo(() => ({ sun: { value: SUN } }), []);
  return (
    <mesh rotation={[0.3, turn, 0]} scale={radius}>
      <sphereGeometry args={[1, 40, 30]} />
      <shaderMaterial uniforms={uniforms}
        vertexShader={`varying vec3 vN; varying vec3 vP; void main() { vN = normalize(mat3(modelMatrix) * normal); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
        fragmentShader={`uniform vec3 sun; varying vec3 vN; varying vec3 vP;
          void main() {
            float land = sin(vP.x * 4.1 + 1.0) * sin(vP.y * 3.7 + 0.6) + 0.5 * sin(vP.z * 7.0 + vP.y * 5.0) * sin(vP.x * 8.0);
            float cloud = sin(vP.y * 13.0 + sin(vP.x * 6.0) * 1.6) * sin(vP.x * 7.0 + vP.z * 5.0);
            vec3 color = mix(vec3(0.03, 0.17, 0.6), vec3(0.16, 0.36, 0.1), smoothstep(0.2, 0.3, land));
            color = mix(color, vec3(0.95), max(smoothstep(0.45, 0.7, cloud) * 0.85, smoothstep(0.86, 0.92, abs(vP.y))));
            gl_FragColor = vec4(color * (max(dot(normalize(vN), sun), 0.0) * 1.35 + 0.1), 1.0);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  );
};

/** A lump of ice with radius of about 1. */
const lump = () => {
  const ball = new THREE.IcosahedronGeometry(1, 7);
  ball.deleteAttribute("uv");
  ball.deleteAttribute("normal");
  const g = mergeVertices(ball, 1e-4);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const h = 1 + 0.16 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.y * 2.7) + 0.09 * Math.sin(v.z * 6.3 + v.y * 4) + 0.045 * Math.sin(v.x * 13 + v.z * 9) * Math.sin(v.y * 12);
    p.setXYZ(i, v.x * h * 1.12, v.y * h * 0.88, v.z * h);
  }
  g.computeVertexNormals();
  return g;
};

export const Ice = ({ count, place }: { count: number; place: (i: number) => { at: V3; size: number; turn: number } }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(lump(), new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.75 }), count);
    m.frustumCulled = false;
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) m.setColorAt(i, tint.setHSL(0.09 + 0.5 * Math.round(random(`t${i}`) * 0.8), 0.18, 0.72 + 0.2 * random(`l${i}`)));
    return m;
  }, [count]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < count; i++) {
    const { at: a, size, turn } = place(i);
    o.position.set(...a); o.rotation.set(i + turn, i * 2.3 + turn * 0.7, i * 1.7); o.scale.setScalar(size); o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Three floors and a roof: 30 feet to the ridge, standing on y = 0. */
export const House = () => {
  const roof = useMemo(() => {
    const s = new THREE.Shape([new THREE.Vector2(-11.5, 0), new THREE.Vector2(11.5, 0), new THREE.Vector2(0, 6)]);
    return new THREE.ExtrudeGeometry(s, { depth: 21, bevelEnabled: false });
  }, []);
  return (
    <group>
      <mesh position={[0, 12, -10]}><boxGeometry args={[20, 24, 19]} /><meshStandardMaterial color="#C4553C" roughness={0.9} /></mesh>
      <mesh geometry={roof} position={[0, 24, -20.5]}><meshStandardMaterial color="#4A5468" roughness={0.9} /></mesh>
      {[8, 16].map((y) => <mesh key={y} position={[0, y, -0.4]}><boxGeometry args={[20.4, 0.5, 0.6]} /><meshStandardMaterial color="#F1E6D2" /></mesh>)}
      {[0, 1, 2].flatMap((f) => [-6.5, 0, 6.5].map((x) => f === 0 && x === 0 ? null : (
        <group key={`${f}${x}`} position={[x, f * 8 + 4.4, -0.4]}>
          <mesh><boxGeometry args={[3.7, 4.7, 0.5]} /><meshStandardMaterial color="#F1E6D2" /></mesh>
          <mesh position={[0, 0, 0.3]}><planeGeometry args={[2.9, 3.9]} /><meshBasicMaterial color="#FFD98A" /></mesh>
          <mesh position={[0, 0, 0.34]}><planeGeometry args={[0.3, 3.9]} /><meshBasicMaterial color="#F1E6D2" /></mesh>
        </group>
      )))}
      <mesh position={[0, 3.3, -0.2]}><boxGeometry args={[3.8, 6.6, 0.6]} /><meshStandardMaterial color="#2F4A5E" /></mesh>
    </group>
  );
};

const BLOCK = 105, SIDE = 64;
/** A city seen from the air, in meters. The paper ring shades the blocks below it. */
export const City = ({ ring }: { ring: number }) => {
  const count = SIDE * SIDE * 4;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), count);
    m.frustumCulled = false;
    return m;
  }, [count]);
  const o = useMemo(() => new THREE.Object3D(), []), tint = useMemo(() => new THREE.Color(), []);
  for (let i = 0; i < count; i++) {
    const cell = i >> 2, q = i & 3;
    const x = ((cell % SIDE) - SIDE / 2 + 0.5) * BLOCK + (q & 1 ? 21 : -21), z = (Math.floor(cell / SIDE) - SIDE / 2 + 0.5) * BLOCK + (q & 2 ? 21 : -21);
    const far = Math.hypot(x, z), park = random(`p${cell}`) < 0.08;
    const h = park ? 2 : 10 + random(`h${i}`) * 22 + Math.exp(-((far / 330) ** 2)) * 150 * random(`k${i}`);
    o.position.set(x, h / 2, z); o.scale.set(park ? 42 : 34, h, park ? 42 : 34); o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    const r = Math.hypot(x + 60, z - 50) / ring;
    const shade = r < 1 && r > 0.55 ? 0.45 : 1;
    if (park) tint.setRGB(0.1 * shade, 0.24 * shade, 0.09 * shade);
    else { const g = (0.2 + random(`g${i}`) * 0.2) * shade; tint.setRGB(g * 1.1, g * 0.95, g * 0.85); }
    mesh.setColorAt(i, tint);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[SIDE * BLOCK, SIDE * BLOCK]} /><meshStandardMaterial color="#1B212C" roughness={1} /></mesh>
      <primitive object={mesh} />
    </>
  );
};

/** The main rings cut from paper: B with C, then the A ring outside the Cassini Division. */
export const PaperRing = ({ radius }: { radius: number }) => (
  <group rotation={[-Math.PI / 2, 0, 0]} scale={radius}>
    {[[0.546, 0.86], [0.893, 1]].map(([a, b]) => (
      <mesh key={a}><ringGeometry args={[a, b, 200, 1]} /><meshBasicMaterial color="#F7F3E8" side={THREE.DoubleSide} /></mesh>
    ))}
  </group>
);

export const Stars = ({ seed }: { seed: string }) => (
  <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
    {Array.from({ length: 130 }, (_, i) => (
      <circle key={i} cx={random(`${seed}x${i}`) * 1080} cy={random(`${seed}y${i}`) * 1920} r={0.7 + random(`${seed}r${i}`) ** 5 * 2.2} fill="#EAF2FF" opacity={0.12 + random(`${seed}o${i}`) * 0.45} />
    ))}
  </svg>
);
