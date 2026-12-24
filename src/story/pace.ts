import type { WebGLRenderer } from "three";

/**
 * Give up pixels, never frames. Call it with the length of every frame.
 * If fewer pixels do not make the frames shorter, the screen itself is slow
 * (a phone saving power runs at 30), so the sharp picture comes back.
 */
export function pacer(renderer: WebGLRenderer) {
  const full = renderer.getPixelRatio();
  let slow = 0;
  let sum = 0;
  let count = 0;
  let before = 0;
  let done = false;
  return (ms: number) => {
    if (done || ms > 200) return;
    if (before || ms > 24) {
      sum += ms;
      count++;
    }
    if (before) {
      if (count < 40) return;
      if (sum / count > before * 0.85) {
        renderer.setPixelRatio(full);
        done = true;
      }
      before = sum = count = slow = 0;
      return;
    }
    slow = ms > 24 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24) {
      const ratio = renderer.getPixelRatio();
      if (ratio <= 1) done = true;
      else {
        before = sum / count;
        renderer.setPixelRatio(Math.max(1, ratio - 0.5));
        sum = count = 0;
      }
    } else if (!slow) sum = count = 0;
  };
}
