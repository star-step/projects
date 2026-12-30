import type { ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";

const FLOOR = "#021B20";
const WARM = "#1F6468";
const HULL = "#021B20";

type Pt = [number, number];
const poly = (pts: Pt[]) => pts.map((p) => p.join(" ")).join("L");

/** Point at share t (0 to 1) of a polyline's length. */
const along = (pts: Pt[], t: number): Pt => {
  const parts = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = t * parts.reduce((a, b) => a + b, 0);
  for (let i = 0; i < parts.length; i++) {
    if (left <= parts[i]) {
      const s = left / parts[i];
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * s, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * s];
    }
    left -= parts[i];
  }
  return pts[pts.length - 1];
};

/** A smooth curve through a few points, as many short segments. */
const smooth = (pts: Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < 12; k++) {
      const t = k / 12;
      const f = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  return [...out, pts[pts.length - 1]];
};

/** A thick stream of cold water with darker streaks running down it. `grow` draws it from its start. */
const Stream = ({ pts, width, grow = 1, speed = 9 }: { pts: Pt[]; width: number; grow?: number; speed?: number }) => {
  const frame = useCurrentFrame();
  const d = `M${poly(pts)}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} pathLength={1000} stroke={palette.accent} strokeWidth={width} strokeDasharray="1000 2000" strokeDashoffset={1000 * (1 - grow)} opacity={grow > 0.001 ? 1 : 0} />
      {grow >= 1 && [-0.26, 0, 0.26].map((o, i) => (
        <path key={o} d={d} transform={`translate(${-o * width * 0.6} ${o * width})`} stroke={palette.bg} strokeWidth={width * 0.07}
          strokeDasharray="60 130" strokeDashoffset={-frame * speed - i * 70} />
      ))}
    </g>
  );
};

const Ship = ({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) => {
  const frame = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y + Math.sin(frame / 9) * 4}) rotate(${Math.sin(frame / 13) * 1.4}) scale(${scale})`}>
      <path d="M-150 -46 H160 L122 22 H-122 Z" fill={HULL} />
      <rect x={-118} y={-112} width={92} height={66} fill={palette.muted} />
      <rect x={-104} y={-98} width={18} height={18} fill={palette.ink} />
      <rect x={-72} y={-98} width={18} height={18} fill={palette.ink} />
      <rect x={-92} y={-158} width={34} height={46} fill={HULL} />
      {[0, 1, 2].map((i) => <rect key={i} x={-12 + i * 48} y={-82} width={42} height={36} fill={i % 2 ? palette.muted : HULL} />)}
    </g>
  );
};

/** Sky above, water below, with a waterline that moves gently. */
const Sea = ({ y, children }: { y: number; children?: ReactNode }) => {
  const frame = useCurrentFrame();
  const wave = Array.from({ length: 55 }, (_, i): Pt => [i * 20, y + Math.sin(i * 0.55 + frame / 10) * 7]);
  return (
    <g>
      <rect x={0} y={0} width={1080} height={Math.max(0, y + 20)} fill={palette.ink} />
      {children}
      <path d={`M${poly(wave)}L1080 1920L0 1920Z`} fill={palette.bg} />
    </g>
  );
};

const FALL = smooth([[-60, 800], [180, 790], [360, 806], [470, 880], [570, 1010], [690, 1140], [860, 1205], [1140, 1225]]);
const Seabed = ({ pts, drop = 32 }: { pts: Pt[]; drop?: number }) => (
  <path d={`M${poly(pts.map(([x, y]): Pt => [x, y + drop]))}L1140 1920L-60 1920Z`} fill={FLOOR} />
);

const Opening = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  return (
    <>
      <Canvas>
        <Sea y={470}><Ship x={250 + (frame / frames) * 560} y={466} scale={1.15} /></Sea>
        <Seabed pts={FALL} />
        <Stream pts={FALL} width={74} grow={p(cue("largest"), 26)} />
      </Canvas>
      <div style={{ position: "absolute", left: 520, top: 610, fontSize: 84, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.03em", color: palette.accent, opacity: p(cue("waterfall")) }}>
        largest<br />waterfall<br />on Earth
      </div>
    </>
  );
};

// Coastlines: Natural Earth (public domain), equal-area projection.
const GREENLAND = "M540 169L546 174L552 176L557 179L550 182L540 184L533 186L540 185L548 187L553 187L561 183L563 188L565 193L570 194L577 197L579 203L576 209L570 213L542 219L541 226L551 223L564 224L568 228L570 234L574 229L574 223L582 219L585 224L586 229L586 236L585 242L584 247L582 253L579 261L580 266L581 261L584 257L587 251L590 245L593 236L600 237L606 238L609 234L610 227L613 222L620 221L627 222L634 226L638 230L635 235L633 244L628 248L629 253L625 260L621 264L617 267L623 271L622 278L617 281L609 282L604 282L602 288L601 293L603 299L609 301L609 308L610 313L614 317L610 323L610 329L605 333L602 339L604 349L604 356L603 363L603 370L604 375L607 368L613 366L618 369L622 373L617 373L612 375L614 381L620 384L625 387L630 384L633 389L634 396L634 402L628 401L622 399L617 399L609 409L604 406L601 410L606 413L609 419L612 424L617 422L623 423L627 427L629 435L632 439L634 444L636 452L636 457L631 458L623 462L619 466L611 465L615 469L622 466L626 471L626 477L628 473L630 466L635 471L639 479L643 484L643 490L636 492L631 498L622 498L619 492L617 484L617 491L614 495L615 501L618 505L626 505L636 508L636 515L636 520L628 523L623 527L619 531L612 529L603 523L598 515L596 520L589 517L585 513L592 523L588 528L585 533L580 535L573 532L568 529L575 534L570 538L565 540L570 540L577 538L587 534L591 529L600 528L605 531L610 535L614 538L619 541L625 550L626 561L625 568L620 568L614 565L608 564L604 560L600 554L597 546L594 542L590 546L584 549L576 555L581 554L586 551L590 549L595 547L597 558L593 564L598 563L603 567L608 571L614 574L619 578L625 584L627 591L626 598L631 593L635 598L636 607L637 613L640 625L636 631L631 631L630 625L629 616L628 622L628 630L621 632L614 629L609 621L607 612L603 606L597 603L592 598L587 595L577 595L572 595L577 598L585 598L589 602L589 609L585 614L580 617L574 618L567 617L560 616L564 620L563 627L559 632L552 636L557 635L564 638L569 638L579 635L579 640L574 643L570 648L572 652L575 647L579 643L586 642L593 638L603 639L612 643L623 644L634 642L632 648L628 650L626 655L620 658L618 663L612 664L612 669L606 674L602 676L600 683L596 688L592 693L588 698L581 700L576 703L568 706L562 708L555 711L550 713L544 713L537 717L530 715L532 720L527 722L521 719L517 716L512 710L510 715L511 721L509 726L500 734L495 741L492 746L490 752L486 760L482 768L477 771L475 777L467 783L459 780L459 787L452 792L448 796L445 791L443 797L437 796L432 799L427 802L423 799L426 794L432 782L435 778L428 775L427 781L423 789L416 787L420 794L413 800L406 800L393 800L397 807L391 815L386 817L380 814L374 813L374 822L381 824L381 830L384 835L378 841L373 845L367 842L361 840L367 845L372 847L373 856L374 862L370 866L365 869L362 875L360 880L356 884L349 883L346 878L348 883L352 887L346 894L339 894L332 892L336 897L341 899L339 905L335 913L337 919L337 924L332 926L331 932L327 940L322 950L319 960L312 968L306 967L299 963L303 968L308 972L307 984L303 988L297 986L292 982L295 987L288 988L284 985L285 979L289 975L284 977L277 977L269 970L270 964L276 964L281 961L283 956L277 960L271 961L266 957L262 953L261 947L265 940L269 934L260 937L255 938L250 941L245 941L239 938L233 937L229 940L226 936L233 932L229 929L227 923L224 919L219 916L220 910L218 905L218 899L218 893L223 890L229 889L225 886L220 889L215 887L219 880L214 875L210 868L213 861L218 855L224 851L219 852L214 856L212 850L209 844L208 838L208 831L206 822L209 813L213 809L220 809L225 809L230 809L224 806L218 807L213 806L209 802L216 795L222 793L229 791L234 793L235 800L238 793L233 789L232 783L232 775L230 784L227 790L221 790L224 785L218 789L211 796L207 800L206 795L208 787L210 780L212 770L211 764L212 759L217 758L227 752L234 752L227 751L221 754L215 756L211 750L206 748L207 741L211 735L209 730L215 729L224 725L230 723L235 720L242 717L247 715L241 716L227 723L219 726L213 728L208 727L208 722L212 715L216 711L221 709L229 708L222 703L217 698L216 692L220 686L226 682L231 681L235 678L242 678L248 684L254 686L262 695L258 687L251 682L245 676L237 676L228 680L228 674L234 667L238 663L243 661L248 666L252 670L257 673L261 669L265 665L259 665L252 664L246 660L241 657L247 647L253 646L261 655L270 656L276 651L270 651L273 645L276 640L285 641L280 637L282 630L285 624L292 619L293 614L289 608L283 608L274 602L272 597L269 591L262 585L259 580L257 572L261 569L267 570L271 574L277 577L281 581L285 589L289 593L293 597L293 591L293 585L296 580L292 573L297 575L298 570L290 567L286 563L281 562L282 555L288 552L297 552L291 547L284 549L282 544L287 541L287 535L287 529L287 521L285 527L286 533L283 538L279 542L276 546L270 549L264 547L260 543L259 538L260 533L266 525L270 521L275 517L268 517L270 513L274 507L280 507L284 504L286 498L285 492L280 491L282 486L287 483L288 476L284 471L288 464L290 458L291 451L285 448L290 444L291 439L297 438L294 431L295 425L292 415L292 409L291 402L296 398L297 392L294 387L291 380L289 375L286 369L283 364L279 359L275 356L273 351L266 353L265 347L258 349L252 347L250 342L245 338L241 343L233 336L231 330L230 323L238 319L244 320L239 313L237 308L241 304L234 304L234 296L238 292L248 296L252 300L257 298L266 302L269 306L274 304L277 299L273 296L267 297L263 291L257 292L253 285L255 280L259 277L254 275L252 271L250 265L251 258L255 253L261 248L269 248L273 251L281 251L288 253L296 250L302 251L308 254L313 256L318 253L325 246L329 242L332 238L337 235L332 231L328 227L326 222L332 216L337 214L342 212L348 211L355 207L360 207L361 214L364 208L368 205L372 210L378 208L382 200L385 195L390 191L395 191L397 196L398 202L399 209L400 215L401 210L400 204L400 196L399 191L409 188L415 189L419 190L425 188L427 194L426 200L421 211L425 207L428 202L430 195L434 203L436 210L441 212L441 204L442 194L447 193L452 197L456 207L462 221L467 218L468 212L470 207L473 200L470 190L483 193L488 195L477 187L470 185L470 178L477 177L484 174L489 177L495 176L500 179L504 187L506 181L504 177L507 173L512 171L518 169L523 170L528 168L537 168ZM268 604L270 608L274 613L273 618L269 622L260 623L249 623L244 618L251 616L248 611L242 608L239 603L243 596L249 597L246 591L248 585L254 584L264 592L268 604ZM593 618L593 623L590 630L585 635L580 632L575 633L568 635L564 631L567 627L567 620L572 621L580 620L589 614L593 617Z";
const ICELAND = "M747 763L751 760L755 756L754 764L757 768L761 772L761 777L766 775L767 783L771 779L776 780L780 784L781 790L784 794L782 799L783 805L781 810L776 811L776 816L776 822L771 828L767 830L759 836L754 842L751 847L745 852L734 857L731 862L729 867L721 872L711 873L702 871L696 871L690 867L686 864L679 861L660 866L655 865L654 860L662 858L665 854L667 849L672 845L664 848L664 841L668 837L664 839L659 840L658 834L651 833L641 832L636 835L631 832L636 830L641 828L647 825L653 823L662 822L663 817L659 820L652 818L657 812L661 809L654 807L649 805L642 807L635 810L629 811L622 810L625 806L631 808L628 803L634 802L638 799L632 799L632 793L633 788L640 787L644 790L648 794L650 789L644 784L648 780L643 778L646 773L652 778L657 781L661 784L664 789L666 796L666 802L670 807L672 813L673 807L674 802L677 798L681 795L680 787L680 782L687 786L691 790L693 783L696 779L699 775L705 778L710 784L713 789L712 783L708 777L714 774L719 778L722 774L725 769L730 771L734 766L731 759L737 755L742 759L745 763Z";

const STRAIT = smooth([[720, 610], [650, 710], [585, 795], [515, 850], [455, 890]]);
const Place = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const zoom = 1.75 + frame * 0.0012;
  const ring = (frame % 40) / 40;
  const label = { position: "absolute" as const, fontSize: 66, fontWeight: 800 };
  return (
    <>
      <Canvas>
        <clipPath id="map"><rect x={0} y={0} width={1080} height={1290} /></clipPath>
        <g clipPath="url(#map)">
          <g transform={`translate(500 800) scale(${zoom}) translate(-585 -795)`}>
            <path d={GREENLAND} fill={palette.ink} opacity={0.35 + 0.65 * p(cue("Greenland"))} />
            <path d={ICELAND} fill={palette.ink} opacity={0.35 + 0.65 * p(cue("Iceland"))} />
            <Stream pts={STRAIT} width={26} grow={p(6, 40)} speed={4} />
            <circle cx={585} cy={795} r={22 + ring * 50} fill="none" stroke={palette.accent} strokeWidth={5} opacity={p(cue("called")) * (1 - ring)} />
          </g>
        </g>
      </Canvas>
      <div style={{ ...label, left: 80, top: 470, color: palette.bg, opacity: p(cue("Greenland")) }}>Greenland</div>
      <div style={{ ...label, left: 740, top: 1010, opacity: p(cue("Iceland")) }}>Iceland</div>
      <Line at={cue("Denmark")} y={1195} size={76} color={palette.accent}>Denmark Strait cataract</Line>
    </>
  );
};

/** Two equal blocks of water. The cold one slides under the warm one and keeps its area. */
const Sinking = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const L = 90, R = 990, T = 480, B = 1180, mid = 540;
  const fall = interpolate(frame, [cue("sinks") - 6, cue("sinks") + 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => t * t * (3 - 2 * t) });
  // The boundary tips over around the centre of the tank, from upright to level.
  const angle = (1 - fall) * 90;
  const slope = Math.tan((angle * Math.PI) / 180);
  const cy = (T + B) / 2;
  const edge = Array.from({ length: 91 }, (_, i): Pt => {
    const x = L + i * 10;
    const ripple = Math.sin(x / 45 - frame / 5) * 9 * Math.sin(Math.PI * fall) + Math.sin(x / 80 - frame / 9) * 5 * fall;
    return [x, Math.min(B, Math.max(T, cy + (x - mid) * slope + ripple))];
  });
  const bob = Math.sin(frame / 12) * 6;
  const cx = mid - 225 * (1 - fall), wx = mid + 225 * (1 - fall);
  return (
    <>
      <Canvas>
        <rect x={L} y={T} width={R - L} height={B - T} fill={WARM} />
        <path d={`M${poly(edge)}L${R} ${B}L${L} ${B}Z`} fill={palette.accent} />
        <path d={`M${L} ${T - 50}V${B}H${R}V${T - 50}`} fill="none" stroke={palette.ink} strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" />
        <g strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={p(cue("heavier")) * Math.max(0, 1 - fall * 8)} stroke={FLOOR}>
          <path d={`M${cx} ${940 + bob}v110m-44 -44l44 44l44 -44`} />
        </g>
      </Canvas>
      <div style={{ position: "absolute", left: cx - 200, width: 400, textAlign: "center", top: cy - 50 + Math.min(1, fall * 2) * 175, fontSize: 92, fontWeight: 800, color: FLOOR }}>cold</div>
      <div style={{ position: "absolute", left: wx - 200, width: 400, textAlign: "center", top: cy - 50 - Math.min(1, fall * 2) * 175, fontSize: 92, fontWeight: 800, color: palette.ink }}>warm</div>
      <Line at={cue("heavier")} y={330} size={80} color={palette.accent}>cold water is heavier</Line>
    </>
  );
};

/** Heights are to scale: 979 m against 2,000 m. */
const Height = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const base = 1230, full = 800, angel = (full * 979) / 2000;
  const fall = p(cue("falls") - 4, 40);
  const a = p(cue("twice"), 22);
  const streaks = (x: number, w: number, h: number) => (
    <g stroke={palette.bg} strokeWidth={7} strokeLinecap="round">
      {[0.25, 0.5, 0.75].map((s, i) => <line key={s} x1={x + w * s} x2={x + w * s} y1={base - h + 12} y2={base - 10} strokeDasharray="50 90" strokeDashoffset={-frame * 14 - i * 47} />)}
    </g>
  );
  return (
    <>
      <Canvas>
        <path d={`M0 ${base - full}H190V${base}H0Z`} fill={FLOOR} />
        <rect x={0} y={base - full - 44} width={300} height={44} fill={palette.accent} />
        <rect x={190} y={base - full - 44} width={150} height={(full + 44) * fall} fill={palette.accent} />
        {fall >= 1 && streaks(190, 150, full)}
        <g opacity={a} transform={`translate(0 ${(1 - a) * 60})`}>
          <path d={`M770 ${base - angel}H1080V${base}H770Z`} fill={palette.muted} />
          <rect x={712} y={base - angel} width={58} height={angel} fill={palette.ink} />
          {streaks(712, 58, angel)}
        </g>
        <rect x={0} y={base} width={1080} height={14} fill={palette.ink} />
        <line x1={380} x2={690} y1={base - angel} y2={base - angel} stroke={palette.ink} strokeWidth={5} strokeDasharray="4 18" strokeLinecap="round" opacity={a} />
      </Canvas>
      <div style={{ position: "absolute", left: 385, top: 400, opacity: p(cue("2")) }}>
        <div style={{ fontSize: 170, fontWeight: 800, color: palette.accent, letterSpacing: "-0.04em", lineHeight: 1 }}>2,000 m</div>
        <div style={{ fontSize: 50, fontWeight: 500 }}>Denmark Strait cataract</div>
      </div>
      <div style={{ position: "absolute", right: 70, top: 690, textAlign: "right", opacity: p(cue("Angel")) }}>
        <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1 }}>979 m</div>
        <div style={{ fontSize: 50, fontWeight: 500 }}>Angel Falls</div>
      </div>
    </>
  );
};

/** Fifteen equal ribbons against one: widths are to scale. */
const Flow = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const w = 38, gap = 6, top = 640, h = 500;
  const river = (x: number, delay: number, color: string, start: number) => {
    const g = p(start + delay, 16);
    return (
      <g key={x}>
        <rect x={x} y={top} width={w} height={h * g} fill={color} />
        <line x1={x + w / 2} x2={x + w / 2} y1={top + 20} y2={top + h - 14} stroke={palette.bg} strokeWidth={6} strokeLinecap="round" strokeDasharray="34 70"
          strokeDashoffset={-frame * 11 - delay * 37} opacity={g >= 1 ? 1 : 0} />
      </g>
    );
  };
  return (
    <>
      <Canvas>
        {Array.from({ length: 15 }, (_, i) => river(90 + i * (w + gap), i * 2, palette.accent, 0))}
        {river(890, 0, palette.ink, cue("about"))}
      </Canvas>
      <Line at={cue("3")} y={350} size={180} color={palette.accent}>3 million</Line>
      <Line at={cue("cubic")} y={490} size={60} weight={500}>cubic meters every second</Line>
      <div style={{ position: "absolute", left: 90, width: 654, textAlign: "center", top: 1165, fontSize: 64, fontWeight: 800, opacity: p(cue("15")) }}>about 15 Amazons</div>
      <div style={{ position: "absolute", left: 779, width: 260, textAlign: "center", top: 1165, fontSize: 50, fontWeight: 800, opacity: p(cue("about")) }}>1 Amazon</div>
    </>
  );
};

const mixPts = (a: Pt[], b: Pt[], t: number) => a.map(([x, y], i): Pt => [x + (b[i][0] - x) * t, y + (b[i][1] - y) * t]);
const CLIFF: Pt[] = [[-60, 640], [200, 640], [390, 640], [420, 700], [430, 860], [440, 1080], [520, 1150], [800, 1155], [1140, 1155]];
const SLOPE: Pt[] = [[-60, 640], [40, 655], [180, 700], [330, 775], [490, 865], [650, 950], [810, 1030], [960, 1090], [1140, 1140]];
const LOOP = smooth([[150, 610], [330, 690], [530, 800], [720, 900], [880, 960], [975, 900], [985, 720], [900, 590], [700, 540], [420, 530], [210, 545], [150, 610]]);

const Slope = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const t = p(cue("slope") - 10, 30);
  const loop = p(cue("feed"), 40);
  const bed = smooth(mixPts(CLIFF, SLOPE, t));
  const cross = p(cue("cliff"), 8) * (1 - p(cue("slope") - 10, 10));
  return (
    <>
      <Canvas>
        <Sea y={440} />
        <Seabed pts={bed} drop={26} />
        <Stream pts={bed} width={58} />
        <path d="M560 760L820 1020M820 760L560 1020" stroke={palette.ink} strokeWidth={34} strokeLinecap="round" opacity={cross} />
        <g opacity={loop}>
          {Array.from({ length: 22 }, (_, i) => {
            const s = (i / 22 + frame / 260) % 1;
            const [x, y] = along(LOOP, s);
            const [nx, ny] = along(LOOP, (s + 0.01) % 1);
            const deep = s < 0.5;
            return <path key={i} d="M-14 -16L12 0L-14 16" transform={`translate(${x} ${y - 14}) rotate(${(Math.atan2(ny - y, nx - x) * 180) / Math.PI})`} fill="none"
              stroke={deep ? palette.accent : palette.ink} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />;
          })}
        </g>
      </Canvas>
      <Line at={cue("hundreds")} y={330} size={76} color={palette.bg}>hundreds of km long</Line>
      <Line at={0} y={1262} size={40} weight={500} color={palette.ink}>illustration, not to scale</Line>
      <div style={{ position: "absolute", left: 460, top: 645, fontSize: 50, fontWeight: 800, lineHeight: 1.05, opacity: p(cue("heat")) }}>heat moves north</div>
    </>
  );
};

/** A viewpoint with nothing to look at, then the water rises past the camera. */
const Unseen = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const dive = interpolate(frame, [cue("Just") - 4, cue("Just") + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => t * t * (3 - 2 * t) });
  const y = 900 - dive * 1000;
  const sub = p(cue("Subscribe"), 12);
  const icons: [string, number, ReactNode][] = [
    ["spray", 220, <path key="s" d="M0 -62C34 -14 46 8 46 28A46 46 0 0 1 -46 28C-46 8 -34 -14 0 -62Z" fill={palette.muted} />],
    ["rainbow", 540, <g key="r" fill="none" strokeWidth={17}>{["#E4572E", "#F2B134", "#3F8C8C"].map((c, i) => <path key={c} d={`M${-80 + i * 18} 44A${80 - i * 18} ${80 - i * 18} 0 0 1 ${80 - i * 18} 44`} stroke={c} />)}</g>],
    ["view", 860, <g key="v"><path d="M-84 0Q0 -84 84 0Q0 84 -84 0Z" fill={palette.muted} /><circle r={27} fill={HULL} /></g>],
  ];
  const deep = smooth([[-60, 700], [160, 700], [330, 740], [430, 850], [540, 1010], [680, 1150], [880, 1225], [1140, 1240]]);
  return (
    <>
      <Canvas>
        <Sea y={y}>
          {icons.map(([word, x, art]) => {
            const s = p(cue(word) - 6, 8), k = p(cue(word) + 4, 8);
            return (
              <g key={word} transform={`translate(${x} ${430 - dive * 1000}) scale(${1.25 * (0.6 + 0.4 * s)})`} opacity={s}>
                {art}
                <path d="M-92 92L92 -92" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - k} stroke={HULL} strokeWidth={16} strokeLinecap="round" opacity={k > 0 ? 1 : 0} />
              </g>
            );
          })}
          <Ship x={300 + frame * 1.6} y={y - 4} />
        </Sea>
        <g transform={`translate(0 ${(1 - dive) * 1500})`}>
          <Seabed pts={deep} />
          <Stream pts={deep} width={74} grow={p(cue("Just") + 28, 24)} />
        </g>
      </Canvas>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", fontSize: 178, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1, color: palette.accent, opacity: sub, transform: `translateY(${(1 - sub) * 60}px)` }}>Subscribe</div>
      <Line at={cue("planet")} y={575} size={62} weight={500}>a planet full of hidden things</Line>
    </>
  );
};

export const scenes = [Opening, Place, Sinking, Height, Flow, Slope, Unseen];
