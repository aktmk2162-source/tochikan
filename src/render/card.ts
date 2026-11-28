import type { Land } from '../types';
import { cardRows } from './rows';
import { C, H, W, label, labelFit, drawButton, roundRect, yen, unitYen, type Button } from './draw';
import { sliderToPrice } from '../game/state';

export interface CardView {
  readonly confirm: Button;
  /** スライダーの当たり判定の矩形です。 */
  readonly track: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
}

const TRACK = { x: 60, y: 1010, w: W - 120, h: 72 } as const;

/**
 * 出題画面です。
 * ★14行を同じ重みで2列に並べます。色や大きさで特定の項目を目立たせません。
 * ★価格に関わる項目は cardRows に入っていないため、ここにも出ません。
 */
export function drawCard(
  ctx: CanvasRenderingContext2D,
  land: Land,
  index: number,
  total: number,
  remainMs: number,
  slider: number,
): CardView {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  const sec = Math.max(0, Math.ceil(remainMs / 1000));
  label(ctx, `第${index + 1}問 / ${total}`, 40, 64, 28, C.sub, 'left', '500');
  label(ctx, `残り ${sec} 秒`, W - 40, 64, 28, sec <= 3 ? C.bad : C.sub, 'right', '500');

  // 残り時間のバー
  const barW = (W - 80) * Math.max(0, Math.min(1, remainMs / 15000));
  ctx.fillStyle = C.line;
  roundRect(ctx, 40, 82, W - 80, 8, 4);
  ctx.fill();
  ctx.fillStyle = sec <= 3 ? C.bad : C.accent;
  roundRect(ctx, 40, 82, barW, 8, 4);
  ctx.fill();

  // ---- 14行を2列で ----
  ctx.fillStyle = C.card;
  roundRect(ctx, 28, 110, W - 56, 560, 14);
  ctx.fill();

  const rows = cardRows(land);
  const rowH = 76;
  const colW = (W - 56 - 48) / 2;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    const col = i < 7 ? 0 : 1;
    const row = i % 7;
    const x = 52 + col * (colW + 8);
    const y = 158 + row * rowH;
    label(ctx, r.label, x, y, 19, C.sub);
    // ★値は列の幅（区切り線と同じ）に収めます。はみ出すと隣の列の値に重なります。
    labelFit(ctx, r.value, x, y + 30, 25, C.text, colW - 16);
    if (row < 6) {
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + 48);
      ctx.lineTo(x + colW - 16, y + 48);
      ctx.stroke();
    }
  }

  label(
    ctx,
    '建物に関する項目は、土地の取引のため該当がありません',
    W / 2,
    706,
    19,
    C.sub,
    'center',
  );

  // ---- 回答 ----
  const price = sliderToPrice(slider);
  label(ctx, 'いくらで取引されたでしょうか', W / 2, 790, 24, C.sub, 'center');
  label(ctx, yen(price), W / 2, 870, 64, C.accent, 'center', '500');
  label(ctx, unitYen(price / land.area), W / 2, 926, 26, C.sub, 'center');

  // スライダー
  ctx.fillStyle = C.line;
  roundRect(ctx, TRACK.x, TRACK.y + 30, TRACK.w, 10, 5);
  ctx.fill();
  ctx.fillStyle = C.accent;
  roundRect(ctx, TRACK.x, TRACK.y + 30, TRACK.w * slider, 10, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(TRACK.x + TRACK.w * slider, TRACK.y + 35, 22, 0, Math.PI * 2);
  ctx.fillStyle = C.accent;
  ctx.fill();
  label(ctx, '1,000万', TRACK.x, TRACK.y + 76, 18, C.sub, 'left');
  label(ctx, '40億', TRACK.x + TRACK.w, TRACK.y + 76, 18, C.sub, 'right');

  const confirm: Button = { x: (W - 360) / 2, y: 1130, w: 360, h: 88, label: 'この額で確定' };
  drawButton(ctx, confirm);

  return { confirm, track: TRACK };
}

/** ポインタのx座標からスライダーの位置（0〜1）を返します。 */
export function trackToSlider(x: number): number {
  return Math.max(0, Math.min(1, (x - TRACK.x) / TRACK.w));
}

/** 画面の高さです。ループ側の塗りつぶしに使います。 */
export const CARD_H = H;
