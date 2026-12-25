import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";

export const FONT = '"Bricolage Grotesque"';

export type Timing = { from: number; frames: number; words: { text: string; frame: number }[] };
export const SceneContext = createContext<Timing | null>(null);

export const useTiming = (): Timing => {
  const timing = useContext(SceneContext);
  if (!timing) throw new Error("useTiming must be called inside a scene");
  return timing;
};

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Frame, within the scene, at which the narrator says this word. */
export const useCue = () => {
  const { words } = useTiming();
  return (word: string): number => {
    const hit = words.find((w) => plain(w.text) === plain(word));
    if (!hit) throw new Error(`"${word}" is not in this scene's narration`);
    return hit.frame;
  };
};

/** 0 to 1, eased, starting at frame `start` and lasting `length` frames. */
export const useProgress = () => {
  const frame = useCurrentFrame();
  return (start: number, length = 18): number =>
    interpolate(frame, [start, start + length], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
};

/** Text that rises in at frame `at`. `y` is its vertical centre on the 1920 px canvas. */
export const Line = ({ at, y, size, color, weight = 800, children }: {
  at: number; y: number; size: number; color?: string; weight?: 500 | 800; children: ReactNode;
}) => {
  const p = useProgress()(at, 14);
  const style: CSSProperties = {
    position: "absolute", left: 70, right: 70, top: y, textAlign: "center",
    fontSize: size, fontWeight: weight, lineHeight: 1, letterSpacing: size > 90 ? "-0.03em" : 0, color,
    opacity: p, transform: `translateY(calc(-50% + ${(1 - p) * 40}px))`,
  };
  return <div style={style}>{children}</div>;
};

/** Full-canvas drawing surface: 1080 x 1920 units. */
export const Canvas = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>{children}</svg>
);
