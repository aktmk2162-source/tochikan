import { describe, it, expect } from 'vitest';
import { errorRate, scoreOf } from '../src/quiz/score';

describe('誤差率', () => {
  it('ぴたりと当てると0です', () => {
    expect(errorRate(95000000, 95000000)).toBe(0);
  });
  it('外した向きによらず同じ値です', () => {
    expect(errorRate(90000000, 100000000)).toBeCloseTo(0.1, 10);
    expect(errorRate(110000000, 100000000)).toBeCloseTo(0.1, 10);
  });
});

describe('採点（設計仕様書 9.5）', () => {
  it('誤差0%は100点です', () => {
    expect(scoreOf(100000000, 100000000)).toBe(100);
  });
  it('誤差10%までは100点です', () => {
    expect(scoreOf(90000000, 100000000)).toBe(100);
    expect(scoreOf(110000000, 100000000)).toBe(100);
  });
  it('誤差20%は75点です', () => {
    expect(scoreOf(80000000, 100000000)).toBe(75);
  });
  it('誤差30%は50点です', () => {
    expect(scoreOf(70000000, 100000000)).toBe(50);
  });
  it('誤差50%以上は0点です', () => {
    expect(scoreOf(50000000, 100000000)).toBe(0);
    expect(scoreOf(10000000, 100000000)).toBe(0);
  });
  it('時間切れは0点です', () => {
    expect(scoreOf(null, 100000000)).toBe(0);
  });
});
