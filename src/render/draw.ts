/** 画面の論理サイズです。実際の画面にはループ側で合わせます。 */
export const W = 720;
export const H = 1280;

/** 配色です。土地を題材にするため緑系にしています。 */
export const C = {
  bg: '#1d2b24',
  card: '#26352d',
  line: '#3b5347',
  text: '#e8efe9',
  sub: '#9ab3a4',
  accent: '#7dd3a0',
  warn: '#e8a06b',
  bad: '#e8836b',
  btn: '#34493d',
  btnEdge: '#7dd3a0',
} as const;

export interface Button {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly label: string;
}

/** 点がボタンの中にあるかを返します。 */
export function hit(b: Button, x: number, y: number): boolean {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

/** 角の丸い矩形の輪郭を引きます。塗りと線は呼び出し側で行います。 */
export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

type Align = 'left' | 'center' | 'right';

/** 文字を描きます。フォントの指定は和文が崩れないよう游ゴシック系を先に置いています。 */
export function label(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: Align = 'left',
  weight = '400',
): void {
  ctx.font = `${weight} ${size}px "Yu Gothic UI", "Yu Gothic", "Hiragino Sans", "Noto Sans JP", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/**
 * 幅に収まるまで文字を小さくして、1行で描きます。使った大きさを返します。
 * ★列からはみ出して隣の値に文字が重なるのを防ぎます（2026-11-28）。
 *   出題カードの「所在」は長い町名があり、912件のうち204件が列の幅を超えていました。
 */
export function labelFit(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  color: string,
  maxW: number,
  minSize = 15,
): number {
  let n = size;
  while (n > minSize) {
    ctx.font = `400 ${n}px "Yu Gothic UI", "Yu Gothic", "Hiragino Sans", "Noto Sans JP", sans-serif`;
    if (ctx.measureText(s).width <= maxW) break;
    n -= 1;
  }
  label(ctx, s, x, y, n, color);
  return n;
}

/** ボタンを描きます。 */
export function drawButton(ctx: CanvasRenderingContext2D, b: Button, enabled = true): void {
  ctx.fillStyle = enabled ? C.btn : '#2a362f';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = enabled ? C.btnEdge : C.line;
  ctx.lineWidth = 2;
  ctx.stroke();
  label(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 11, 30, enabled ? C.text : C.sub, 'center', '500');
}

/**
 * 折り返したときの行数だけを数えます（描きません）。
 * ★書体によって1行に入る文字数が変わり、行数が最大で2割ほど増えます。
 *   描く前にこれで数えて、画面に収まる行送りを選びます（`pickLineBox`）。
 */
export function countWrap(
  ctx: CanvasRenderingContext2D,
  s: string,
  maxW: number,
  size: number,
): number {
  ctx.font = `400 ${size}px "Yu Gothic UI", "Yu Gothic", "Hiragino Sans", "Noto Sans JP", sans-serif`;
  let line = '';
  let n = 0;
  for (const ch of s) {
    const t = line + ch;
    if (ctx.measureText(t).width > maxW && line !== '') {
      n += 1;
      line = ch;
    } else {
      line = t;
    }
  }
  return line === '' ? n : n + 1;
}

/** 文字を幅に収まるよう折り返して、描いた行数を返します。 */
export function wrap(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  maxW: number,
  size: number,
  color: string,
  lineH: number,
): number {
  ctx.font = `400 ${size}px "Yu Gothic UI", "Yu Gothic", "Hiragino Sans", "Noto Sans JP", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  let line = '';
  let n = 0;
  for (const ch of s) {
    const t = line + ch;
    if (ctx.measureText(t).width > maxW && line !== '') {
      ctx.fillText(line, x, y + n * lineH);
      n += 1;
      line = ch;
    } else {
      line = t;
    }
  }
  if (line !== '') {
    ctx.fillText(line, x, y + n * lineH);
    n += 1;
  }
  return n;
}

/** 金額を「9,500万円」「3億2,000万円」の形に整えます。 */
export function yen(v: number): string {
  const man = Math.round(v / 10000);
  if (man >= 10000) {
    const oku = Math.floor(man / 10000);
    const rest = man % 10000;
    return rest === 0 ? `${oku}億円` : `${oku}億${rest.toLocaleString('ja-JP')}万円`;
  }
  return `${man.toLocaleString('ja-JP')}万円`;
}

/** ㎡単価を「140.0万円/㎡」の形に整えます。 */
export function unitYen(v: number): string {
  return `${(v / 10000).toFixed(1)}万円/㎡`;
}
