import type { ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

const WINE = "#4A1024", DARK = "#2E0815", CREAM = "#FFF1DC", GOLD = "#FFC84A", DEEPGOLD = "#B9791A", INK = "#2B0F18", RED = "#C02A2A", PAPER = "#FFF4E2", SEA = "#A9C9CF", SAND = "#EAD3A8", GREY = "#8C6A70";

/** Coastlines of the Gulf: Natural Earth (public domain) through world-atlas, Mercator, 920 x 542. */
const GULF = "M-60,700L-60,696L-60,686L-60,671L-60,663L-60,656L-60,653L-60,650L-60,645L-60,631L-60,620L-60,612L-60,608L-60,598L-60,586L-60,583L-60,586L-60,589L-60,578L-60,564L-60,578L-60,575L-60,548L-60,521L-60,508L-60,502L-60,499L-60,485L-60,472L-60,466L-60,462L-60,458L-60,452L-60,441L-60,434L-60,424L-60,419L-60,425L-60,428L-60,425L-60,419L-60,413L-60,407L-60,385L-60,382L-60,373L-60,364L-60,346L-60,336L-60,328L-60,314L-60,308L-60,295L-60,290L-60,282L-60,278L-60,269L-60,264L-60,257L-60,242L-60,226L-60,214L-60,208L-60,200L-60,196L-60,188L-60,178L-60,174L-60,166L-60,156L-60,143L-60,137L-60,119L-60,105L-60,95L-60,87L-60,78L-60,65L-60,59L-60,51L-60,48L-60,44L-60,37L-60,24L-60,4L-60,-12L-60,-33L-60,-42L-60,-56L-60,-60L-60,-51L-60,-46L-60,-38L-60,-27L-60,-19L-60,-9L-60,-2L-60,4L-60,8L-60,13L-60,16L-60,24L-60,32L-60,37L-60,41L-60,61L-60,68L-60,61L-60,57L-60,40L-60,30L-60,24L-60,17L-60,11L-60,5L-60,-3L-60,-18L-60,-28L-60,-35L-60,-41L-60,-53L-60,-60L-60,-54L-60,-51L-60,-47L-60,-41L-60,-38L-60,-31L-60,-28L-60,-22L-60,-12L-60,-9L-60,-2L-60,-7L-60,-1L-60,2L-60,7L-60,16L-60,23L-60,32L-60,36L-60,32L-60,28L-60,15L-60,10L-60,5L-60,2L-60,-4L-60,-1L-60,5L-60,2L-60,-5L-60,2L-60,-2L-60,9L-60,1L-60,5L-60,12L-60,15L-60,20L-60,23L-60,17L-60,14L-60,23L-60,19L-60,24L-60,21L-60,18L-60,11L-60,1L-60,-5L-60,-23L-60,-40L-60,-60L-48,-60L-37,-60L-22,-60L-19,-60L-22,-60L-18,-60L-13,-60L-8,-60L-3,-60L1,-60L5,-60L11,-60L15,-60L24,-60L21,-60L14,-60L4,-60L-7,-60L-11,-60L-7,-60L2,-60L11,-60L8,-60L-29,-60L-32,-60L-28,-60L2,-60L8,-60L52,-60L74,-60L92,-60L104,-60L118,-60L130,-60L118,-60L105,-60L74,-60L66,-60L46,-60L55,-60L76,-60L85,-60L91,-60L96,-60L101,-60L111,-60L119,-60L124,-60L130,-60L169,-60L177,-60L180,-60L186,-60L189,-60L207,-60L225,-60L234,-60L231,-60L227,-60L230,-60L234,-60L240,-60L250,-60L287,-60L302,-60L311,-60L324,-60L331,-60L343,-60L355,-60L369,-60L387,-60L390,-60L394,-60L401,-60L398,-60L403,-60L407,-60L410,-60L420,-60L414,-60L408,-60L404,-60L421,-60L456,-60L475,-60L493,-60L508,-60L502,-60L478,-60L474,-60L480,-60L483,-60L479,-60L476,-60L472,-60L480,-60L476,-60L469,-60L463,-60L452,-60L448,-60L455,-60L461,-60L480,-60L483,-60L489,-60L495,-60L503,-60L507,-60L511,-60L519,-60L526,-60L529,-60L540,-60L553,-60L565,-60L577,-60L583,-60L594,-60L611,-60L625,-60L636,-60L651,-60L686,-60L689,-60L695,-60L722,-60L729,-60L732,-60L737,-60L744,-60L741,-60L737,-60L732,-60L741,-60L756,-60L761,-60L766,-60L770,-60L783,-60L798,-60L806,-60L814,-60L820,-60L816,-60L807,-60L791,-60L783,-60L788,-60L802,-60L814,-60L819,-60L824,-60L861,-60L902,-60L938,-60L978,-60L-60,-60L980,-60L980,-55L980,-50L980,-40L980,-37L980,-31L980,-28L980,-23L980,-18L980,-12L980,-20L980,-30L980,-33L980,-27L980,-23L980,-26L980,-30L980,-24L980,-18L980,-14L980,-7L980,1L980,10L980,19L980,25L980,33L980,36L980,40L980,45L980,53L980,58L980,63L980,69L980,77L980,68L980,72L980,86L980,90L980,97L980,108L980,113L980,107L980,113L980,133L980,128L980,133L980,140L980,143L980,148L980,153L980,156L980,160L980,167L980,175L980,179L980,183L980,176L980,179L980,187L980,193L980,196L980,199L980,209L980,212L980,215L980,218L980,224L980,227L980,233L980,236L980,241L980,245L980,256L980,262L980,268L980,272L980,267L980,264L980,261L980,258L980,262L980,265L980,261L980,265L980,270L980,274L980,280L980,284L980,288L980,291L980,297L980,301L980,298L980,305L980,308L980,313L980,320L980,326L980,334L980,337L980,333L980,339L980,345L980,351L980,357L980,361L980,366L980,369L980,378L980,381L980,385L980,388L980,391L980,398L980,405L980,410L980,414L980,419L980,422L980,425L980,431L980,426L980,430L980,433L980,430L980,440L980,443L980,446L980,449L980,452L980,463L980,466L980,469L980,474L980,471L980,476L980,473L980,479L980,483L980,477L980,482L980,488L980,485L980,488L980,492L980,495L980,499L980,496L980,491L980,488L980,484L980,478L980,474L980,471L980,465L980,460L980,457L980,461L980,464L980,467L980,471L980,475L980,478L980,485L980,495L980,498L980,504L980,507L980,511L980,505L980,510L980,519L980,522L980,519L980,523L980,528L980,525L980,522L980,518L980,526L980,529L980,526L980,531L980,534L980,539L980,543L980,546L980,554L980,557L980,551L980,555L980,559L980,566L980,571L980,575L980,579L980,583L980,593L980,596L980,601L980,605L980,601L980,598L980,595L980,588L980,583L980,579L980,576L980,572L980,565L980,561L980,556L980,551L980,543L980,539L980,533L980,540L980,543L980,546L980,543L980,540L980,537L980,534L980,530L980,526L980,523L980,530L980,533L980,537L980,533L980,536L980,539L980,542L980,547L980,551L980,558L980,561L980,565L980,571L980,568L980,571L980,568L980,578L980,582L980,593L980,600L980,605L980,609L980,620L980,623L980,641L980,647L980,652L980,656L980,665L980,668L980,673L980,682L980,689L980,693L980,697L980,700L980,696L980,691L980,685L980,679L980,664L980,656L980,662L980,671L980,676L980,673L980,670L980,661L980,652L980,657L980,654L980,649L980,646L980,640L980,635L980,631L980,627L980,624L980,619L980,616L980,625L980,616L980,613L980,610L980,600L980,605L980,612L980,609L980,605L980,602L980,598L980,591L980,596L980,604L980,596L980,583L980,579L980,574L980,569L980,559L980,541L980,532L980,522L980,508L980,504L980,499L980,495L980,490L980,479L980,474L980,470L980,474L980,478L980,482L980,485L980,478L980,462L980,459L980,449L980,440L980,436L980,432L980,435L980,439L980,444L980,450L980,453L980,457L980,461L980,464L980,469L980,473L980,477L980,480L980,483L980,488L980,493L980,497L980,503L980,507L980,514L980,521L980,525L980,522L980,518L980,515L980,508L980,511L980,515L980,510L980,505L980,500L980,492L980,496L980,501L980,507L980,511L980,517L980,520L980,526L980,523L980,517L980,502L980,505L980,514L980,521L980,525L980,531L980,527L980,523L980,515L980,511L980,519L980,525L980,529L980,534L980,529L980,534L980,538L980,534L980,530L980,516L980,513L980,510L980,525L980,531L980,534L980,530L980,536L980,532L980,527L980,514L980,509L980,505L980,502L980,496L980,503L980,506L980,510L980,514L980,525L980,530L980,534L980,540L980,549L980,556L980,563L980,570L980,581L980,584L980,588L980,592L980,598L980,601L980,604L980,611L980,615L980,619L980,623L980,631L980,636L980,632L980,627L980,632L980,639L980,636L980,639L980,645L980,665L980,669L980,673L980,677L980,687L980,700L980,693L980,689L980,682L980,675L980,670L980,663L980,670L980,667L980,660L980,656L980,653L980,650L980,644L980,632L980,628L980,616L980,591L980,585L980,577L980,571L980,564L980,561L980,549L980,545L980,539L980,536L980,532L980,529L980,532L980,522L980,519L980,508L980,505L980,502L980,506L980,511L980,515L980,520L980,523L980,527L980,530L980,534L980,540L980,556L980,560L980,570L980,575L980,582L980,576L980,563L980,559L980,542L980,533L980,524L980,516L980,506L980,501L980,496L980,493L980,498L980,501L980,495L980,492L980,487L980,473L980,465L980,461L980,465L980,471L980,475L980,472L980,461L980,454L980,444L980,433L980,430L980,424L980,419L980,424L980,431L980,425L980,418L980,422L980,419L980,416L980,420L980,415L980,410L980,407L980,402L980,397L980,391L980,371L980,365L980,361L980,352L980,345L980,337L980,332L980,327L980,331L980,334L980,339L980,348L980,345L976,340L975,338L971,336L968,339L965,339L955,337L947,339L944,342L944,346L934,345L928,344L921,346L904,343L899,344L893,347L890,349L887,350L884,347L881,346L879,347L876,349L867,351L859,350L851,348L849,347L847,349L843,352L835,350L828,348L807,343L805,340L803,335L799,334L794,341L776,337L770,338L766,336L756,336L748,332L737,335L729,335L717,328L704,326L693,327L688,326L679,323L675,321L668,323L665,319L646,315L642,308L639,302L639,295L635,284L633,267L631,261L629,255L625,250L620,245L616,243L598,239L595,240L587,242L578,248L564,251L561,253L558,259L553,262L547,261L540,265L528,274L521,277L515,276L509,272L496,266L488,264L476,266L470,265L460,258L458,253L452,250L435,242L421,232L418,229L417,223L410,216L397,211L389,205L380,204L371,204L368,203L364,200L352,188L352,183L345,171L343,167L342,155L340,152L332,147L331,144L333,140L333,137L329,134L323,132L322,128L323,121L322,117L317,110L309,102L302,92L299,89L297,82L294,73L290,73L269,83L263,77L245,67L243,66L242,64L244,62L247,62L251,63L254,61L253,58L248,56L242,56L244,59L238,62L237,66L238,71L238,78L236,81L234,83L226,83L222,86L220,87L216,88L211,87L201,82L197,82L193,84L192,87L194,94L197,100L200,106L201,108L198,108L196,107L192,106L185,113L180,117L186,120L191,120L194,119L196,120L198,125L199,128L203,141L206,146L210,153L212,157L213,161L215,165L218,171L219,176L224,188L231,198L233,201L234,206L233,208L232,210L237,216L246,220L250,221L254,223L251,226L256,233L262,240L268,242L277,252L290,259L298,268L295,267L292,266L291,271L292,276L296,279L300,282L301,287L298,299L295,298L293,297L294,306L297,312L300,317L302,324L304,327L313,335L315,341L318,353L323,360L326,365L330,369L331,366L328,348L327,336L329,331L333,325L334,319L339,305L344,300L352,296L358,303L365,309L367,316L364,321L362,329L364,333L364,337L366,342L368,350L368,355L367,360L365,363L360,375L358,377L352,379L355,381L359,381L357,386L354,393L358,394L362,394L365,396L368,393L369,395L371,398L375,397L377,407L380,410L383,412L393,412L399,411L412,405L419,403L437,403L452,406L475,407L479,407L491,402L499,397L503,396L506,392L508,386L510,383L512,381L514,378L516,373L520,368L537,355L547,345L548,342L554,336L558,331L578,315L582,308L585,301L589,293L591,292L596,291L598,287L599,285L602,286L601,293L601,298L599,314L597,317L596,320L596,323L599,327L599,357L600,359L605,373L612,386L619,393L625,403L635,412L640,415L659,421L669,424L684,426L694,431L697,431L702,430L706,430L715,436L718,443L722,446L726,451L728,457L736,465L741,475L747,481L752,486L760,487L766,489L767,494L766,500L765,505L759,513L758,519L751,527L744,542L741,545L730,553L721,562L711,578L704,594L701,599L695,600L691,599L688,598L689,594L690,589L686,589L683,590L675,602L671,607L670,614L668,622L665,630L664,636L664,640L666,649L666,658L668,664L669,670L665,672L662,673L650,674L638,676L627,680L621,684L613,692L608,700L600,700L594,700L581,700L562,700L556,700L545,700L541,700L536,700L522,700L516,700L512,700L502,700L487,700L482,700L473,700L465,700L450,700L440,700L415,700L409,700L403,700L399,700L396,700L392,700L386,700L379,700L375,700L372,700L368,700L355,700L340,700L316,700L307,700L299,700L286,700L269,700L259,700L247,700L244,700L239,700L231,700L226,700L222,700L215,700L207,700L193,700L190,700L187,700L176,700L165,700L157,700L144,700L135,700L129,700L121,700L107,700L93,700L80,700L74,700L68,700L56,700L50,700L43,700L37,700L30,700L17,700L13,700L5,700L0,700L-3,700L-8,700L-18,700L-25,700L-37,700L-44,700L-48,700L-51,700L-55,700L-60,700L-56,700L-59,700L-60,688L-60,683L-60,678L-60,672L-60,667L-60,646L-60,643L-60,638L-60,634L-60,629L-60,620L-60,606L-60,600L-60,593L-60,582L-60,569L-60,552L-60,546L-60,541L-60,534L-60,528L-60,522L-60,514L-60,505L-60,501L-60,495L-60,485L-60,479L-60,476L-60,470L-60,464L-60,461L-60,453L-60,448L-60,434L-60,426L-60,416L-60,408L-60,404L-60,401L-60,396L-60,386L-60,378L-60,367L-60,364L-60,360L-60,354L-60,350L-60,342L-60,323L-60,317L-60,309L-60,302L-60,298L-60,272L-60,263L-60,256L-60,246L-60,236L-60,226L-60,210L-60,193L-60,190L-60,187L-60,181L-60,167L-60,156L-60,121L-60,113L-60,109L-60,114L-60,125L-60,154L-60,176L-60,189L-60,194L-60,201L-60,208L-60,205L-60,193L-60,181L-60,174L-60,164L-60,157L-60,152L-60,141L-60,136L-60,124L-60,118L-60,115L-60,111L-60,96L-60,86L-60,89L-60,93L-60,99L-60,105L-60,111L-60,119L-60,122L-60,130L-60,141L-60,144L-60,152L-60,157L-60,161L-60,164L-60,171L-60,184L-60,192L-60,197L-60,201L-60,212L-60,217L-60,226L-60,231L-60,235L-60,240L-60,247L-60,269L-60,274L-60,303L-60,321L-60,334L-60,350L-60,386L-60,396L-60,403L-60,407L-60,414L-60,419L-60,423L-60,440L-60,449L-60,466L-60,472L-60,475L-60,483L-60,495L-60,511L-60,515L-60,528L-60,538L-60,551L-60,558L-60,562L-60,566L-60,563L-60,569L-60,574L-60,582L-60,591L-60,599L-60,614L-60,631L-60,641L-60,666L-60,680L-60,684L-60,687L-60,694L-60,700L-50,700L-44,700L-34,700L-31,700L-35,700L-46,700L-58,700L-53,700L-46,700L-41,700L-37,700L-27,700L-18,700L-7,700L8,700L13,700L19,700L46,700L65,700L82,700L88,700L98,700L109,700L119,700L124,700L144,700L156,700L165,700L168,700L180,700L195,700L215,700L221,700L226,700L237,700L245,700L261,700L273,700L296,700L313,700L316,700L321,700L329,700L348,700L351,700L346,700L343,700L346,700L343,700L348,700L353,700L357,700L352,700L349,700L341,700L336,700L333,700L330,700L324,700L321,700L311,700L306,700L296,700L283,700L279,700L275,700L270,700L259,700L254,700L247,700L244,700L225,700L205,700L193,700L170,700L139,700L99,700L88,700L45,700L16,700L2,700L-14,700L-26,700L-60,700ZM452,397L448,397L445,395L452,393L454,392L456,389L457,391L456,394L454,396L452,397ZM417,395L416,393L418,391L419,393L417,395ZM481,401L476,403L470,403L467,402L469,400L476,397L479,399L481,401ZM507,387L505,388L502,387L500,386L503,384L505,386L507,387ZM-60,700ZM713,609L710,609L709,602L716,594L721,585L724,593L718,598L715,606L713,609ZM207,106L204,107L202,106L201,103L198,96L199,93L200,90L201,87L203,86L205,88L210,97L210,100L207,106ZM590,254L586,261L579,266L576,264L569,267L565,267L559,271L553,272L549,272L547,269L550,269L558,266L570,260L571,258L569,254L577,255L585,251L591,250L595,252L590,254ZM320,310L318,314L313,306L314,301L312,294L313,292L318,291L320,297L320,304L320,310Z";

const T = ({ x, y, size, fill = CREAM, bold = true, anchor = "middle", o = 1, children }: {
  x: number; y: number; size: number; fill?: string; bold?: boolean; anchor?: "start" | "middle" | "end"; o?: number; children: ReactNode;
}) => (
  <text x={x} y={y} fontSize={size} fill={fill} fontWeight={bold ? 800 : 500} textAnchor={anchor} opacity={o} letterSpacing={size > 90 ? "-0.03em" : 0}>{children}</text>
);

const Pin = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={6} cy={10} rx={17} ry={11} fill="#000" opacity={0.35} />
    <circle r={17} fill={DEEPGOLD} /><circle r={13} fill={GOLD} /><circle cx={-4} cy={-5} r={4} fill="#fff" opacity={0.8} />
  </g>
);

const Card = ({ x, y, w, h, p = 1, tilt = 0, children }: { x: number; y: number; w: number; h: number; p?: number; tilt?: number; children?: ReactNode }) => p <= 0 ? null : (
  <g opacity={Math.min(1, p * 2)} transform={`translate(${x + w / 2} ${y + (1 - p) * 70}) rotate(${tilt})`}>
    <rect x={-w / 2 + 8} y={14} width={w} height={h} rx={10} fill="#000" opacity={0.35} />
    <rect x={-w / 2} width={w} height={h} rx={10} fill={PAPER} />
    <g transform={`translate(${-w / 2} 0)`}>{children}</g>
  </g>
);

/** A cast gold bar: (x, y) is the middle of its bottom edge, w its full width. A glint crosses the front. */
const Ingot = ({ x, y, w, mark = "GOLD", rot = 0, id }: { x: number; y: number; w: number; mark?: string; rot?: number; id: string }) => {
  const f = useCurrentFrame(), h = w * 0.3, a = w / 2, top = w * 0.39, d = w * 0.13;
  const g = ((f * 9) % (w * 2.4)) - w * 1.1;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <ellipse cx={0} cy={6} rx={a * 1.04} ry={w * 0.035} fill="#000" opacity={0.35} />
      <path d={`M${-top} ${-h} L${-top + w * 0.07} ${-h - d} H${top - w * 0.07} L${top} ${-h} Z`} fill="#FFE9A6" />
      <path id={`f${id}`} d={`M${-a} 0 L${-top} ${-h} H${top} L${a} 0 Z`} fill={GOLD} />
      <clipPath id={id}><path d={`M${-a} 0 L${-top} ${-h} H${top} L${a} 0 Z`} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <path d={`M${g} 0 L${g + w * 0.1} ${-h} h${w * 0.08} L${g + w * 0.08} 0 Z`} fill="#fff" opacity={0.45} />
        <rect x={-a} y={-h * 0.1} width={w} height={h * 0.1} fill={DEEPGOLD} opacity={0.6} />
      </g>
      <T x={0} y={-h * 0.3} size={h * 0.56} fill="#7A4A08">{mark}</T>
    </g>
  );
};

/** A jeweller's display board in buttoned velvet. */
const Board = ({ children }: { children: ReactNode }) => {
  const f = useCurrentFrame(), { frames } = useTiming();
  return (
    <Canvas>
      <defs>
        <radialGradient id="velvet" cx="0.5" cy="0.36" r="0.75"><stop offset="0" stopColor="#64182F" /><stop offset="1" stopColor={WINE} /></radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#velvet)" />
      <g stroke={DARK} strokeWidth={3} opacity={0.45}>
        {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${-960 + i * 180} 0 L${i * 180} 1920 M${i * 180} 0 L${-960 + i * 180} 1920`} />)}
      </g>
      <g transform={`translate(540 740) scale(${1 + 0.012 * f / frames}) translate(-540 -740)`}>{children}</g>
    </Canvas>
  );
};

/** The bar hangs from a nail, and its cord snaps on "fall". */
const Snap = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const t = Math.max(0, f - cue("fall") + 7), drop = Math.min(410, t * t * 7), hit = drop >= 410;
  const since = t - Math.sqrt(410 / 7), bounce = hit ? Math.abs(Math.sin(since / 3)) * 26 * Math.exp(-since / 5) : 0;
  const sway = t ? 0 : Math.sin(f / 11) * 3, stamp = p(cue("2013") - 6, 9);
  const y = 790 + drop - bounce;
  return (
    <Board>
      <T x={540} y={325} size={150} fill={GOLD}>2026</T>
      <T x={540} y={385} size={48}>a year with a war</T>
      <g transform={`rotate(${sway} 540 430)`}>
        {t === 0
          ? <path d="M540 430 L350 560 M540 430 L730 560" stroke={CREAM} strokeWidth={7} />
          : <path d={`M540 430 Q520 ${480 + Math.sin(f / 5) * 6} 500 520 M540 430 Q565 ${480 - Math.sin(f / 5) * 6} 580 505`} fill="none" stroke={CREAM} strokeWidth={7} />}
        <Ingot id="a" x={540} y={y} w={600} rot={hit ? 0 : t * -0.4} />
      </g>
      <Pin x={540} y={430} />
      <rect x={110} y={1206} width={860} height={26} rx={6} fill={DEEPGOLD} /><rect x={110} y={1206} width={860} height={8} rx={4} fill={GOLD} />
      {stamp > 0 && (
        <g transform={`translate(540 755) rotate(-5) scale(${1.5 - 0.5 * stamp})`} opacity={stamp}>
          <rect x={-335} y={-130} width={670} height={250} rx={14} fill={PAPER} stroke={RED} strokeWidth={12} />
          <T x={0} y={-25} size={92} fill={RED}>WORST FALL</T><T x={0} y={80} size={92} fill={RED}>SINCE 2013</T>
        </g>
      )}
    </Board>
  );
};

/** Columns of bullion on one axis from zero; each slab is 500 dollars. */
const Close = () => {
  const cue = useCue(), p = useProgress();
  const base = 1085, k = 0.118, Y = (v: number) => base - v * k;
  const cols: [number, string, string, number][] = [[4341, "$4,341", "End of 2025", p(-6, 16)], [5595, "$5,595", "Record, 29 Jan", p(12, 18)], [3597, "$3,597", "31 Dec 2026", p(cue("closed") - 4, 18)]];
  const cut = p(cue("17") - 8, 14);
  return (
    <Board>
      <Card x={80} y={215} w={920} h={1055}>
        <T x={460} y={82} size={54} fill={INK}>Gold, dollars an ounce</T>
        <g transform="translate(-80 -215)">
          {[0, 1000, 2000, 3000, 4000, 5000].map((v) => (
            <g key={v}><line x1={215} x2={970} y1={Y(v)} y2={Y(v)} stroke={v ? "#E5D2BC" : INK} strokeWidth={v ? 3 : 6} /><T x={200} y={Y(v) + 12} size={34} bold={false} anchor="end" fill={INK}>{v.toLocaleString("en-US")}</T></g>
          ))}
          {cols.map(([v, n, d, q], i) => {
            const x = 240 + i * 246, h = v * k * q;
            return (
              <g key={d}>
                <clipPath id={`col${i}`}><rect x={x} y={base - h} width={210} height={h} /></clipPath>
                <g clipPath={`url(#col${i})`}>
                  {Array.from({ length: 12 }, (_, j) => (
                    <g key={j}>
                      <rect x={x} y={Y((j + 1) * 500)} width={210} height={500 * k} fill={i === 2 ? "#F2A51E" : "#F7CF6B"} />
                      <rect x={x} y={Y((j + 1) * 500)} width={210} height={9} fill="#FFEFC0" /><rect x={x} y={Y(j * 500) - 5} width={210} height={5} fill={DEEPGOLD} />
                    </g>
                  ))}
                </g>
                <g opacity={q} transform={`translate(0 ${v * k * (1 - q)})`}>
                  <rect x={x + 10} y={Y(v) + 26} width={190} height={76} rx={10} fill={PAPER} />
                  <T x={x + 105} y={Y(v) + 84} size={56} fill={i === 2 ? RED : INK}>{n}</T>
                </g>
                <T x={x + 105} y={1135} size={34} fill={INK} o={q}>{d}</T>
              </g>
            );
          })}
          <line x1={345} x2={345 + 608 * cut} y1={Y(4341)} y2={Y(4341)} stroke={RED} strokeWidth={6} strokeDasharray="16 11" />
          {cut > 0.5 && <path d={`M837 ${Y(4341) + 8} V${Y(3597) - 12} M819 ${Y(3597) - 30} L837 ${Y(3597) - 10} L855 ${Y(3597) - 30}`} fill="none" stroke={RED} strokeWidth={9} />}
          <T x={855} y={Y(4341) - 24} size={92} fill={RED} o={cut}>−17%</T>
          <T x={540} y={1222} size={31} bold={false} fill={INK}>Year ends: New York futures. Record: spot price.</T>
        </g>
      </Card>
    </Board>
  );
};

const Drum = ({ x, base, h, color }: { x: number; base: number; h: number; color: string }) => (
  <g>
    <rect x={x} y={base - h} width={190} height={h} rx={14} fill={color} />
    {[0.05, 0.2, 0.8, 0.95].map((r) => <rect key={r} x={x - 6} y={base - h + h * r - 5} width={202} height={10} rx={5} fill={GREY} />)}
  </g>
);

/** Ship positions on the way out of the Gulf, in map units. */
const ROUTE: [number, number][] = [[262, 185], [330, 262], [420, 308], [510, 318], [575, 292], [608, 262], [640, 300], [665, 350], [740, 395], [830, 425]];
const along = (t: number): [number, number] => {
  const s = ROUTE.map((_, i) => i / (ROUTE.length - 1));
  return [interpolate(t, s, ROUTE.map((r) => r[0])), interpolate(t, s, ROUTE.map((r) => r[1]))];
};

const Oil = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const stop = p(cue("disrupted") - 4, 10), brent = p(cue("Brent") - 6, 12), up = p(cue("up") - 4, 16), rush = 1 - p(cue("Brent") - 18, 11);
  const base = 1190, k = 3.45, moved = Math.min(f, cue("disrupted")) / 700;
  return (
    <Board>
      <Card x={80} y={215} w={920} h={542}>
        <clipPath id="map"><rect width={920} height={542} rx={10} /></clipPath>
        <g clipPath="url(#map)">
          <rect width={920} height={542} fill={SEA} />
          <path d={GULF} fill={SAND} fillRule="evenodd" stroke="#A98C5A" strokeWidth={3} />
          <path d={"M" + ROUTE.map((r) => r.join(" ")).join(" L")} fill="none" stroke={stop > 0.5 ? RED : INK} strokeWidth={6} strokeDasharray="14 12" strokeLinejoin="round" />
          {[0.02, 0.2, 0.38, 0.7].map((s, i) => {
            const [x, y] = along(Math.min(s + moved, 0.98));
            return <g key={i} transform={`translate(${x} ${y + Math.sin(f / 9 + i) * 2})`}><path d="M-25 -5 H25 L17 11 H-19 Z" fill={INK} /><rect x={-20} y={-18} width={11} height={14} fill={INK} /></g>;
          })}
          <T x={520} y={130} size={66} fill={INK}>IRAN</T>
          <T x={210} y={440} size={40} fill={INK} bold={false}>Saudi Arabia</T>
          <path d="M690 205 L618 250" stroke={INK} strokeWidth={5} />
          <T x={700} y={190} size={38} fill={INK} anchor="start">Strait of</T><T x={700} y={230} size={38} fill={INK} anchor="start">Hormuz</T>
        </g>
      </Card>
      <Pin x={110} y={245} /><Pin x={970} y={245} />
      {stop > 0 && (
        <g transform={`translate(790 690) rotate(-4) scale(${1.4 - 0.4 * stop})`} opacity={stop}>
          <rect x={-165} y={-48} width={330} height={92} rx={10} fill={RED} /><T x={0} y={19} size={56} fill="#fff">disrupted</T>
        </g>
      )}
      <g opacity={rush}>
        <Ingot id="b" x={430} y={1130 - Math.sin(f / 12) * 10} w={480} />
        <path d={`M800 ${1110 - (f % 30)} V${930 - (f % 30)} M755 ${975 - (f % 30)} L800 ${925 - (f % 30)} L845 ${975 - (f % 30)}`} fill="none" stroke={GOLD} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
        <T x={540} y={1225} size={50}>the usual choice in a scare</T>
      </g>
      <g opacity={brent}>
        <T x={90} y={845} size={44} anchor="start">Brent crude, dollars a barrel</T>
        <line x1={80} x2={650} y1={base} y2={base} stroke={CREAM} strokeWidth={6} />
        <Drum x={120} base={base} h={60.85 * k} color="#1B0A10" /><Drum x={410} base={base} h={(60.85 + (90.33 - 60.85) * up) * k} color="#1B0A10" />
        <T x={215} y={base - 79} size={74}>$61</T><T x={505} y={base - 130} size={74} o={up}>$90</T>
        <T x={215} y={1240} size={38} bold={false}>end of 2025</T><T x={505} y={1240} size={38} bold={false}>31 Dec 2026</T>
        <T x={825} y={1085} size={132} fill={GOLD} o={p(cue("48") - 5, 10)}>+48%</T>
      </g>
    </Board>
  );
};

/** A till receipt whose bars share one axis from zero. */
const Prices = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const e = p(cue("energy") - 6, 30), en = p(cue("139") - 5, 10), a = p(cue("Overall") - 6, 20), an = p(cue("37") - 5, 10);
  const k = 50, x0 = 165, feed = 0.75 + 0.25 * p(0, 24);
  const bottom = 300 + 950 * feed;
  const teeth = Array.from({ length: 23 }, (_, i) => `L${960 - i * 40 + 20 - 20} ${bottom} L${960 - i * 40 - 20} ${bottom + 22}`).slice(0, 21).join(" ");
  return (
    <Board>
      <path d={`M120 270 H960 V${bottom} ${teeth} L120 ${bottom} Z`} fill={PAPER} />
      <rect x={75} y={222} width={930} height={66} rx={20} fill={DARK} /><rect x={105} y={264} width={870} height={10} rx={5} fill={GOLD} />
      <T x={540} y={375} size={60} fill={INK}>US consumer prices</T>
      <T x={540} y={428} size={38} fill={INK} bold={false}>November 2026, change in one year</T>
      <g opacity={p(4, 14)}>
        <path d={`M205 620 c-52 -38 -34 -88 -4 -${118 + Math.sin(f / 4) * 8} c4 40 50 44 46 84 c-2 20 -18 34 -42 34 Z`} fill={RED} />
        <path d="M206 618 c-24 -18 -14 -42 2 -56 c4 18 22 22 18 40 c-2 10 -10 16 -20 16 Z" fill={GOLD} />
        <T x={285} y={600} size={66} fill={INK} anchor="start">Energy</T>
      </g>
      <rect x={x0} y={645} width={13.9 * k * e} height={110} fill={RED} />
      <T x={930} y={612} size={118} fill={RED} anchor="end" o={en}>13.9%</T>
      <g opacity={p(14, 14)}>
        <path d="M168 850 H252 L240 915 H182 Z M182 850 Q210 790 238 850" fill="none" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
        <T x={285} y={908} size={66} fill={INK} anchor="start">Everything</T>
      </g>
      <rect x={x0} y={940} width={3.7 * k * a} height={110} fill={DEEPGOLD} />
      <T x={385} y={1037} size={118} fill={INK} anchor="start" o={an}>3.7%</T>
      <line x1={x0} x2={x0 + 750} y1={1095} y2={1095} stroke={INK} strokeWidth={5} />
      {[0, 5, 10, 15].map((v) => <g key={v}><line x1={x0 + v * k} x2={x0 + v * k} y1={1095} y2={1113} stroke={INK} strokeWidth={5} /><T x={x0 + v * k} y={1152} size={34} fill={INK} bold={false}>{v}%</T></g>)}
      <T x={540} y={1212} size={31} fill={INK} bold={false}>source: US Bureau of Labor Statistics</T>
    </Board>
  );
};

/** The target range as a step line, August to December. */
const Rates = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const Y = (v: number) => 1085 - (v - 3) * 440, X = (m: number) => 225 + m * 148;
  const s = p(cue("September") - 6, 14), d = p(cue("December") - 6, 14), n = p(cue("4") - 6, 12);
  const sep = X(1 + 15 / 30), dec = X(4 + 8 / 31), end = X(5);
  const first = p(0, 20);
  const block = (x1: number, x2: number, lo: number, q: number, c: string) => q > 0 && (
    <rect x={x1} y={Y(lo + 0.25) + (1 - q) * 110} width={x2 - x1} height={110} fill={c} opacity={q} />
  );
  return (
    <Board>
      <Card x={80} y={215} w={920} h={1055}>
        <T x={460} y={85} size={54} fill={INK}>US Federal Reserve rate</T>
        <T x={460} y={138} size={36} fill={INK} bold={false}>target range, axis starts at 3%</T>
        <g transform="translate(-80 -215)">
          {[3, 3.5, 4, 4.5].map((v) => <g key={v}><line x1={215} x2={975} y1={Y(v)} y2={Y(v)} stroke={v === 3 ? INK : "#E5D2BC"} strokeWidth={v === 3 ? 6 : 3} /><T x={200} y={Y(v) + 12} size={36} fill={INK} bold={false} anchor="end">{v}%</T></g>)}
          {["Aug", "Sep", "Oct", "Nov", "Dec"].map((m, i) => <T key={m} x={X(i + 0.5)} y={1140} size={42} fill={INK}>{m}</T>)}
          {block(X(0), X(0) + (sep - X(0)) * first, 3.5, 1, "#D9A9A0")}
          {block(sep, dec, 3.75, s, "#CC6A5C")}
          {block(dec, end, 4, d, RED)}
          <T x={X(0) + 12} y={Y(3.625) + 15} size={42} fill={INK} anchor="start" o={first}>3.5–3.75</T>
          <T x={(sep + dec) / 2} y={Y(3.875) + 18} size={54} fill="#fff" o={s}>3.75–4</T>
          {[[sep, 3.75, s], [dec, 4, d]].map(([x, v, q], i) => q > 0 && <path key={i} d={`M${x - 36} ${Y(v) - 14} V${Y(v) - 92 - Math.sin(f / 7) * 6} m-20 22 l20 -24 l20 24`} fill="none" stroke={INK} strokeWidth={9} opacity={q} strokeLinecap="round" strokeLinejoin="round" />)}
          <T x={dec - 70} y={Y(4.25) - 2} size={104} fill={RED} anchor="end" o={n}>4–4.25%</T>
          <T x={540} y={1220} size={34} bold={false} fill={INK}>raised 16 September and 9 December 2026</T>
        </g>
      </Card>
      <Pin x={110} y={245} /><Pin x={970} y={245} />
    </Board>
  );
};

/** Scales: bonds gather interest coins, and the gold side rises, out of favour. */
const Scales = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const more = p(cue("more") - 10, 26), none = p(cue("no") - 4, 10), bond = p(cue("bonds") - 8, 14);
  const ang = (-5 + 15 * more + Math.sin(f / 14) * 0.8) * Math.PI / 180, L = 262;
  const lx = 540 - L * Math.cos(ang), ly = 400 - L * Math.sin(ang), rx = 540 + L * Math.cos(ang), ry = 400 + L * Math.sin(ang);
  const pan = (x: number, y: number) => <g><path d={`M${x} ${y} L${x - 175} ${y + 340} M${x} ${y} L${x + 175} ${y + 340}`} stroke={CREAM} strokeWidth={5} /><path d={`M${x - 195} ${y + 340} H${x + 195} Q${x + 145} ${y + 400} ${x} ${y + 400} Q${x - 150} ${y + 400} ${x - 195} ${y + 340} Z`} fill={DEEPGOLD} /></g>;
  return (
    <Board>
      <path d="M526 400 H554 L566 1130 H514 Z" fill={DEEPGOLD} /><path d="M380 1160 Q400 1120 540 1118 Q680 1120 700 1160 Z" fill={GOLD} />
      {pan(lx, ly)}{pan(rx, ry)}
      <Ingot id="c" x={lx} y={ly + 338} w={310} />
      <g opacity={bond} transform={`translate(${rx} ${ry + 338 - (1 - bond) * 60})`}>
        <rect x={-115} y={-160} width={230} height={158} rx={6} fill={PAPER} stroke={GREY} strokeWidth={5} /><rect x={-101} y={-146} width={202} height={130} fill="none" stroke={GREY} strokeWidth={3} />
        <T x={0} y={-66} size={58} fill={INK}>BOND</T>
      </g>
      {Array.from({ length: 6 }, (_, i) => {
        const q = p(cue("more") - 12 + i * 4, 12);
        return q > 0 && <g key={i} opacity={q} transform={`translate(${rx - 105 + (i % 3) * 105} ${ry + 160 - Math.floor(i / 3) * 24 - (1 - q) * 120})`}><ellipse rx={44} ry={17} cy={9} fill={DEEPGOLD} /><ellipse rx={44} ry={17} fill={GOLD} /></g>;
      })}
      <path d={`M${lx} ${ly} L${rx} ${ry}`} stroke={GOLD} strokeWidth={22} strokeLinecap="round" />
      <circle cx={540} cy={400} r={34} fill={GOLD} /><circle cx={540} cy={400} r={14} fill={DARK} />
      <T x={250} y={1010} size={130} fill={GOLD} o={none}>0%</T><T x={250} y={1066} size={44} o={none}>interest</T>
      <T x={820} y={985} size={56} fill={GOLD} o={more}>interest</T><T x={820} y={1045} size={56} fill={GOLD} o={more}>goes up</T>
      <T x={540} y={1235} size={34} bold={false}>illustration</T>
    </Board>
  );
};

/** The whole chain on one wall, then the invitation engraved on a bar. */
const Chain = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const r = cue("raise"), sub = p(cue("Subscribe") - 8, 16);
  const nodes: [number, number, string, string, number][] = [
    [250, 250, "War", "Middle East", 1], [700, 340, "Oil", "+48%", p(cue("lifted") - 4, 12)], [300, 475, "Inflation", "3.7%", p(r - 8, 12)],
    [740, 580, "Rates", "4–4.25%", p(cue("rates") - 4, 12)], [400, 690, "Gold", "−17%", p(cue("sank") - 5, 12)],
  ];
  return (
    <Board>
      {nodes.slice(1).map(([x, y, , , q], i) => {
        const [a, b] = nodes[i];
        return q > 0 && <path key={i} d={`M${a} ${b + 50} L${a + (x - a) * q} ${b + 50 + (y - b) * q}`} stroke={GOLD} strokeWidth={9} strokeDasharray="22 12" strokeDashoffset={-f * 1.5} />;
      })}
      {nodes.map(([x, y, a, b, q], i) => (
        <Card key={a} x={x - 165} y={y} w={330} h={150} p={q} tilt={i % 2 ? 2 : -2}>
          <T x={165} y={70} size={56} fill={INK}>{a}</T><T x={165} y={128} size={i ? 54 : 42} fill={i === 4 ? RED : GREY}>{b}</T>
        </Card>
      ))}
      <g opacity={sub} transform={`translate(0 ${(1 - sub) * 90})`}><Ingot id="d" x={540} y={1260} w={850} mark="Subscribe" /></g>
    </Board>
  );
};

export const scenes = [Snap, Close, Oil, Prices, Rates, Scales, Chain];
