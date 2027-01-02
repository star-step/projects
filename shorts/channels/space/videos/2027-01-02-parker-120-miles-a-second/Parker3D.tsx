import { ThreeCanvas } from "@remotion/three";
import { useMemo, type ReactNode } from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import * as THREE from "three";

export type V3 = [number, number, number];
/** Canvas point to world point: one world unit is one canvas pixel. */
export const at = (x: number, y: number, z = 0): V3 => [x - 540, 960 - y, z];

/** Stars, streaming by `flow` pixels a frame, a glow where the Sun is, and the 3D scene lit from `sun`. */
export const Space = ({ seed, sun, glow, flow = 0, ambient = 0.3, children }: {
  seed: string; sun: V3; glow?: { x: number; y: number; r: number; o?: number }; flow?: number; ambient?: number; children: ReactNode;
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 110 }, (_, i) => {
          const near = 0.35 + random(`${seed}r${i}`) ** 3, r = 0.8 + near * 1.5;
          const x = random(`${seed}x${i}`) * 1080, y = (random(`${seed}y${i}`) * 2100 + frame * flow * near) % 2100 - 90;
          return <line key={i} x1={x} x2={x} y1={y} y2={y - flow * near * 1.3 - 0.1} stroke="#FFF3E0" strokeWidth={r * 1.6} strokeLinecap="round" opacity={0.12 + random(`${seed}o${i}`) * 0.4} />;
        })}
        {glow && (
          <>
            <defs>
              <radialGradient id="glow">
                <stop offset="0%" stopColor="#FFD9A0" /><stop offset="35%" stopColor="#FF8A1F" stopOpacity={0.55} />
                <stop offset="70%" stopColor="#C23A08" stopOpacity={0.16} /><stop offset="100%" stopColor="#C23A08" stopOpacity={0} />
              </radialGradient>
            </defs>
            <circle cx={glow.x} cy={glow.y} r={glow.r * (1 + 0.012 * Math.sin(frame * 0.13))} fill="url(#glow)" opacity={glow.o ?? 1} />
          </>
        )}
      </svg>
      <ThreeCanvas width={1080} height={1920} flat orthographic camera={{ zoom: 1, position: [0, 0, 4000], near: 1, far: 9000 }}>
        <ambientLight intensity={ambient} />
        <directionalLight position={sun} intensity={4.4} color="#FFE9CC" />
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** A churning Sun of radius 1, brightest in the middle. `grain` sets how fine its surface is. */
export const Sun = ({ radius, grain = 7 }: { radius: number; grain?: number }) => {
  const frame = useCurrentFrame();
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, g: { value: grain } },
    vertexShader: "varying vec3 p; varying vec3 n; void main(){ p=position; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 p; varying vec3 n; uniform float t; uniform float g;
      float h(vec3 q){ q=fract(q*.3183+.1); q*=17.; return fract(q.x*q.y*q.z*(q.x+q.y+q.z)); }
      float v(vec3 q){ vec3 i=floor(q),f=fract(q); f=f*f*(3.-2.*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 q=p*g+20.; float a=v(q+vec3(0,t,0))*.5+v(q*2.3-vec3(t,0,0))*.3+v(q*5.1+vec3(0,0,t))*.2;
        float e=pow(max(n.z,0.),.45); vec3 c=mix(vec3(.80,.20,.02),vec3(1.,.60,.12),smoothstep(.25,.6,a)); c=mix(c,vec3(1.,.90,.58),smoothstep(.52,.8,a));
        gl_FragColor=vec4(c*(.55+.5*e),1.); }`,
  }), [grain]);
  material.uniforms.t.value = frame * 0.012;
  return <mesh scale={radius}><sphereGeometry args={[1, 96, 64]} /><primitive object={material} attach="material" /></mesh>;
};

/** A solid with its sunward (+Y) face flat: simplified Parker Solar Probe, in feet. The front of the shield is y = 0. */
export const Parker = ({ hot = 0 }: { hot?: number }) => {
  const front = useMemo(() => new THREE.Color("#F6F1E6").lerp(new THREE.Color("#FFB45A"), hot), [hot]);
  const fin = useMemo(() => {
    const s = new THREE.Shape([new THREE.Vector2(-1.35, 0), new THREE.Vector2(1.35, 0), new THREE.Vector2(0.9, -2.5), new THREE.Vector2(-0.9, -2.5)]);
    return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false });
  }, []);
  const gold = <meshStandardMaterial color="#D39A3A" roughness={0.5} metalness={0.1} />;
  const grey = <meshStandardMaterial color="#C4C6CC" roughness={0.6} />;
  return (
    <group>
      {/* shield: white front, foam core, dark back */}
      <mesh position={[0, -0.03, 0]}><cylinderGeometry args={[4, 4, 0.06, 72]} /><meshStandardMaterial color={front} emissive="#FF7A1A" emissiveIntensity={hot * 0.6} /></mesh>
      <mesh position={[0, -0.1875, 0]}><cylinderGeometry args={[3.98, 3.9, 0.255, 72]} /><meshStandardMaterial color="#5B5552" roughness={1} /></mesh>
      <mesh position={[0, -0.345, 0]}><cylinderGeometry args={[3.9, 3.8, 0.06, 72]} /><meshStandardMaterial color="#8D8884" /></mesh>
      {/* struts and radiators */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i * Math.PI) / 3;
        return <group key={i} rotation={[0, a, 0]}><mesh position={[1.75, -1.9, 0]} rotation={[0, 0, -0.2]}><cylinderGeometry args={[0.07, 0.07, 3.2, 10]} />{grey}</mesh></group>;
      })}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI) / 2 + 0.4, 0]}><mesh geometry={fin} position={[0, -0.75, 1.75]} rotation={[0.16, 0, 0]}><meshStandardMaterial color="#3E4350" roughness={0.5} side={THREE.DoubleSide} /></mesh></group>
      ))}
      {/* hexagonal body */}
      <mesh position={[0, -5.9, 0]} rotation={[0, 0.3, 0]}><cylinderGeometry args={[1.65, 1.65, 4.6, 6]} /><meshStandardMaterial color="#D39A3A" roughness={0.5} metalness={0.1} flatShading /></mesh>
      <mesh position={[0, -3.55, 0]} rotation={[0, 0.3, 0]}><cylinderGeometry args={[1.8, 1.8, 0.16, 6]} />{grey}</mesh>
      <mesh position={[0, -8.3, 0]} rotation={[0, 0.3, 0]}><cylinderGeometry args={[1.8, 1.8, 0.16, 6]} />{grey}</mesh>
      <mesh position={[0, -9.1, 0]}><cylinderGeometry args={[0.5, 0.35, 1.4, 20]} />{gold}</mesh>
      {[0, 1].map((i) => <mesh key={i} position={[i ? 0.5 : -0.6, -5 - i * 1.7, 1.55]}><boxGeometry args={[0.9, 0.9, 0.35]} /><meshStandardMaterial color={i ? "#EFE9DD" : "#3A3D47"} /></mesh>)}
      {/* solar wings, folded back into the shade */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.6, -4.3, 0]} rotation={[0, 0, s * 0.3]}>
          <mesh position={[s * 0.15, -1.9, 0]}><boxGeometry args={[0.14, 3.7, 2.2]} /><meshStandardMaterial color="#30509C" roughness={0.4} /></mesh>
          {[0, 1, 2, 3].map((i) => <mesh key={i} position={[s * 0.15, -0.5 - i * 0.95, 0]}><boxGeometry args={[0.17, 0.06, 2.22]} /><meshStandardMaterial color="#A9BDEB" /></mesh>)}
        </group>
      ))}
      {/* four whip antennas that reach past the shield */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI) / 2 + 0.75, 0]}><mesh position={[4.1, -1, 0]} rotation={[0, 0, Math.PI / 2 - 0.12]}><cylinderGeometry args={[0.035, 0.035, 5, 8]} /><meshStandardMaterial color="#E8E4DA" /></mesh></group>
      ))}
    </group>
  );
};

/** A cloudy ball for Venus. */
export const Venus = ({ radius, turn }: { radius: number; turn: number }) => {
  const map = useMemo(() => {
    const w = 256, h = 128, d = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = (x / w) * Math.PI * 2, b = y / h;
      const c = 0.5 + 0.25 * Math.sin(b * 26 + Math.sin(a * 2 + b * 9) * 1.3) + 0.2 * Math.sin(b * 55 + Math.sin(a * 3) * 1.1), i = (y * w + x) * 4;
      d.set([205 + c * 40, 160 + c * 50, 95 + c * 60, 255], i);
    }
    const t = new THREE.DataTexture(d, w, h);
    t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return t;
  }, []);
  return <mesh scale={radius} rotation={[0.2, turn, 0.15]}><sphereGeometry args={[1, 64, 48]} /><meshStandardMaterial map={map} roughness={1} /></mesh>;
};
