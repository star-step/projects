import { ThreeCanvas } from "@remotion/three";
import { useMemo, type ReactNode } from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import * as THREE from "three";

export type V3 = [number, number, number];
/** Canvas point to world point: one world unit is one canvas pixel. */
export const at = (x: number, y: number, z = 0): V3 => [x - 540, 960 - y, z];

export const Space = ({ seed, children }: { seed: string; children: ReactNode }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 130 }, (_, i) => {
          const r = 0.7 + random(`${seed}r${i}`) ** 5 * 2.2;
          return <circle key={i} cx={random(`${seed}x${i}`) * 1080} cy={(random(`${seed}y${i}`) * 1960 + frame * 0.14 * r) % 1960} r={r} fill="#FFF8EA" opacity={0.12 + random(`${seed}o${i}`) * 0.45} />;
        })}
      </svg>
      <ThreeCanvas width={1080} height={1920} flat orthographic camera={{ zoom: 1, position: [0, 0, 4000], near: 1, far: 9000 }}>
        <ambientLight intensity={0.22} />
        <directionalLight position={[-2300, 2300, 2000]} intensity={4.2} />
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const lump = (detail: number, rough: number, seed: string) => {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i), key = v.toArray().map((n) => n.toFixed(2)).join();
    if (!seen.has(key)) seen.set(key, 1 + (random(seed + key) - 0.5) * rough);
    v.multiplyScalar(seen.get(key)!);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};

const STONE = ["#6E6862", "#8A8178", "#5A5754", "#9C9184", "#77706C"].map((c) => new THREE.Color(c));
const TOYS = ["#FF4D5E", "#FFC93C", "#3FA9FF", "#C9F24B", "#FF8BD1"].map((c) => new THREE.Color(c));

type Rock = { p: V3; s: number; i: number };
/** A bed of loose rocks (or plastic balls). Its top is y = 0, its cut front face z = 0. `move` places each rock for this frame. */
export const Bed = ({ size, step, move, shade, balls = false, fill = 0.62 }: { size: V3; step: number; move?: (r: Rock) => V3; balls?: boolean; fill?: number; shade?: (r: Rock) => number }) => {
  const [w, h, d] = size;
  const { mesh, rocks, tints } = useMemo(() => {
    const rocks: Rock[] = [], nx = Math.ceil(w / step), ny = Math.max(1, Math.ceil(h / step)), nz = Math.ceil(d / step);
    for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      const i = rocks.length, j = (k: string) => (random(`${k}${i}`) - 0.5) * step * (balls ? 0.25 : 0.7);
      const s = step * (balls ? 0.54 : fill * (0.5 + random(`s${i}`) ** 2 * 0.95));
      rocks.push({ i, s, p: [(x + 0.5 + ((y + z) % 2) * 0.5) * step - w / 2 + j("x"), -(y + 0.5) * step + j("y"), -(z + 0.3) * step + j("z")] });
    }
    const mesh = new THREE.InstancedMesh(
      balls ? new THREE.SphereGeometry(1, 20, 14) : lump(1, 0.5, "rock"),
      new THREE.MeshStandardMaterial({ roughness: balls ? 0.35 : 1, flatShading: !balls }), rocks.length);
    mesh.frustumCulled = false;
    const tints = rocks.map((r) => {
      const c = (balls ? TOYS : STONE)[Math.floor(random(`c${r.i}`) * 5)].clone();
      c.multiplyScalar(Math.max(0.45, 1 + (r.p[1] / h) * 0.5) * (balls ? 0.85 : 0.8 + random(`l${r.i}`) * 0.4));
      mesh.setColorAt(r.i, c);
      return c;
    });
    return { mesh, rocks, tints };
  }, [w, h, d, step, balls, fill]);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const r of rocks) {
    const p = move ? move(r) : r.p;
    const spin = (p[1] - r.p[1]) * 0.01;
    q.setFromEuler(e.set(random(`a${r.i}`) * 6 + spin, random(`b${r.i}`) * 6 + spin, 0));
    mesh.setMatrixAt(r.i, m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(r.s, r.s, r.s)));
  }
  if (shade) {
    const c = new THREE.Color();
    for (const r of rocks) mesh.setColorAt(r.i, c.copy(tints[r.i]).multiplyScalar(shade(r)));
    mesh.instanceColor!.needsUpdate = true;
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** Rocks making room for something of radius R whose lowest point is `deep` below the surface, at (0, hz). `t` is seconds since contact. */
export const giveWay = (R: number, deep: number, hz: number, t: number, lift = 1) => ({ p: [x, y, z], i }: Rock): V3 => {
  const dx = x, dz = z - hz, r = Math.hypot(dx, dz) || 1, below = -y - deep;
  const side = ease(1 - below / (R * 0.5)) * ease(deep / (R * 0.3));
  const room = r < R * 1.9 ? (R * 1.12 + (r / (R * 1.9)) * R * 0.78 - r) * side : 0;
  const push = below > 0 ? ease(1 - r / (R * 1.5)) * ease(1 - below / (R * 1.4)) * R * 0.25 * ease(deep / R) : 0;
  const loose = -y < R * 0.45 && r < R * 2.6 && random(`f${i}`) < 0.5 && t > 0;
  const speed = loose ? (0.25 + random(`v${i}`)) * R * 0.55 * lift * (1.3 - r / (R * 2.6)) : 0;
  const k = room / r;
  return [x + dx * k + (loose ? (dx / r) * speed * t * 0.5 : 0), y - push + speed * Math.max(0, t), z + dz * k];
};

/** Rocks around a bowl of radius R, `deep` at the middle, with a low rim. */
export const bowl = (R: number, deep: number, cz: number) => ({ p: [x, y, z] }: Rock): V3 => {
  const q = Math.hypot(x, z - cz) / R;
  return [x, y - deep * ease((1.02 - q) * 1.6) + deep * 0.16 * Math.exp(-(((q - 1.08) / 0.12) ** 2)), z];
};

/** Simplified OSIRIS-REx, in feet. The origin is the bottom of the sampling head. `wing` raises the solar panels, `fire` runs the thrusters. */
export const Probe = ({ wing = 0, fire = 0, flicker = 0 }: { wing?: number; fire?: number; flicker?: number }) => {
  const foil = <meshStandardMaterial color="#D9A441" roughness={0.5} metalness={0.15} />, grey = <meshStandardMaterial color="#C9CCD2" roughness={0.6} />;
  const dish = useMemo(() => new THREE.LatheGeometry(Array.from({ length: 20 }, (_, i) => new THREE.Vector2((i / 19) * 3, (i / 19) ** 2 * 1)), 48), []);
  return (
    <group>
      <Arm />
      <group position={[0, 11, 0]}>
        <mesh position={[0, 3, 0]}><boxGeometry args={[7, 6, 7]} />{foil}</mesh>
        <mesh position={[0, 0.25, 0]}><boxGeometry args={[8, 0.5, 8]} />{grey}</mesh>
        <mesh position={[0, 6.1, 0]}><boxGeometry args={[8, 0.4, 8]} />{grey}</mesh>
        {[-2.3, 0, 2.3].map((x) => <mesh key={x} position={[x, 3.1, 3.6]}><boxGeometry args={[1.5, 3.6, 0.3]} /><meshStandardMaterial color={x ? "#3D3F47" : "#EDE8DC"} /></mesh>)}
        <mesh position={[0, 7.6, 0]}><cylinderGeometry args={[0.5, 0.9, 2.6, 20]} />{grey}</mesh>
        <mesh geometry={dish} position={[0, 8.6, 0]}><meshStandardMaterial color="#F4F1E8" side={THREE.DoubleSide} /></mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 4, 5.6, 0]} rotation={[0, 0, s * wing]}>
            <group position={[s * 3.06, 0, 0]} rotation={[0.5, 0, 0]}>
              <mesh><boxGeometry args={[6.1, 0.18, 7.4]} /><meshStandardMaterial color="#2B4C9B" roughness={0.4} /></mesh>
              {[-2, -1, 0, 1, 2].map((i) => <mesh key={i} position={[i * 1.1, 0.02, 0]}><boxGeometry args={[0.1, 0.2, 7.42]} /><meshStandardMaterial color="#9DB4E8" /></mesh>)}
              {[-1, 0, 1].map((i) => <mesh key={i} position={[0, 0.02, i * 2.2]}><boxGeometry args={[6.12, 0.2, 0.1]} /><meshStandardMaterial color="#9DB4E8" /></mesh>)}
            </group>
          </group>
        ))}
        {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
          <group key={`${x}${z}`} position={[x * 3.4, -0.3, z * 3.4]}>
            <mesh><coneGeometry args={[0.45, 0.8, 16, 1, true]} /><meshStandardMaterial color="#777B85" side={THREE.DoubleSide} /></mesh>
            {fire > 0 && [1, 0.6].map((k) => (
              <mesh key={k} position={[0, -0.3 - (4.2 + flicker) * k * fire, 0]}>
                <coneGeometry args={[1.15 * k, (8.4 + flicker * 2) * k * fire, 20, 1, true]} />
                <meshBasicMaterial color="#CFE4FF" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        )))}
      </group>
    </group>
  );
};

/** The sampling arm: a head one foot wide on an eleven-foot arm. */
export const Arm = () => (
  <group>
    <mesh position={[0, 0.14, 0]}><cylinderGeometry args={[0.5, 0.5, 0.28, 48]} /><meshStandardMaterial color="#E9E6DD" roughness={0.5} /></mesh>
    <mesh position={[0, 0.14, 0]}><cylinderGeometry args={[0.508, 0.508, 0.1, 48]} /><meshStandardMaterial color="#4B4E58" /></mesh>
    <mesh position={[0, 0.36, 0]}><cylinderGeometry args={[0.2, 0.42, 0.18, 32]} /><meshStandardMaterial color="#D9A441" /></mesh>
    <mesh position={[0, 5.7, 0]}><cylinderGeometry args={[0.13, 0.13, 10.6, 20]} /><meshStandardMaterial color="#D5D8DE" /></mesh>
    {[0.8, 5.2].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.22, 0.22, 0.4, 24]} /><meshStandardMaterial color="#D9A441" /></mesh>)}
  </group>
);

/** Bennu: a spinning-top shape, widest at the equator, strewn with boulders. Radius 1 at the equator. */
export const Bennu = ({ radius, turn }: { radius: number; turn: number }) => {
  const mesh = useMemo(() => {
    const shape = (v: THREE.Vector3) => {
      const a = Math.atan2(v.z, v.x), lat = Math.abs(v.y);
      return 0.985 - 0.13 * Math.sin(Math.PI * lat) ** 2 + 0.02 * Math.exp(-((lat / 0.2) ** 2)) + 0.014 * Math.cos(4 * a) + 0.012 * Math.sin(3 * a + v.y * 5) - lat ** 3 * 0.05;
    };
    const g = new THREE.IcosahedronGeometry(1, 40), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i), key = v.toArray().map((n) => n.toFixed(3)).join();
      v.multiplyScalar(shape(v) + (random(key) - 0.5) * 0.012);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    const n = 2600, rocks = new THREE.InstancedMesh(lump(1, 0.5, "rock"), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const y = random(`by${i}`) * 2 - 1, a = random(`ba${i}`) * Math.PI * 2, c = Math.sqrt(1 - y * y), v = new THREE.Vector3(c * Math.cos(a), y, c * Math.sin(a));
      const s = 0.007 + random(`bs${i}`) ** 9 * 0.06;
      v.multiplyScalar(shape(v));
      rocks.setMatrixAt(i, m.compose(v, q.setFromEuler(new THREE.Euler(i, i * 2, 0)), new THREE.Vector3(s * 1.25, s * 0.9, s)));
      rocks.setColorAt(i, STONE[i % 5].clone().multiplyScalar(0.8 + random(`bl${i}`) * 0.45));
    }
    rocks.frustumCulled = false;
    const group = new THREE.Group();
    group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#6B655F", roughness: 1, flatShading: true })), rocks);
    return group;
  }, []);
  return <group scale={radius} rotation={[0.1, 0, 0.12]}><primitive object={mesh} rotation={[0, turn, 0]} /></group>;
};

/** A stepped skyscraper of height 1 (443 m to the tip of the mast), standing on the origin. */
export const Tower = () => (
  <group>
    {([[0, 0.06, 0.29], [0.06, 0.17, 0.22], [0.17, 0.66, 0.155], [0.66, 0.79, 0.115], [0.79, 0.86, 0.06], [0.86, 1, 0.014]] as V3[]).map(([a, b, w], i) => (
      <group key={i}>
        <mesh position={[0, (a + b) / 2, 0]}><boxGeometry args={[w, b - a, w * 0.7]} /><meshStandardMaterial color="#E4D9C0" roughness={0.9} /></mesh>
        {i < 4 && Array.from({ length: 5 }, (_, k) => <mesh key={k} position={[((k - 2) * w) / 5.5, (a + b) / 2, w * 0.35]}><boxGeometry args={[w * 0.07, (b - a) * 0.94, 0.004]} /><meshStandardMaterial color="#5B5A66" /></mesh>)}
      </group>
    ))}
  </group>
);

/** A space boot and lower leg, sole on the origin, toe towards +x. About 300 units long. */
export const Boot = () => {
  const white = <meshStandardMaterial color="#F3F1EA" roughness={0.8} />, dark = <meshStandardMaterial color="#565A66" roughness={0.9} />;
  return (
    <group>
      <mesh position={[20, 16, 0]} scale={[1, 1, 0.48]} ><cylinderGeometry args={[150, 150, 32, 48]} />{dark}</mesh>
      <mesh position={[85, 62, 0]} scale={[90, 52, 66]}><sphereGeometry args={[1, 32, 24]} />{white}</mesh>
      <mesh position={[-45, 90, 0]} scale={[1, 1, 0.85]}><cylinderGeometry args={[76, 84, 130, 40]} />{white}</mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <mesh key={i} position={[-45, 175 + i * 62, 0]} scale={[1, 0.62, 0.9]}><sphereGeometry args={[88 + i * 2, 32, 20]} />{white}</mesh>)}
      <mesh position={[-45, 158, 0]} scale={[1, 1, 0.9]}><cylinderGeometry args={[86, 86, 20, 40]} /><meshStandardMaterial color="#FF7A45" /></mesh>
    </group>
  );
};
