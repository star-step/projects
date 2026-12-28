import { ThreeCanvas } from "@remotion/three";
import { useMemo, type ReactNode } from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import * as THREE from "three";

/** Planet radius over star radius: 0.844 Jupiter radii against 0.877 Sun radii. */
export const RATIO = 0.099;

const vertex = `
  varying vec3 vNormalView; varying vec3 vObject; varying vec3 vToEye;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vToEye = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(-eye.xyz);
    vObject = normalize(position);
    gl_Position = projectionMatrix * eye;
  }`;

const noise = `
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;

const starFragment = `
  uniform float time; uniform float grain;
  varying vec3 vNormalView; varying vec3 vObject; varying vec3 vToEye;
  ${noise}
  void main() {
    float mu = clamp(dot(normalize(vNormalView), normalize(vToEye)), 0.0, 1.0);
    vec3 p = vObject * grain;
    float cells = noise(p + vec3(0.0, 0.0, time)) * 0.6 + noise(p * 2.3 - vec3(time, 0.0, 0.0)) * 0.4;
    float spots = noise(vObject * 5.0 + 3.0);
    float light = (0.35 + 0.65 * sqrt(mu)) * (0.78 + 0.34 * cells) * (0.82 + 0.25 * smoothstep(0.15, 0.4, spots));
    vec3 color = mix(vec3(0.42, 0.05, 0.003), vec3(0.95, 0.33, 0.05), clamp(light, 0.0, 1.0));
    color = mix(color, vec3(1.0, 0.62, 0.22), smoothstep(0.75, 1.15, light));
    gl_FragColor = vec4(color * (0.35 + 0.65 * light), 1.0);
    #include <colorspace_fragment>
  }`;

export const Star = ({ radius = 1, grain = 26 }: { radius?: number; grain?: number }) => {
  const frame = useCurrentFrame();
  const uniforms = useMemo(() => ({ time: { value: 0 }, grain: { value: grain } }), [grain]);
  uniforms.time.value = frame * 0.012;
  return (
    <group>
      <mesh rotation={[0.2, frame * 0.0012, 0]}>
        <sphereGeometry args={[radius, 128, 96]} />
        <shaderMaterial vertexShader={vertex} fragmentShader={starFragment} uniforms={uniforms} />
      </mesh>
      <Glow radius={radius} />
    </group>
  );
};

const Glow = ({ radius }: { radius: number }) => {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    const fill = g.createRadialGradient(256, 256, 0, 256, 256, 256);
    // The star's edge is at 1 / 1.7 of the sprite's half width.
    fill.addColorStop(0.57, "rgba(255,120,30,0.42)");
    fill.addColorStop(0.68, "rgba(255,95,20,0.14)");
    fill.addColorStop(1, "rgba(255,80,10,0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <sprite scale={radius * 3.4} position={[0, 0, 0]} renderOrder={-1}>
      <spriteMaterial map={map} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
};

/** Banded gas giant, lit by whatever lights are in the scene. */
export const Giant = ({ radius, position = [0, 0, 0], tint = "plum", opacity = 1 }: {
  radius: number; position?: [number, number, number]; tint?: "plum" | "ice"; opacity?: number;
}) => {
  const frame = useCurrentFrame();
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const g = c.getContext("2d")!;
    const colors = tint === "plum" ? ["#C98F7A", "#8E5A66", "#E3BE9C", "#A56B62", "#6E4659", "#D8A58A"] : ["#6F8FC4", "#9DB8DE", "#58739F"];
    for (let x = 0; x < 512; x++) {
      for (let y = 0; y < 256; y += 2) {
        const wave = Math.sin((x / 512) * Math.PI * 8 + y * 0.11) * 3 + Math.sin((x / 512) * Math.PI * 22 + y * 0.3) * 1.5;
        g.fillStyle = colors[Math.floor((y + wave + 20) / 19) % colors.length];
        g.fillRect(x, y, 1, 2);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [tint]);
  return (
    <mesh position={position} rotation={[0.15, frame * 0.02, 0.1]}>
      <sphereGeometry args={[radius, 64, 48]} />
      <meshStandardMaterial map={map} roughness={1} metalness={0} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
};

/** A circular orbit as a thin tube, in the horizontal plane. */
export const Ring = ({ radius, color, opacity = 1, width = 0.012, dashed = false }: {
  radius: number; color: string; opacity?: number; width?: number; dashed?: boolean;
}) => {
  const pieces = dashed ? 48 : 1;
  const arc = dashed ? (Math.PI * 2 * 0.5) / pieces : Math.PI * 2;
  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      {Array.from({ length: pieces }, (_, i) => (
        <mesh key={i} rotation={[0, 0, (i / pieces) * Math.PI * 2]}>
          <torusGeometry args={[radius, width, 8, dashed ? 6 : 200, arc]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

export const Sky = ({ seed }: { seed: string }) => {
  const frame = useCurrentFrame();
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: 110 }, (_, i) => (
        <circle key={i} cx={random(`${seed}x${i}`) * 1160 - 40 - frame * 0.08} cy={random(`${seed}y${i}`) * 1920}
          r={0.7 + random(`${seed}r${i}`) ** 4 * 2} fill="#DDE3FF" opacity={0.15 + random(`${seed}o${i}`) * 0.5} />
      ))}
    </svg>
  );
};

/** Head-on view, straight along the line from Earth. World units are star radii; `px` is one star radius on screen. */
export const HeadOn = ({ px, cy, children }: { px: number; cy: number; children: ReactNode }) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} orthographic flat camera={{ position: [0, 0, 20], zoom: px, near: 0.1, far: 60 }}>
      <group position={[0, (960 - cy) / px, 0]}>{children}</group>
    </ThreeCanvas>
  </AbsoluteFill>
);
