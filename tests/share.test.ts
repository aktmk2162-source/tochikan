import { describe, it, expect } from 'vitest';
import { shareText } from '../src/share/text';
import { createState, answerCurrent, nextQuestion, type GameState } from '../src/game/state';

/** 6問すべてを正解で埋めた状態を作ります（満点600点）。 */
function played(): GameState {
  // ★型を GameState と明記します。createState の戻り値から推論させると、phase が
  //   'quiz' に狭まり、あとで代入できなくなります（TS2322）。
  let s: GameState = { ...createState(new Date('2026-11-15T00:00:00Z')), phase: 'quiz' };
  for (let i = 0; i < 6; i++) {
    s = answerCurrent(s, s.questions[i]!.price);
    s = nextQuestion(s);
  }
  return s;
}

describe('共有テキスト（設計仕様書 3.1）', () => {
  it('合計点と日付とゲーム名を含みます', () => {
    const t = shareText(played(), '2026年11月15日');
    expect(t).toContain('600');
    expect(t).toContain('2026年11月15日');
    expect(t).toContain('TOCHIKAN');
  });

  it('正解の金額を含みません（これから遊ぶ人に答えが見えないようにします）', () => {
    const s = played();
    const t = shareText(s, '2026年11月15日');
    for (const q of s.questions) {
      expect(t).not.toContain(String(q.price));
    }
  });

  it('「成約」の語を使いません（収録しているのは取引価格情報です）', () => {
    expect(shareText(played(), '2026年11月15日')).not.toContain('成約');
  });

  it('URL を含みます', () => {
    expect(shareText(played(), '2026年11月15日')).toContain('https://');
  });

  it('所在（市区・町丁）を含みません', () => {
    const s = played();
    const t = shareText(s, '2026年11月15日');
    for (const q of s.questions) {
      expect(t).not.toContain(q.city);
      expect(t).not.toContain(q.district);
    }
  });
});
