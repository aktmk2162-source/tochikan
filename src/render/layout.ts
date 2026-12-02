/**
 * 画面に収まる行送りを選ぶための、描画に依存しない計算です。
 *
 * ★なぜ必要か（2026-11-28）
 *   タイトル画面の「データについて」は9つの段落を折り返して並べます。
 *   1行に入る文字数は書体で変わり、Yu Gothic UI（Windows）では全23行ですが、
 *   Yu Gothic・Meiryo・Noto Sans JP・MS Gothic・sans-serif では全28行になります
 *   （2026-12-03 実測。`tests\layout.test.ts` の定数が正本です。全19行／全23行は
 *   段落を足す前の値、全27行は制作者の表記を変える前の値です）。
 *   Hiragino Sans・Noto Sans CJK JP（iPhone・Mac・Android の既定）も広い側に入ると
 *   考えられます（★推測です。これらの書体はこの端末に無く、実機では確かめていません）。
 *   行送りを固定にしていたため、23行の端末では最後の段落（不勧誘・用途制限の文）が
 *   描画面（高さ1280）の外に出て、まったく描かれていませんでした。
 *   描く前に行数を数え、収まる行送りに落とすことで、どの書体でも最後まで出します。
 */

export interface LineBox {
  /** 行送り（px） */
  readonly lineH: number;
  /** 段落のあいだに空ける高さ（px） */
  readonly gap: number;
}

/**
 * 段落ごとの行数から、最後の行の基準線（baseline）の y を返します。
 * 行数が0の段落は、行を持たないものとして扱います。
 */
export function bottomBaseline(
  counts: readonly number[],
  startY: number,
  box: LineBox,
): number {
  if (counts.length === 0) return startY;
  let y = startY;
  let last = startY;
  for (let i = 0; i < counts.length; i += 1) {
    const n = counts[i] ?? 0;
    if (n > 0) last = y + (n - 1) * box.lineH;
    y += n * box.lineH + box.gap;
  }
  return last;
}

/** これ以上詰めると読めなくなる下限です（文字は19px）。 */
export const MIN_LINE_H = 19;

/**
 * 候補を上から順に試し、`maxBottom` に収まる最初のものを返します。
 * どれも収まらないときは、収まるだけの行送りをその場で計算します
 * （切れて消えるより、詰めてでも全文を出すほうが良いためです）。
 * ★それでも収まらない場合は `MIN_LINE_H` で返します。文章を増やしすぎたということですので、
 *   `tests\layout.test.ts` が気づかせます。
 */
export function pickLineBox(
  counts: readonly number[],
  startY: number,
  maxBottom: number,
  candidates: readonly LineBox[],
): LineBox {
  if (candidates.length === 0) throw new Error('候補が空です');
  for (const c of candidates) {
    if (bottomBaseline(counts, startY, c) <= maxBottom) return c;
  }
  const total = counts.reduce((a, b) => a + b, 0);
  const paras = counts.filter((n) => n > 0).length;
  const gap = 4;
  const room = maxBottom - startY - Math.max(paras - 1, 0) * gap;
  const steps = Math.max(total - 1, 1);
  return { lineH: Math.max(MIN_LINE_H, Math.floor(room / steps)), gap };
}

/**
 * タイトル画面で使う候補です。先頭が既定（これまでと同じ見た目）で、
 * 収まらないときほど詰まります。文字の大きさ（19px）は変えません。
 */
export const TITLE_LINE_BOXES: readonly LineBox[] = [
  { lineH: 27, gap: 14 },
  { lineH: 25, gap: 10 },
  { lineH: 23, gap: 8 },
  { lineH: 22, gap: 6 },
  { lineH: 21, gap: 4 },
];
