/** Solid blocks in the same oblique view as the career stairs: the front is true, depth runs up and to the right. */
export const SLANT = 0.75;

export interface Box { x: number; y: number; w: number; h: number; d: number }

const pts = (list: number[][]) => list.map(([x, y]) => `${+x.toFixed(2)},${+y.toFixed(2)}`).join(' ');

/** `x`, `y` is the front bottom left corner. Returns polygon points for the three visible faces. */
export function faces({ x, y, w, h, d }: Box) {
  const s = d * SLANT;
  const t = y - h;
  return {
    front: pts([[x, y], [x + w, y], [x + w, t], [x, t]]),
    top: pts([[x, t], [x + w, t], [x + w + s, t - d], [x + s, t - d]]),
    side: pts([[x + w, y], [x + w + s, y - d], [x + w + s, t - d], [x + w, t]]),
  };
}

/** Front corner of a point `back` units behind the front plane. */
export const behind = (x: number, y: number, back: number) => ({ x: x + back * SLANT, y: y - back });
