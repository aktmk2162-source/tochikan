import type { Land } from '../types';
import { loadLandData } from '../data/load';
import { seedFromDate } from '../quiz/rng';
import { selectDaily } from '../quiz/select';
import { scoreOf } from '../quiz/score';

export type Phase = 'title' | 'quiz' | 'judge' | 'result';

export interface Answer {
  readonly answer: number | null;
  readonly score: number;
}

export interface GameState {
  readonly phase: Phase;
  readonly questions: readonly Land[];
  readonly index: number;
  readonly answers: readonly Answer[];
  readonly slider: number;
  readonly startedAt: number;
}

const MIN_PRICE = 10000000;
const MAX_PRICE = 4000000000;
const LOG_MIN = Math.log(MIN_PRICE);
const LOG_MAX = Math.log(MAX_PRICE);
const INITIAL_PRICE = 50000000;

/** 1問の持ち時間です（ミリ秒）。 */
export const LIMIT_MS = 15000;

/** スライダーの位置（0〜1）から総額を返します。対数目盛です。 */
export function sliderToPrice(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return Math.round(Math.exp(LOG_MIN + (LOG_MAX - LOG_MIN) * c));
}

/** 総額からスライダーの位置（0〜1）を返します。範囲の外は端に丸めます。 */
export function priceToSlider(p: number): number {
  if (p <= MIN_PRICE) return 0;
  if (p >= MAX_PRICE) return 1;
  return (Math.log(p) - LOG_MIN) / (LOG_MAX - LOG_MIN);
}

/** 初期状態です。その日の6問を抱えます。 */
export function createState(now: Date): GameState {
  const data = loadLandData();
  return {
    phase: 'title',
    questions: selectDaily(data, seedFromDate(now)),
    index: 0,
    answers: [],
    slider: priceToSlider(INITIAL_PRICE),
    startedAt: 0,
  };
}

/** いまの問題に回答します。null は時間切れです。 */
export function answerCurrent(s: GameState, answer: number | null): GameState {
  const q = s.questions[s.index];
  if (!q) return s;
  return {
    ...s,
    phase: 'judge',
    answers: [...s.answers, { answer, score: scoreOf(answer, q.price) }],
  };
}

/** 次の問題へ進みます。6問を終えていれば結果画面です。 */
export function nextQuestion(s: GameState): GameState {
  const next = s.index + 1;
  if (next >= s.questions.length) return { ...s, phase: 'result' };
  return { ...s, phase: 'quiz', index: next, slider: priceToSlider(INITIAL_PRICE), startedAt: 0 };
}

/** 合計点です。 */
export function totalScore(s: GameState): number {
  return s.answers.reduce((a, b) => a + b.score, 0);
}
