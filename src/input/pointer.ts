export interface PointerState {
  x: number;
  y: number;
  down: boolean;
  /** 押した瞬間だけ true になります。読み取ったら消します。 */
  pressed: boolean;
}

/**
 * Pointer Events に統一します。
 * ★touchstart 系だけにすると PC のマウスで反応しません。
 */
export function attachPointer(canvas: HTMLCanvasElement, logicalW: number, logicalH: number): PointerState {
  const p: PointerState = { x: 0, y: 0, down: false, pressed: false };
  const at = (e: PointerEvent): void => {
    const r = canvas.getBoundingClientRect();
    // 画面の矩形から、論理サイズ（720×1280）の座標へ直します。
    p.x = ((e.clientX - r.left) / r.width) * logicalW;
    p.y = ((e.clientY - r.top) / r.height) * logicalH;
  };
  canvas.addEventListener('pointerdown', (e) => {
    at(e);
    p.down = true;
    p.pressed = true;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // 取れなくても動きます。
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    at(e);
  });
  canvas.addEventListener('pointerup', (e) => {
    at(e);
    p.down = false;
  });
  canvas.addEventListener('pointercancel', () => {
    p.down = false;
  });
  return p;
}
