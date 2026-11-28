import type { GameState } from '../game/state';
import { totalScore } from '../game/state';

const URL = 'https://aktmk2162-source.github.io/tochikan/';

/**
 * 共有テキストです。
 * ★正解の金額を入れません。これから遊ぶ人の答えが見えてしまうためです。
 * ★「成約」の語を使いません。収録しているのは取引価格情報だからです。
 */
export function shareText(s: GameState, dateLabel: string): string {
  const total = totalScore(s);
  const marks = s.answers
    .map((a) => (a.score >= 100 ? '◎' : a.score >= 50 ? '○' : a.score > 0 ? '△' : '×'))
    .join('');
  return [`TOCHIKAN ${dateLabel}`, `${total} / 600 点`, marks, URL].join('\n');
}
