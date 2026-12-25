import type { CSSProperties, ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

type P = k.Projection;
type XZ = [number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const FERRITE = "#1B7186";
const LIVE = "#E8871E";

/* ---------- the machine, in world units: the cut plane is y = 0, z is up, the pot stands on z = 0 ---------- */

const AZIMUTH = 62;
const ELEVATION = 22;
/** Camera that puts world point (x, 0, z) at (540, screenY). */
const camera = (x: number, z: number, scale: number, screenY: number, screenX = 540): P => {
  const base: P = { origin: [0, 0], scale, azimuth: AZIMUTH, elevation: ELEVATION };
  const [sx, sy] = k.iso([x, 0, z], base);
  return { ...base, origin: [screenX - sx, screenY - sy] };
};

const Raw = ({ html }: { html: string }) => <g dangerouslySetInnerHTML={{ __html: html }} />;

/** Colours a kit solid by swapping the four shades it is painted with. */
const Tint = ({ shades, line = palette.ink, children }: { shades: string[]; line?: string; children: ReactNode }) => (
  <g style={{
    "--anatomy-shade-0": shades[0], "--anatomy-shade-1": shades[1], "--anatomy-shade-2": shades[2], "--anatomy-shade-3": shades[3],
    "--anatomy-top": shades[4], "--anatomy-paper": shades[2], "--anatomy-hi": line, "--anatomy-mid": line, "--anatomy-faint": line,
  } as CSSProperties}>{children}</g>
);
const STEEL = ["#BFC3C8", "#CDD0D4", "#DADCDF", "#E4E6E8", "#F1F2F3"];
const SHELL = ["#D8D4CA", "#E3DFD6", "#ECE9E1", "#F5F3ED", "#FFFFFF"];
const RED = ["#8F1F10", "#A82715", "#C4301C", "#D2452F", "#E2654F"];
const TEAL = ["#0F4F5F", "#155F72", "#1B7186", "#2A859B", "#4BA3B7"];
const GREY = ["#7E848C", "#8D939B", "#9CA2A9", "#ABB0B6", "#C0C4C9"];
const WATER = ["#7DB6DA", "#8BC0E1", "#9ACAE7", "#A8D3EC", "#C3E3F4"];
const RICE = ["#E9DDBD", "#EFE5CA", "#F4ECD6", "#F8F2E1", "#FDF9EE"];
const HOT = ["#D06A12", "#DC781A", "#E8871E", "#EF9A3C", "#F6B566"];

const blend = (a: string[], b: string[], t: number) => a.map((from, i) => {
  const c = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `rgb(${[1, 3, 5].map((at) => Math.round(mix(c(from, at), c(b[i], at), t))).join(",")})`;
});

const backArc = (r: number, steps = 48): k.Plane[] =>
  Array.from({ length: steps + 1 }, (_, i) => { const a = Math.PI + (i / steps) * Math.PI; return [r * Math.cos(a), r * Math.sin(a)]; });
/** Rear half of a tube, and of a disc: the front half is cut away. */
const halfTube = (inner: number, outer: number, z: number, h: number, p: P) => {
  const paths = k.extrude([...backArc(outer), ...backArc(inner).reverse()], z, h, p, { convex: false });
  // The kit also strokes the hidden edges of a hollow outline, so its edges are drawn here.
  const top = z + h, limb = ((AZIMUTH - 90) * Math.PI) / 180;
  const arc = (r: number, from: number, to: number, at: number) =>
    Array.from({ length: 41 }, (_, i): k.Point3 => { const a = mix(from, to, i / 40); return [r * Math.cos(a), r * Math.sin(a), at]; });
  const d = (points: k.Point3[], closed = false) => k.pathOf(points.map((q) => k.iso(q, p)), closed);
  const outline = [-1, 1].map((s) => d([[s * inner, 0, z], [s * outer, 0, z], [s * outer, 0, top], [s * inner, 0, top]], true)).join("")
    + d([...arc(outer, 0, limb, z), ...arc(outer, limb, -Math.PI, top)])
    + d(arc(inner, 0, -Math.PI, top));
  return k.solidSvg({ ...paths, outline, crease: "" });
};
const halfDisc = (r: number, z: number, h: number, p: P) => k.solidSvg(k.extrude(backArc(r), z, h, p));
const post = (x: number, r: number, z: number, h: number, p: P) => k.solidSvg(k.cylinder(x, 0, r, z, h, p, 48));

/** A convex outline in the x-z plane, thick in y. */
const Plate = ({ p, poly, y0, y1, shades }: { p: P; poly: XZ[]; y0: number; y1: number; shades: string[] }) => {
  const d = (points: k.Point3[]) => k.pathOf(points.map((q) => k.iso(q, p)), true);
  const area = poly.reduce((sum, [x, z], i) => { const [u, w] = poly[(i + 1) % poly.length]; return sum + x * w - u * z; }, 0);
  const view = k.towardViewer(p);
  const e = (ELEVATION * Math.PI) / 180;
  return (
    <g stroke={palette.ink} strokeWidth={2.5} strokeLinejoin="round">
      {poly.map(([x, z], i) => {
        const [u, w] = poly[(i + 1) % poly.length];
        const s = Math.sign(area) / Math.hypot(u - x, w - z);
        const nx = (w - z) * s, nz = -(u - x) * s;
        if (nx * view[0] * Math.cos(e) + nz * Math.sin(e) <= 0) return null;
        return <path key={i} d={d([[x, y0, z], [u, y0, w], [u, y1, w], [x, y1, z]])} fill={nz > 0.5 ? shades[4] : shades[1]} />;
      })}
      <path d={d(poly.map(([x, z]) => [x, y1, z]))} fill={shades[2]} />
    </g>
  );
};

const PIVOT: XZ = [70, -92];
const DROP = 22;
const FERRITE_Z = -22;
const CONTACT = 122;

/** Spring from the heater plate to the magnet's flange: the half behind the magnet, or the half in front. */
const spring = (p: P, bottom: number, front: boolean) => {
  const turns = 4, r = 23, top = -12, n = turns * 40;
  const [vx, vy] = k.towardViewer(p);
  const runs: k.Flat[][] = [];
  let open = false;
  for (let i = 0; i <= n; i++) {
    const a = (i / 40) * Math.PI * 2;
    if ((Math.cos(a) * vx + Math.sin(a) * vy > 0) !== front) { open = false; continue; }
    if (!open) runs.push([]);
    open = true;
    runs[runs.length - 1].push(k.iso([r * Math.cos(a), r * Math.sin(a), mix(top, bottom, i / n)], p));
  }
  const d = runs.map((run) => k.pathOf(run)).join("");
  const w = 2.6 * p.scale;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={palette.ink} strokeWidth={w + 4} />
      <path d={d} stroke={front ? "#D5D9DE" : "#9AA0A8"} strokeWidth={w} />
    </g>
  );
};

type State = {
  /** 1: the magnet is up against the ferrite. 0: it has dropped. */ held: number;
  /** 1: full of water. 0: all absorbed. */ water: number;
  /** 1: the ferrite is magnetic. */ magnetic?: number;
  boiling?: number;
  arrows?: boolean;
};

const Pot = ({ p, water, boiling = 0 }: { p: P; water: number; boiling?: number }) => {
  const frame = useCurrentFrame();
  const bed = mix(56, 32, water);
  const level = bed + 30 * water;
  const cut = (x: number, z: number) => k.iso([x, 0, z], p);
  return (
    <>
      <Tint shades={STEEL}>
        <Raw html={halfDisc(105, 0, 5, p)} />
        <Raw html={halfTube(100, 105, 5, 70, p)} />
      </Tint>
      <Tint shades={blend(RICE, WATER, water * 0.55)}><Raw html={halfDisc(100, 5, bed - 5, p)} /></Tint>
      {water > 0.02 && <Tint shades={WATER} line="#3E7FA8"><Raw html={halfDisc(100, bed, level - bed, p)} /></Tint>}
      {Array.from({ length: 110 }, (_, i) => {
        const [x, y] = cut(-93 + random(`gx${i}`) * 186, 9 + random(`gz${i}`) * (bed - 13));
        return <ellipse key={i} cx={x} cy={y} rx={mix(4.2, 3.2, water) * p.scale} ry={1.5 * p.scale} transform={`rotate(${random(`gr${i}`) * 180} ${x} ${y})`} fill="#FFFDF6" stroke="#B9A877" strokeWidth={1.5} />;
      })}
      {water > 0.05 && Array.from({ length: 22 }, (_, i) => {
        const t = (frame / (26 + random(`bs${i}`) * 16) + random(`bt${i}`)) % 1;
        const [x, y] = cut(-90 + random(`bx${i}`) * 180, mix(9, level - 3, t));
        return <circle key={i} cx={x} cy={y} r={(1 + 1.6 * t) * p.scale} fill="#FFFFFF" fillOpacity={0.75} stroke="#3E7FA8" strokeWidth={2} opacity={boiling} />;
      })}
    </>
  );
};

const Switch = ({ p, held, magnetic = 1, arrows = false }: { p: P; held: number; magnetic?: number; arrows?: boolean }) => {
  const frame = useCurrentFrame();
  const top = FERRITE_Z - DROP * (1 - held);
  const angle = Math.asin(mix(-DROP / 2, DROP / 2, held) / PIVOT[0]);
  /** Point on the rocker: s along it from the pivot toward the contacts, n above it. */
  const on = (s: number, n: number): XZ => [PIVOT[0] - s * Math.cos(angle) + n * Math.sin(angle), PIVOT[1] + s * Math.sin(angle) + n * Math.cos(angle)];
  const shut = Math.asin(DROP / 2 / PIVOT[0]);
  const fixedX = PIVOT[0] - CONTACT * Math.cos(shut);
  const fixedZ = PIVOT[1] + CONTACT * Math.sin(shut) + 9;
  const live = held > 0.97;
  const wire = k.pathOf([k.iso([fixedX, 0, fixedZ + 5], p), k.iso([fixedX, 0, -12], p)]);
  return (
    <>
      <Tint shades={live ? HOT : STEEL}><Raw html={halfTube(28, 90, -12, 12, p)} /></Tint>
      <path d={wire} stroke={palette.ink} strokeWidth={3 * p.scale + 4} />
      <path d={wire} stroke={live ? LIVE : "#B9BEC5"} strokeWidth={3 * p.scale} />
      {live && <path d={wire} stroke="#FFF3DC" strokeWidth={1.4 * p.scale} strokeDasharray={`${3 * p.scale} ${5 * p.scale}`} strokeDashoffset={frame * 2} />}
      {spring(p, top - 14, false)}
      <Tint shades={blend(GREY, TEAL, magnetic)}><Raw html={post(0, 18, FERRITE_Z, 21, p)} /></Tint>
      {arrows && [-1, 0, 1].flatMap((col) => [0, 1].map((row) => {
        const a = (AZIMUTH * Math.PI) / 180 + col * 0.62;
        const [x, y] = k.iso([18 * Math.cos(a), 18 * Math.sin(a), FERRITE_Z + 6 + row * 9], p);
        const wild = random(`w${col}${row}`) * 300 + 30 + Math.sin(frame / 3 + col * 2 + row) * 25;
        const L = 3.4 * p.scale;
        return (
          <g key={`${col}${row}`} transform={`translate(${x} ${y}) rotate(${wild * (1 - magnetic)})`} stroke="#FFFFFF" strokeWidth={0.9 * p.scale} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d={`M0 ${L} V${-L} M${-L * 0.55} ${-L * 0.4} L0 ${-L} L${L * 0.55} ${-L * 0.4}`} />
          </g>
        );
      }))}
      <Tint shades={STEEL}>
        <Raw html={post(0, 4, top - 66, 48, p)} />
        <Raw html={post(0, 27, top - 18, 4, p)} />
      </Tint>
      <Tint shades={RED}><Raw html={post(0, 18, top - 14, 14, p)} /></Tint>
      {spring(p, top - 14, true)}
      <Plate p={p} y0={-7} y1={7} shades={STEEL} poly={[on(-95, -4), on(CONTACT + 8, -4), on(CONTACT + 8, 4), on(-95, 4)]} />
      <Plate p={p} y0={-6} y1={6} shades={HOT} poly={[on(CONTACT - 6, 4), on(CONTACT + 6, 4), on(CONTACT + 6, 8), on(CONTACT - 6, 8)]} />
      <Plate p={p} y0={-6} y1={6} shades={HOT} poly={[[fixedX - 6, fixedZ], [fixedX + 6, fixedZ], [fixedX + 6, fixedZ + 5], [fixedX - 6, fixedZ + 5]]} />
      <Plate p={p} y0={-14} y1={14} shades={["", "#2C3442", "#3A4353", "", "#566176"]} poly={[on(-115, -8), on(-93, -8), on(-93, 8), on(-115, 8)]} />
      <Plate p={p} y0={7} y1={11} shades={GREY} poly={[[62, -125], [78, -125], [74, -84], [66, -84]]} />
      <circle {...(() => { const [cx, cy] = k.iso([PIVOT[0], 11, PIVOT[1]], p); return { cx, cy }; })()} r={3.4 * p.scale} fill={palette.ink} />
    </>
  );
};

const Cutaway = ({ p, held, water, magnetic, boiling, arrows }: State & { p: P }) => (
  <>
    <Tint shades={SHELL}>
      <Raw html={halfDisc(124, -131, 6, p)} />
      <Raw html={halfTube(118, 124, -125, 205, p)} />
    </Tint>
    <Switch p={p} held={held} magnetic={magnetic} arrows={arrows} />
    <Pot p={p} water={water} boiling={boiling} />
    <Tint shades={SHELL}>
      <Raw html={halfDisc(124, 80, 8, p)} />
      <Raw html={halfDisc(100, 88, 8, p)} />
      <Raw html={halfDisc(16, 96, 12, p)} />
    </Tint>
  </>
);

const Closed = ({ p, held }: { p: P; held: number }) => {
  const a = (AZIMUTH * Math.PI) / 180 - 0.1;
  const spot = (z: number, r: number, off = 0) => k.pathOf(Array.from({ length: 30 }, (_, i) => {
    const t = (i / 30) * Math.PI * 2, b = a + off + (r * Math.cos(t)) / 124;
    return k.iso([124 * Math.cos(b), 124 * Math.sin(b), z + r * Math.sin(t)], p);
  }), true);
  const angle = Math.asin(mix(-DROP / 2, DROP / 2, held) / PIVOT[0]);
  const on = (s: number, n: number): XZ => [PIVOT[0] - s * Math.cos(angle) + n * Math.sin(angle), PIVOT[1] + s * Math.sin(angle) + n * Math.cos(angle)];
  return (
    <>
      <Plate p={p} y0={-7} y1={7} shades={STEEL} poly={[on(-95, -4), on(0, -4), on(0, 4), on(-95, 4)]} />
      <Tint shades={SHELL}>
        <Raw html={post(0, 124, -131, 211, p)} />
        <Raw html={post(0, 124, 80, 8, p)} />
        <Raw html={post(0, 100, 88, 8, p)} />
        <Raw html={post(0, 16, 96, 12, p)} />
      </Tint>
      <Plate p={p} y0={-14} y1={14} shades={["", "#2C3442", "#3A4353", "", "#566176"]} poly={[on(-115, -8), on(-93, -8), on(-93, 8), on(-115, 8)]} />
      <path d={spot(-60, 9)} fill={held > 0.5 ? LIVE : "#CFCBC0"} stroke={palette.ink} strokeWidth={3} />
    </>
  );
};

/** The kit's lines are 0.6 px, too thin for a phone. */
const Drawing = ({ children }: { children: ReactNode }) => (
  <div className="iso" data-theme="light" style={{ "--anatomy-weight": "2.5px" } as CSSProperties}><Canvas>{children}</Canvas></div>
);

/** Names a part from the empty space right of the switch; `to` and `text` are heights at the part and at the name. */
const Label = ({ cam, to, text, at, color, children }: { cam: P; to: number; text: number; at: number; color: string; children: string }) => {
  const o = useProgress()(at, 10);
  const [x, y] = k.iso([46, 0, text], cam);
  const a = ((AZIMUTH - 50) * Math.PI) / 180;
  const [tx, ty] = k.iso([18 * Math.cos(a), 18 * Math.sin(a), to], cam);
  return (
    <g opacity={o}>
      <path d={`M${x - 12} ${y} L${tx} ${ty}`} stroke={color} strokeWidth={6} strokeLinecap="round" />
      <circle cx={tx} cy={ty} r={10} fill={color} stroke="#FFFFFF" strokeWidth={4} />
      <text x={x} y={y + 19} fill={color} fontSize={58} fontWeight={800} stroke="#F5F3ED" strokeWidth={12} strokeLinejoin="round" paintOrder="stroke">{children}</text>
    </g>
  );
};

/** Close-ups sit in a frame, so that they are never cut by the captions. */
const Window = ({ top = 210, show = 1, children }: { top?: number; show?: number; children: ReactNode }) => {
  const box = { x: 40, y: top, width: 1000, height: 1280 - top, rx: 44 };
  return (
    <>
      <clipPath id="window"><rect {...box} /></clipPath>
      <g clipPath="url(#window)">{children}</g>
      <rect {...box} fill="none" stroke={palette.ink} strokeWidth={6} opacity={show} />
    </>
  );
};

/** Falls under the spring's push, then settles. */
const release = (frame: number, at: number) =>
  interpolate(frame, [at, at + 2, at + 4, at + 6, at + 8], [1, 0.6, 0, 0.09, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/* ---------- pot temperature against time ---------- */

const potTemp = (t: number) =>
  t < 0.25 ? 20 + 80 * Math.sin((t / 0.25) * (Math.PI / 2)) : t < 0.7 ? 100 : 100 + 12 * ((t - 0.7) / 0.3) ** 1.5;
/** The curve ends exactly on the ferrite's limit, just above boiling. */
const Graph = ({ t, limit }: { t: number; limit: number }) => {
  const x0 = 110, x1 = 960, y0 = 470;
  const X = (v: number) => x0 + (x1 - x0) * v;
  const Y = (c: number) => y0 - (c - 20) * 2.1;
  const n = 120;
  const pts = Array.from({ length: n + 1 }, (_, i) => (i / n) * t).map((v) => `${X(v).toFixed(1)} ${Y(potTemp(v)).toFixed(1)}`);
  return (
    <g fill="none" strokeLinecap="round">
      <path d={`M${x0} 240 V${y0} H${x1}`} stroke={palette.ink} strokeWidth={5} />
      <path d={`M${x0} ${Y(100)} H${x1}`} stroke={palette.muted} strokeWidth={3} strokeDasharray="4 14" />
      <path d={`M${x0} ${Y(112)} H${x1}`} stroke={FERRITE} strokeWidth={6} opacity={limit} />
      <path d={`M${pts.join(" L")}`} stroke={palette.accent} strokeWidth={13} strokeLinejoin="round" />
      <circle cx={X(t)} cy={Y(potTemp(t))} r={19} fill={palette.accent} stroke="#FFFFFF" strokeWidth={5} />
      <g fill={palette.ink} fontSize={46} fontWeight={800}>
        <text x={x1} y={Y(100) + 58} textAnchor="end" fill={palette.muted}>100 °C</text>
        <text x={x0 + 130} y={y0 - 26} fill={palette.accent} opacity={t > 0.35 ? 1 : 0}>pot temperature</text>
        <text x={x0 + 24} y={Y(112) - 22} fill={FERRITE} opacity={limit}>ferrite’s limit</text>
      </g>
    </g>
  );
};

/* ---------- scenes ---------- */

const Click = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const open = p(cue("rice"), 14);
  const zoom = p(cue("rice"), 30);
  const cam = camera(mix(24, 36, zoom), mix(-22, -48, zoom), mix(2.5, 4.3, zoom), mix(780, 750, zoom));
  const dropped = release(frame, cue("losing"));
  return (
    <Drawing>
      <Window show={open}>
        {open > 0 && <Cutaway p={cam} held={dropped} water={0} magnetic={dropped} />}
        {open < 1 && <g opacity={1 - open}><Closed p={cam} held={release(frame, cue("click"))} /></g>}
        <Label cam={cam} at={cue("magnet")} color={palette.accent} to={FERRITE_Z - 6 - DROP * (1 - dropped)} text={-60}>magnet</Label>
      </Window>
    </Drawing>
  );
};

const NoTimer = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const cam = camera(30, -20, 2.7, 850);
  const water = 1 - 0.95 * interpolate(frame, [cue("notice"), frames - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const Struck = ({ x, at, children }: { x: number; at: number; children: string }) => (
    <g opacity={p(at, 8)}>
      <text x={x} y={290} textAnchor="middle" fontSize={92} fontWeight={800} fill={palette.muted}>{children}</text>
      <path d={`M${x - 140} 262 h${280 * p(at + 5, 10)}`} stroke={palette.accent} strokeWidth={14} strokeLinecap="round" />
    </g>
  );
  return (
    <Drawing>
      <Cutaway p={cam} held={1} water={water} boiling={1} />
      <Struck x={320} at={cue("timer")}>timer</Struck>
      <Struck x={760} at={cue("chip")}>chip</Struck>
    </Drawing>
  );
};

const Grab = () => {
  const cue = useCue();
  const p = useProgress();
  const zoom = p(0, 24);
  const cam = camera(mix(30, 36, zoom), mix(-20, -48, zoom), mix(2.7, 4.3, zoom), mix(850, 750, zoom));
  const start = cue("Push");
  const held = p(start, cue("grabs") - start);
  return (
    <Drawing>
      <Window show={zoom}>
        <Cutaway p={cam} held={held} water={1} boiling={p(cue("heater"), 20)} />
        <Label cam={cam} at={cue("ferrite")} color={FERRITE} to={FERRITE_Z + 5} text={-34}>ferrite</Label>
        <Label cam={cam} at={cue("magnet")} color={palette.accent} to={FERRITE_Z - 6 - DROP * (1 - held)} text={-60}>magnet</Label>
      </Window>
    </Drawing>
  );
};

const Boil = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const t = interpolate(frame, [0, frames], [0.02, 0.6]);
  return (
    <Drawing>
      <Cutaway p={camera(28, -20, 2.2, 925)} held={1} water={interpolate(t, [0.25, 0.6], [1, 0.45], { extrapolateLeft: "clamp" })} boiling={interpolate(t, [0.12, 0.25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <Graph t={t} limit={0} />
    </Drawing>
  );
};

const Dry = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const dry = cue("With");
  const t = interpolate(frame, [0, dry, frames], [0.6, 0.7, 0.93]);
  return (
    <Drawing>
      <Cutaway p={camera(28, -20, 2.2, 925)} held={1} water={interpolate(frame, [0, dry], [0.45, 0], { extrapolateRight: "clamp" })} boiling={1} />
      <Graph t={t} limit={p(cue("hotter"), 12)} />
    </Drawing>
  );
};

const LetGo = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const limit = cue("stops");
  const zoom = p(3, 24);
  const cam = camera(mix(28, 38, zoom), mix(-20, -48, zoom), mix(2.2, 4.6, zoom), mix(925, 910, zoom));
  const magnetic = 1 - p(limit, 16);
  const held = release(frame, cue("snaps"));
  const t = interpolate(frame, [0, limit], [0.93, 1], { extrapolateRight: "clamp" });
  return (
    <Drawing>
      <Window top={540} show={zoom}>
        <Cutaway p={cam} held={held} water={0} magnetic={magnetic} arrows />
        <Label cam={cam} at={limit} color={palette.ink} to={FERRITE_Z + 5} text={-34}>not magnetic</Label>
        <Label cam={cam} at={cue("lets")} color={palette.accent} to={FERRITE_Z - 6 - DROP * (1 - held)} text={-60}>magnet</Label>
      </Window>
      <Graph t={t} limit={1} />
    </Drawing>
  );
};

/** Cools and resets, closes, then runs once more from full to dry. */
const Again = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const out = p(cue("ready"), 34);
  const cam = camera(mix(36, 24, out), mix(-48, -22, out), mix(4.3, 2.5, out), mix(750, 780, out));
  const shut = p(cue("never") - 6, 14) - p(cue("just") - 4, 14);
  const second = frame >= cue("checked");
  const gone = cue("gone");
  const magnetic = second ? 1 - p(gone - 6, 6) : p(cue("cools"), cue("again") - cue("cools"));
  const held = second ? p(cue("checked"), 8) * release(frame, gone) : 0;
  const water = second ? interpolate(frame, [cue("just"), gone - 4], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  return (
    <Drawing>
      <Window show={1 - out}>
        {shut < 1 && <Cutaway p={cam} held={held} water={water} boiling={second ? 1 : 0} magnetic={magnetic} arrows={!second} />}
        {shut > 0 && <g opacity={shut}><Closed p={cam} held={held} /></g>}
      </Window>
    </Drawing>
  );
};

export const scenes = [Click, NoTimer, Grab, Boil, Dry, LetGo, Again];
