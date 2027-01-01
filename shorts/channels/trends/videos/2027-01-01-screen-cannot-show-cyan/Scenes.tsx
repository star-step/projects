import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const CYAN = "#00F0F0", NIGHT = "#0A0F1F", RED = "#BE0029", TEAL = "#0A9AA6", WHITE = "#FFFFFF"; // the palette in script.json
const R = "#FF2A2A", G = "#22E04A", B = "#3A55FF", SLATE = "#26304F"; // the lights themselves, on the dark field
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (k: number) => Math.min(1, Math.max(0, k));

/** Big type, set hard left, that lands slightly too big at frame `at` and is gone at `to`. */
const Type = ({ at = 0, to = Infinity, x = 64, y, size, fill = WHITE, anchor = "start", children }: {
  at?: number; to?: number; x?: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; children: ReactNode;
}) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f >= to - at) return null;
  return <text transform={`translate(${x} ${y}) scale(${[1.08, 1.03][f] ?? 1})`} fontSize={size} fontWeight={800} textAnchor={anchor}
    letterSpacing={size > 90 ? "-0.04em" : "-0.01em"} fill={fill}>{children}</text>;
};
const Night = () => <rect width={1080} height={1300} fill={NIGHT} />;

/** A phone whose screen is magnified until its red, green and blue stripes show. Red is off: that is how a screen fakes cyan. */
const Fake = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const cant = cue("can't"), pure = cue("pure"), not = cue("Not"), now = cue("now");
  const scan = (frame * 9) % 900;
  return (
    <Canvas>
      <Type to={cant} y={400} size={140} fill={NIGHT}>YOUR SCREEN</Type>
      <Type at={cant} to={pure} y={430} size={330} fill={RED}>CAN'T</Type>
      <Type at={pure} to={not} y={410} size={175} fill={NIGHT}>PURE CYAN</Type>
      <Type at={not} to={now} y={420} size={196} fill={RED}>NOT EVEN</Type>
      <Type at={now} y={420} size={172} fill={RED}>RIGHT NOW</Type>
      <g transform={`translate(540 850) rotate(${lerp(-10, -5, p(0, 30)) + Math.sin(frame / 16) * 1.5}) scale(0.9)`}>
        <rect x={-235} y={-380} width={470} height={760} rx={58} fill={NIGHT} />
        <clipPath id="glass"><rect x={-207} y={-352} width={414} height={704} rx={34} /></clipPath>
        <g clipPath="url(#glass)">
          {Array.from({ length: 24 }, (_, i) => {
            const x = -192 + (i % 4) * 102, y = -336 + Math.floor(i / 4) * 117, on = Math.abs(y + 352 - scan) < 80;
            return <g key={i}>
              <rect x={x} y={y} width={22} height={102} rx={8} fill="#3A1420" />
              <rect x={x + 29} y={y} width={22} height={102} rx={8} fill={on ? "#8CFFA0" : "#00FF50"} />
              <rect x={x + 58} y={y} width={22} height={102} rx={8} fill={on ? "#8A9BFF" : "#2040FF"} />
            </g>;
          })}
        </g>
      </g>
      <text x={540} y={1275} fontSize={46} fontWeight={800} textAnchor="middle" fill={NIGHT}>up close: just green and blue</text>
    </Canvas>
  );
};

/** Three pools of light that slide together. Where they overlap, they add up. */
const Three = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const mix = cue("mixes"), three = cue("three"), red = cue("red"), green = cue("green"), blue = cue("blue");
  const on = [red, green, blue];
  const near = p(blue + 6, 22);
  const pools = [[540, 725, R], [300, 1040, G], [780, 1040, B]] as const;
  return (
    <Canvas>
      <Night />
      <Type to={mix} y={400} size={145} fill={CYAN}>EVERY COLOR</Type>
      <Type at={mix} to={three} y={430} size={303} fill={CYAN}>MIXES</Type>
      <Type at={three} to={red} y={400} size={142} fill={CYAN}>THREE LIGHTS</Type>
      <Type at={red} to={green} y={430} size={370} fill={R}>RED</Type>
      <Type at={green} to={blue} y={430} size={284} fill={G}>GREEN</Type>
      <Type at={blue} y={430} size={370} fill="#7C8FFF">BLUE</Type>
      <g style={{ isolation: "isolate" }}>
        {pools.map(([x, y, c], i) => {
          const k = p(on[i], 8), cx = lerp(x, 540 + (x - 540) * 0.5, near), cy = lerp(y, 880 + (y - 880) * 0.5, near);
          return <g key={i}>
            <circle cx={cx} cy={cy} r={lerp(26, 230, k) + Math.sin(frame / 6 + i * 2) * 6}
              fill={k > 0 ? ["#FF0000", "#00FF00", "#0000FF"][i] : c} style={{ mixBlendMode: "screen" }} />
          </g>;
        })}
      </g>
    </Canvas>
  );
};

/** A slider for one lamp. `v` runs from -1 to 1, with zero at the notch. */
const Slider = ({ y, v, color, name, minus = false }: { y: number; v: number; color: string; name: string; minus?: boolean }) => {
  const zero = 400, full = 560;
  return <g>
    <text x={minus ? 1010 : 70} y={minus ? y - 50 : y + 20} fontSize={56} fontWeight={800} textAnchor={minus ? "end" : "start"} fill={color}>{name}</text>
    <path d={`M${minus ? 90 : zero} ${y} H${zero + full}`} stroke={SLATE} strokeWidth={20} strokeLinecap="round" />
    <path d={`M${zero} ${y} H${zero + full * v}`} stroke={color} strokeWidth={20} strokeLinecap="round" />
    <path d={`M${zero} ${y - 34} V${y + 34}`} stroke={WHITE} strokeWidth={6} />
    <circle cx={zero + full * v} cy={y} r={32} fill={color} stroke={WHITE} strokeWidth={6} />
  </g>;
};
/** The view through the 1920s instrument: original on the left, copy on the right. */
const Disk = ({ left, right, y = 690, r = 220 }: { left: string; right: string; y?: number; r?: number }) => (
  <g>
    <path d={`M530 ${y - r} A${r} ${r} 0 0 0 530 ${y + r} Z`} fill={left} />
    <path d={`M550 ${y - r} A${r} ${r} 0 0 1 550 ${y + r} Z`} fill={right} />
    <text x={290} y={y + 12} fontSize={42} fontWeight={800} textAnchor="end" fill={WHITE}>original</text>
    <text x={790} y={y + 12} fontSize={42} fontWeight={800} fill={WHITE}>copy</text>
  </g>
);

const Copy = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const people = cue("people"), copy = cue("copy"), three = cue("three"), pure = cue("cyan"), beat = cue("beat"), pale = cue("pale");
  const spin = (o: number, s: number) => 0.5 + 0.4 * Math.sin(frame / s + o), set = p(beat - 10, 20);
  // First an orange, which three lights copy well; then cyan, which they do not.
  const easy = frame < pure - 8, done = p(three, 20);
  const wob = easy ? 1 - done : 1 - set;
  const r = lerp(easy ? 0.95 : 0, spin(0, 9), wob), g = lerp(easy ? 0.5 : 0.86, spin(2, 11), wob), b = lerp(easy ? 0.08 : 0.8, spin(4, 8), wob);
  const mix = (v: number) => Math.round(255 * clamp(v));
  return (
    <Canvas>
      <Night />
      <Type to={people} y={400} size={330} fill={CYAN}>1920s</Type>
      <Type at={people} to={copy} y={400} size={262} fill={CYAN}>PEOPLE</Type>
      <Type at={copy} to={three} y={400} size={191} fill={CYAN}>COPY THIS</Type>
      <Type at={three} to={pure - 8} y={400} size={142} fill={CYAN}>THREE LIGHTS</Type>
      <Type at={pure - 8} to={beat} y={400} size={175} fill={CYAN}>PURE CYAN</Type>
      <Type at={beat} to={pale} y={400} size={186} fill={WHITE}>NO MATCH</Type>
      <Type at={pale} y={400} size={212} fill="#A6E6E6">TOO PALE</Type>
      <Disk left={easy ? "#F28014" : CYAN} right={!easy && set > 0.9 ? "#A6E6E6" : `rgb(${mix(r)},${mix(g)},${mix(b)})`} />
      <Slider y={1000} v={r} color={R} name="red" />
      <Slider y={1100} v={g} color={G} name="green" />
      <Slider y={1200} v={b} color="#7C8FFF" name="blue" />
      <text x={1010} y={1280} fontSize={34} fontWeight={500} textAnchor="end" fill={WHITE}>illustration</text>
    </Canvas>
  );
};

const BelowZero = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const add = cue("added"), original = cue("original"), less = cue("less"), zero = cue("zero"), no = cue("No"), lamp = cue("lamp");
  const pour = p(add, 26), drop = p(zero - 6, 16);
  const left = `rgb(${Math.round(166 * pour)},${Math.round(lerp(240, 230, pour))},${Math.round(lerp(240, 230, pour))})`;
  return (
    <Canvas>
      <Night />
      <Type to={add} y={400} size={213} fill={CYAN}>MATCH IT</Type>
      <Type at={add} to={less} y={400} size={227} fill={R}>ADD RED</Type>
      <Type at={less} to={zero} y={400} size={180} fill={WHITE}>LESS THAN</Type>
      <Type at={zero} to={no} y={430} size={370} fill={R}>ZERO</Type>
      <Type at={no} y={400} size={215} fill={WHITE}>NO LAMP</Type>
      {frame < less ? <>
        <Disk left={left} right="#A6E6E6" y={740} />
        {frame >= add && <path d={`M150 1230 L${lerp(150, 420, pour)} ${lerp(1230, 850, pour)}`} stroke={R} strokeWidth={34} strokeLinecap="round" opacity={0.95} />}
        <g transform="translate(150 1230) rotate(-55)">
          <rect x={-70} y={-42} width={110} height={84} rx={14} fill={WHITE} />
          <rect x={34} y={-52} width={30} height={104} rx={8} fill={frame >= add ? R : SLATE} />
        </g>
        <text x={1010} y={1200} fontSize={56} fontWeight={800} textAnchor="end" fill={WHITE} opacity={frame >= original ? 1 : 0}>now they match</text>
        <text x={1010} y={1270} fontSize={34} fontWeight={500} textAnchor="end" fill={WHITE}>illustration</text>
      </> : <>
        <Slider y={720} v={lerp(0.5, -0.38, drop) + Math.sin(frame / 5) * 0.012} color={R} name="red in the copy" minus />
        <text x={400} y={820} fontSize={60} fontWeight={800} textAnchor="middle" fill={WHITE}>0</text>
        {/* A lamp that can go dark, but no darker. */}
        <g transform={`translate(540 ${1020 + Math.sin(frame / 7) * 6})`} opacity={frame >= no ? 1 : 0.35}>
          <circle r={118} fill={frame >= lamp ? "#1A2138" : SLATE} stroke={WHITE} strokeWidth={10} />
          <path d="M-46 40 L-22 -30 L0 20 L22 -30 L46 40" fill="none" stroke={frame >= no && frame < lamp ? R : WHITE} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
          <rect x={-52} y={112} width={104} height={92} rx={14} fill={WHITE} />
          <path d="M-52 142 H52 M-52 172 H52" stroke={NIGHT} strokeWidth={8} />
        </g>
      </>}
    </Canvas>
  );
};

/** The back of a TV panel: rows of coloured LEDs. The fourth in each group drops in on "cyan". */
const Fourth = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const leds = cue("LEDs"), lg = cue("LG"), adding = cue("adding"), cyan = cue("cyan"), week = cue("next");
  const open = p(adding, 18), lit = frame >= cyan;
  const colors = [R, G, B, CYAN], gap = lerp(64, 50, open);
  return (
    <Canvas>
      {lit ? null : <Night />}
      <Type to={leds} y={400} size={222} fill={CYAN}>NEW TVs</Type>
      <Type at={leds} to={lg} y={400} size={136} fill={WHITE}>COLORED LEDs</Type>
      <Type at={lg} to={adding} y={340} size={150} fill={WHITE}>LG + HISENSE</Type>
      <Type at={adding} to={cyan} y={400} size={199} fill={CYAN}>A FOURTH</Type>
      <Type at={cyan} to={week} y={440} size={360} fill={NIGHT}>CYAN</Type>
      <Type at={week} y={410} size={167} fill={RED}>NEXT WEEK</Type>
      <rect x={70} y={560} width={940} height={560} rx={26} fill={lit ? NIGHT : "#151C33"} stroke={lit ? NIGHT : WHITE} strokeWidth={10} />
      <path d="M330 1126 L290 1220 M750 1126 L790 1220" stroke={lit ? NIGHT : WHITE} strokeWidth={22} strokeLinecap="round" />
      {Array.from({ length: 16 }, (_, c) => {
        const cx = 190 + (c % 4) * 233, cy = 640 + Math.floor(c / 4) * 132;
        return colors.map((color, i) => {
          if (i === 3 && !lit) return <circle key={`${c}-3`} cx={cx + gap * 1.5} cy={cy} r={17 * open} fill="none" stroke={WHITE} strokeWidth={4} strokeDasharray="8 7" opacity={open} />;
          const n = i === 3 ? p(cyan + (c % 4), 8) : 1, x = cx + gap * (i - lerp(1, 1.5, open));
          const wave = 1 + 0.16 * Math.sin(frame / 5 - c * 0.5 - i);
          return <circle key={`${c}-${i}`} cx={x} cy={cy} r={20 * n * wave} fill={color} />;
        });
      })}
    </Canvas>
  );
};

// The CIE 1931 outline of visible colours, every 5 to 20 nm from 400 to 700, and the P3 triangle, to scale.
const LOCUS = [[0.1733, 0.0048], [0.1726, 0.0048], [0.1714, 0.0051], [0.1689, 0.0069], [0.1644, 0.0109], [0.1566, 0.0177], [0.144, 0.0297], [0.1241, 0.0578], [0.0913, 0.1327], [0.0687, 0.2007], [0.0454, 0.295], [0.0235, 0.4127], [0.0082, 0.5384], [0.0039, 0.6548], [0.0139, 0.7502], [0.0389, 0.812], [0.0743, 0.8338], [0.1142, 0.8262], [0.1547, 0.8059], [0.2296, 0.7543], [0.3016, 0.6923], [0.3731, 0.6245], [0.4441, 0.5547], [0.5125, 0.4866], [0.5752, 0.4242], [0.627, 0.3725], [0.6915, 0.3083], [0.719, 0.2809], [0.7347, 0.2653]];
const P3 = { r: [0.68, 0.32], g: [0.265, 0.69], b: [0.15, 0.06] };
const K = 900, at = ([x, y]: number[]) => [150 + x * K, 1265 - y * K];
const pts = (list: number[][]) => list.map((q) => at(q).join(",")).join(" ");

const Closer = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const closer = cue("closer"), not = cue("not"), movies = cue("movies"), smaller = cue("smaller");
  const k = p(closer, 16);
  const side = [(P3.g[0] + P3.b[0]) / 2, (P3.g[1] + P3.b[1]) / 2], far = [0.06, 0.36];
  const c = [lerp(side[0], far[0], k), lerp(side[1], far[1], k)];
  const film = frame >= movies, dash = -frame * 1.2;
  return (
    <Canvas>
      <Night />
      <Type to={not} y={390} size={255} fill={CYAN}>CLOSER</Type>
      <Type at={not} to={movies} y={390} size={189} fill={WHITE}>NOT QUITE</Type>
      <Type at={movies} to={smaller} y={390} size={251} fill={WHITE}>MOVIES</Type>
      <Type at={smaller} y={390} size={212} fill={WHITE}>SMALLER</Type>
      <polygon points={pts(LOCUS)} fill={SLATE} stroke={WHITE} strokeWidth={7} strokeLinejoin="round" />
      <polygon points={pts([P3.r, P3.g, c, P3.b])} fill={CYAN} opacity={film ? 0.35 : 1} />
      <polygon points={pts([P3.r, P3.g, P3.b])} fill={film ? WHITE : TEAL} />
      {!film && <polygon points={pts([P3.r, P3.g, P3.b])} fill="none" stroke={NIGHT} strokeWidth={5} strokeDasharray="16 12" strokeDashoffset={dash} />}
      {([[P3.r, R], [P3.g, G], [P3.b, B], [c, CYAN]] as const).map(([q, color], i) =>
        <circle key={i} cx={at([...q])[0]} cy={at([...q])[1]} r={24 + Math.sin(frame / 5 + i) * 3} fill={color} stroke={WHITE} strokeWidth={6} />)}
      {frame >= not && !film && <circle cx={at([0.0235, 0.4127])[0]} cy={at([0.0235, 0.4127])[1]} r={lerp(70, 30, p(not, 12)) + Math.sin(frame / 3) * 4} fill="none" stroke={R} strokeWidth={10} />}
      <text x={1010} y={600} fontSize={44} fontWeight={800} textAnchor="end" fill={WHITE}>every color</text>
      <text x={1010} y={652} fontSize={44} fontWeight={800} textAnchor="end" fill={WHITE}>you can see</text>
      <path d="M740 640 L560 735" stroke={WHITE} strokeWidth={6} strokeLinecap="round" />
      <text x={370} y={1010} fontSize={46} fontWeight={800} fill={film ? NIGHT : WHITE}>{film ? "most movies" : "three lights"}</text>
      <text x={1010} y={1225} fontSize={34} fontWeight={500} textAnchor="end" fill={WHITE}>fourth light: illustration</text>
    </Canvas>
  );
};

/** A stage lamp hanging from a bar, with its beam. */
const Lamp = ({ x, color, k }: { x: number; color: string; k: number }) => (
  <g>
    {k > 0 && <polygon points={`${x - 48},420 ${x + 48},420 ${lerp(x + 48, x + 150, k)},${lerp(420, 1300, k)} ${lerp(x - 48, x - 150, k)},${lerp(420, 1300, k)}`} fill={color} style={{ mixBlendMode: "screen" }} opacity={0.85} />}
    <path d={`M${x} 236 V300`} stroke={WHITE} strokeWidth={12} />
    <path d={`M${x - 36} 300 H${x + 36} L${x + 58} 420 H${x - 58} Z`} fill={WHITE} />
  </g>
);
const Bring = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const mix = cue("mix"), bring = cue("bring"), light = cue("light"), sub = cue("Subscribe"), missing = cue("missing"), next = cue("next");
  const on = p(light, 14), sway = Math.sin(frame / 14) * 10;
  if (frame >= sub) {
    const k = p(sub, 14), fit = p(missing, 16);
    return (
      <Canvas>
        <Type at={sub} y={450} size={198} fill={RED}>Subscribe</Type>
        {/* Four pieces of one disc. The last one arrives on "missing". */}
        <g transform={`translate(540 860) rotate(${frame * 0.5})`}>
          {[R, G, B, WHITE].map((color, i) => {
            const d = i === 3 ? lerp(150, 12, fit) : 12, a = (i * 90 + 45) * Math.PI / 180;
            return <path key={i} d="M0 0 H290 A290 290 0 0 1 0 290 Z" fill={color} stroke={NIGHT} strokeWidth={14} strokeLinejoin="round"
              transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d}) rotate(${i * 90}) scale(${k})`} />;
          })}
        </g>
        <Type at={missing} to={next} x={540} y={1275} size={64} fill={NIGHT} anchor="middle">the missing piece</Type>
        <Type at={next} x={540} y={1275} size={64} fill={NIGHT} anchor="middle">every day</Type>
      </Canvas>
    );
  }
  return (
    <Canvas>
      <Night />
      <path d="M60 236 H1020" stroke={WHITE} strokeWidth={14} strokeLinecap="round" />
      <g style={{ isolation: "isolate" }}>
        {[["#FF0000", 180], ["#00C853", 420], ["#2040FF", 660]].map(([color, x], i) => <Lamp key={i} x={(x as number) + sway} color={color as string} k={frame < bring ? 1 : 1 - p(bring, 10)} />)}
        <Lamp x={900 + sway * (1 - on)} color={CYAN} k={on} />
      </g>
      <Type to={mix} y={780} size={260}>SOME</Type>
      <Type at={mix} to={bring} y={780} size={192}>CAN'T MIX</Type>
      <Type at={bring} to={light} y={780} size={290} fill={WHITE}>BRING</Type>
      <Type at={light} y={780} size={140} fill={WHITE}>THE LIGHT</Type>
    </Canvas>
  );
};

export const scenes = [Fake, Three, Copy, BelowZero, Fourth, Closer, Bring];
