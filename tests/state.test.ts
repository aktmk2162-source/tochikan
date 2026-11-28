import { describe, it, expect } from 'vitest';
import {
  createState,
  answerCurrent,
  nextQuestion,
  sliderToPrice,
  priceToSlider,
  totalScore,
  type GameState,
} from '../src/game/state';

describe('スライダーの目盛（設計仕様書 3.4）', () => {
  it('左端は1,000万円、右端は40億円です', () => {
    expect(sliderToPrice(0)).toBe(10000000);
    expect(sliderToPrice(1)).toBe(4000000000);
  });
  it('対数目盛です。真ん中が相乗平均に近くなります', () => {
    const mid = sliderToPrice(0.5);
    expect(mid).toBeGreaterThan(150000000);
    expect(mid).toBeLessThan(250000000);
  });
  it('価格から位置へ戻せます', () => {
    for (const p of [10000000, 53000000, 200000000, 4000000000]) {
      expect(sliderToPrice(priceToSlider(p))).toBeCloseTo(p, -4);
    }
  });
  it('範囲の外は端に丸めます', () => {
    expect(priceToSlider(1000)).toBe(0);
    expect(priceToSlider(99000000000)).toBe(1);
  });
  it('右へ動かすほど高くなります', () => {
    let prev = 0;
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const p = sliderToPrice(t);
      expect(p).toBeGreaterThan(prev);
      prev = p;
    }
  });
});

describe('状態の遷移', () => {
  const now = new Date('2026-11-15T00:00:00Z');

  it('最初はタイトルで、6問を抱えています', () => {
    const s = createState(now);
    expect(s.phase).toBe('title');
    expect(s.questions.length).toBe(6);
    expect(s.index).toBe(0);
    expect(s.answers.length).toBe(0);
  });
  it('回答すると判定に移り、点が入ります', () => {
    const s0 = { ...createState(now), phase: 'quiz' as const };
    const correct = s0.questions[0]!.price;
    const s1 = answerCurrent(s0, correct);
    expect(s1.phase).toBe('judge');
    expect(s1.answers.length).toBe(1);
    expect(s1.answers[0]!.score).toBe(100);
    expect(s1.answers[0]!.answer).toBe(correct);
  });
  it('時間切れは0点で記録します', () => {
    const s0 = { ...createState(now), phase: 'quiz' as const };
    const s1 = answerCurrent(s0, null);
    expect(s1.answers[0]!.score).toBe(0);
    expect(s1.answers[0]!.answer).toBeNull();
  });
  it('6問目の次は結果画面です', () => {
    let s: GameState = { ...createState(now), phase: 'quiz' };
    for (let i = 0; i < 6; i++) {
      s = answerCurrent(s, s.questions[i]!.price);
      s = nextQuestion(s);
    }
    expect(s.phase).toBe('result');
    expect(s.answers.length).toBe(6);
    expect(totalScore(s)).toBe(600);
  });
  it('同じ日なら同じ6問です', () => {
    const a = createState(now).questions.map((q) => q.id);
    const b = createState(now).questions.map((q) => q.id);
    expect(a).toEqual(b);
  });
  it('次の問題に進むとスライダーが初期位置へ戻ります', () => {
    const s0 = { ...createState(now), phase: 'quiz' as const, slider: 0.9 };
    const s1 = nextQuestion(answerCurrent(s0, 100000000));
    expect(s1.slider).toBeCloseTo(priceToSlider(50000000), 10);
    expect(s1.startedAt).toBe(0);
  });
});
