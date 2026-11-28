import { describe, it, expect } from 'vitest';
import { loadLandData } from '../src/data/load';
import { seedFromDate, makeRng } from '../src/quiz/rng';
import { selectDaily } from '../src/quiz/select';

const data = loadLandData();

describe('種', () => {
  it('JSTの年月日から作ります', () => {
    expect(seedFromDate(new Date('2026-11-15T00:00:00Z'))).toBe(20261115);
  });
  it('JSTで日付が変わると種も変わります', () => {
    expect(seedFromDate(new Date('2026-11-15T23:00:00Z'))).toBe(20261116);
  });
});

describe('疑似乱数', () => {
  it('同じ種なら同じ並びです', () => {
    const a = makeRng(20261115);
    const b = makeRng(20261115);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('0以上1未満です', () => {
    const r = makeRng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('種が違えば並びも違います', () => {
    expect(makeRng(20261115)()).not.toBe(makeRng(20261116)());
  });
});

describe('日替わりの出題（設計仕様書 9.4）', () => {
  it('6問です', () => {
    expect(selectDaily(data, 20261115).length).toBe(6);
  });
  it('同じ種なら常に同じ6問です', () => {
    const a = selectDaily(data, 20261115).map((l) => l.id);
    const b = selectDaily(data, 20261115).map((l) => l.id);
    expect(a).toEqual(b);
  });
  it('同じ問題が1プレイ内に重複しません', () => {
    const ids = selectDaily(data, 20261115).map((l) => l.id);
    expect(new Set(ids).size).toBe(6);
  });
  it('連続する30日で、同じ市区が1プレイ内に3問以上出ません', () => {
    for (let i = 0; i < 30; i++) {
      const d = new Date(Date.UTC(2026, 10, 15 + i));
      const six = selectDaily(data, seedFromDate(d));
      const count = new Map<string, number>();
      for (const l of six) count.set(l.cityCode, (count.get(l.cityCode) ?? 0) + 1);
      for (const [, c] of count) expect(c).toBeLessThanOrEqual(2);
    }
  });

  it('連続する30日で、日が違えば6問の組み合わせも違います', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const d = new Date(Date.UTC(2026, 10, 15 + i));
      seen.add(
        selectDaily(data, seedFromDate(d))
          .map((l) => l.id)
          .sort((x, y) => x - y)
          .join(','),
      );
    }
    expect(seen.size).toBe(30);
  });
});

describe('出題は選定したものだけから引きます（設計仕様書 検査 9.4）', () => {
  it('60日分の出題が、すべて quiz の印がある行です', () => {
    for (let i = 0; i < 60; i++) {
      const d = new Date(Date.UTC(2026, 10, 16 + i));
      const six = selectDaily(data, seedFromDate(d));
      expect(six).toHaveLength(6);
      for (const l of six) expect(l.quiz).toBe(true);
    }
  });
});
