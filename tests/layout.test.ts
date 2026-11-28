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
 * 8段落の行数です。ブラウザの `measureText` で実測しました（2026-11-28、19px・折返し幅620px）。
 * Yu Gothic UI は約物を詰めるため19行、それ以外は23行になります。
 */
const COUNTS_YU_GOTHIC_UI = [2, 3, 2, 3, 2, 3, 2, 2]; // 合計19行
const COUNTS_WIDE = [2, 4, 3, 4, 2, 3, 3, 2]; // Yu Gothic・Meiryo・Noto Sans JP・MS Gothic。合計23行

describe('bottomBaseline', () => {
  it('段落が無ければ開始位置をそのまま返します', () => {
    expect(bottomBaseline([], START_Y, { lineH: 27, gap: 14 })).toBe(START_Y);
  });

  it('1段落1行なら開始位置です', () => {
    expect(bottomBaseline([1], 100, { lineH: 27, gap: 14 })).toBe(100);
  });

  it('Yu Gothic UI の19行は、これまでの固定値（27/14）で 1220 に収まります', () => {
    const y = bottomBaseline(COUNTS_YU_GOTHIC_UI, START_Y, { lineH: 27, gap: 14 });
    expect(y).toBe(1220);
    expect(y).toBeLessThanOrEqual(FRAME_BOTTOM);
  });

  it('★これまでの固定値（27/14）では、23行の書体で画面の外（1280超）に出ていました', () => {
    const y = bottomBaseline(COUNTS_WIDE, START_Y, { lineH: 27, gap: 14 });
    expect(y).toBe(1328);
    expect(y).toBeGreaterThan(SCREEN_H);
  });
});

describe('pickLineBox', () => {
  it('Yu Gothic UI では既定（27/14）のままで、見た目が変わりません', () => {
    expect(pickLineBox(COUNTS_YU_GOTHIC_UI, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES)).toEqual(
      TITLE_LINE_BOXES[0],
    );
  });

  it('★23行の書体でも、最後の行（不勧誘・用途制限の文）が枠の中に収まります', () => {
    const box = pickLineBox(COUNTS_WIDE, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES);
    expect(bottomBaseline(COUNTS_WIDE, START_Y, box)).toBeLessThanOrEqual(MAX_BOTTOM);
  });

  // ★限界：19px の文字を行送り19pxで詰めても、604px に入るのは31行までです。
  //   これを超えるときは文章そのものを減らしてください（下の MIN_LINE_H の検査が気づかせます）。
  it('★行数がさらに増えても、最後の行が画面の中に残ります（各段落+1行＝31行まで）', () => {
    for (let extra = 0; extra <= 1; extra += 1) {
      const counts = COUNTS_WIDE.map((n) => n + extra);
      const box = pickLineBox(counts, START_Y, MAX_BOTTOM, TITLE_LINE_BOXES);
      const y = bottomBaseline(counts, START_Y, box);
      expect(y, `各段落に+${extra}行`).toBeLessThanOrEqual(SCREEN_H);
    }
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
