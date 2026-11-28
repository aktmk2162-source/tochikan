import { describe, it, expect } from 'vitest';
import { soubaRatio } from '../src/quiz/souba';

describe('相場比（設計仕様書 3.5）', () => {
  it('中央値と同じなら100%です', () => {
    expect(soubaRatio(1400000, 1400000)).toBe(100);
  });
  it('中央値の83%なら83%です', () => {
    expect(soubaRatio(1400000, 1680000)).toBe(83);
  });
  it('小数第1位を四捨五入して整数にします', () => {
    expect(soubaRatio(1005000, 1000000)).toBe(101);
    expect(soubaRatio(1004000, 1000000)).toBe(100);
  });
  it('中央値が0のときは0を返します', () => {
    expect(soubaRatio(1400000, 0)).toBe(0);
  });
});
