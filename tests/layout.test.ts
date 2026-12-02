import { describe, expect, it } from 'vitest';
import {
  bottomBaseline,
  pickLineBox,
  MIN_LINE_H,
  TITLE_LINE_BOXES,
} from '../src/render/layout';

/**
 * タイトル画面の実際の値です。
 * 枠は y=556〜1256、文章の開始は 636（596 の見出しから +40）。
 * 画面の高さは 1280 で、ここを超えて描いた文字は一切見えません。
 */
const START_Y = 636;
const MAX_BOTTOM = 1240;
const FRAME_BOTTOM = 1256;
const SCREEN_H = 1280;

/**
 * ★いま画面に出している9段落の行数です。
 *   ブラウザの `measureText` で実測しました（2026-12-03、19px・折返し幅620px）。
 *   Yu Gothic UI は約物を詰めるため23行、それ以外は28行になります。
 *   Hiragino Sans・Noto Sans CJK JP（iPhone・Mac・Android の既定）は、この端末に無いため
 *   測れていません。広い側に入ると考えられますが**推測**です。
 *   **文章を足したら、この2つの定数も測り直してください。** 定数が古いままだと、
 *   この検査は通るのに実機では画面からはみ出す、という2026-11-28 と同じ見落としが起きます。
 */
const COUNTS_YU_GOTHIC_UI = [2, 3, 3, 2, 4, 2, 3, 2, 2]; // 合計23行
// ★最後の段落は、2026-12-03 に制作者の表記を変えたため 2行→3行になりました（合計27→28行）。
const COUNTS_WIDE = [2, 4, 4, 3, 4, 2, 3, 3, 3]; // Yu Gothic・Meiryo・Noto Sans JP・MS Gothic・sans-serif。合計28行

/** 2026-11-28 に「面積の頭打ちについて」の段落を足す前の、8段落の実測値です（回帰の記録）。 */
const COUNTS_8_YU_GOTHIC_UI = [2, 3, 2, 3, 2, 3, 2, 2]; // 合計19行
const COUNTS_8_WIDE = [2, 4, 3, 4, 2, 3, 3, 2]; // 合計23行

describe('bottomBaseline', () => {
  it('段落が無ければ開始位置をそのまま返します', () => {
    expect(bottomBaseline([], START_Y, { lineH: 27, gap: 14 })).toBe(START_Y);
  });

  it('1段落1行なら開始位置です', () => {
    expect(bottomBaseline([1], 100, { lineH: 27, gap: 14 })).toBe(100);
  });

  it('8段落だったころ、Yu Gothic UI の19行は固定値（27/14）で 1220 に収まっていました', () => {
    const y = bottomBaseline(COUNTS_8_YU_GOTHIC_UI, START_Y, { lineH: 27, gap: 14 });
    expect(y).toBe(1220);
    expect(y).toBeLessThanOrEqual(FRAME_BOTTOM);
  });

  it('★固定値（27/14）では、8段落でも23行の書体で画面の外（1280超）に出ていました', () => {
    const y = bottomBaseline(COUNTS_8_WIDE, START_Y, { lineH: 27, gap: 14 });
    expect(y).toBe(1328);
    expect(y).toBeGreaterThan(SCREEN_H);
  });

  it('★いまの9段落は、固定値（27/14）ではどちらの書体でも画面の外に出ます', () => {
    expect(bottomBaseline(COUNTS_YU_GOTHIC_UI, START_Y, { lineH: 27, gap: 14 })).toBeGreaterThan(
      SCREEN_H,
    );
    expect(bottomBaseline(COUNTS_WIDE, START_Y, { lineH: 27, gap: 14 })).toBeGreaterThan(SCREEN_H);
  });
});

describe('pickLineBox', () => {
  it('★Yu Gothic UI でも、最後の行（不勧誘・用途制限の文）が枠の中に収まります', () => {
    const box = pickLineBox(COUNTS_YU_GOTHIC_UI, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES);
    expect(bottomBaseline(COUNTS_YU_GOTHIC_UI, START_Y, box)).toBeLessThanOrEqual(MAX_BOTTOM);
  });

  it('★28行になる書体でも、最後の行（不勧誘・用途制限の文）が枠の中に収まります', () => {
    const box = pickLineBox(COUNTS_WIDE, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES);
    expect(bottomBaseline(COUNTS_WIDE, START_Y, box)).toBeLessThanOrEqual(MAX_BOTTOM);
  });

  it('8段落だったころの19行なら、既定（27/14）が選ばれます', () => {
    expect(pickLineBox(COUNTS_8_YU_GOTHIC_UI, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES)).toEqual(
      TITLE_LINE_BOXES[0],
    );
  });

  // ★限界：19px の文字を行送り19px・段落の間4pxまで詰めても、636〜1240 に入るのは**31行**までです。
  //   いまは28行ですので、残りは**3行**しかありません。
  //   ★これは**段落を増やさない**場合の限界です。段落を1つ足すと段落の間の余白が1つ増えるため、
  //   同じ31行でも枠を超えます。文章は既にある段落の中へ足してください。
  //   文章を足すときは、ここが落ちないかを必ず見てください（落ちたら文章を減らします）。
  it('★いまの28行から3行増えて31行になっても、最後の行が枠の中に残ります', () => {
    const total = COUNTS_WIDE.reduce((a, b) => a + b, 0);
    expect(total).toBe(28);
    for (let extra = 0; extra <= 3; extra += 1) {
      const counts = [...COUNTS_WIDE];
      counts[1] = (counts[1] ?? 0) + extra; // いちばん長い段落が伸びた場合
      const box = pickLineBox(counts, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES);
      const y = bottomBaseline(counts, START_Y, box);
      expect(y, `${total + extra}行のとき`).toBeLessThanOrEqual(MAX_BOTTOM);
    }
  });

  it('★32行になると枠からはみ出します（文章を減らす合図です）', () => {
    const counts = [...COUNTS_WIDE];
    counts[1] = (counts[1] ?? 0) + 4; // 28行 + 4行 = 32行
    const box = pickLineBox(counts, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES);
    expect(bottomBaseline(counts, START_Y, box)).toBeGreaterThan(MAX_BOTTOM);
  });

  it('候補が尽きたら、収まるだけの行送りをその場で計算します', () => {
    const many = [5, 8, 6, 8, 4, 6, 6, 5]; // 合計48行
    const box = pickLineBox(many, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES);
    expect(TITLE_LINE_BOXES).not.toContainEqual(box);
    expect(box.lineH).toBeGreaterThanOrEqual(MIN_LINE_H);
  });

  it('下限より詰めることはしません（読めなくなるため）', () => {
    const absurd = [50, 50, 50, 50, 50, 50, 50, 50];
    expect(pickLineBox(absurd, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES).lineH).toBe(MIN_LINE_H);
  });

  it('候補が空なら例外にします（黙って崩れないように）', () => {
    expect(() => pickLineBox(COUNTS_WIDE, START_Y, MAX_BOTTOM, [])).toThrow();
  });
});
