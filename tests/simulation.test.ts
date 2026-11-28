import { describe, it, expect } from 'vitest';
import { loadLandData } from '../src/data/load';
import { seedFromDate } from '../src/quiz/rng';
import { selectDaily } from '../src/quiz/select';
import { scoreOf } from '../src/quiz/score';
import type { Land } from '../src/types';

const data = loadLandData();

/** 60日分の出題を集めます。 */
function days(n: number): Land[] {
  const out: Land[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(2026, 10, 15 + i));
    out.push(...selectDaily(data, seedFromDate(d)));
  }
  return out;
}

const QS = days(60);

function average(strategy: (l: Land) => number): number {
  return QS.reduce((sum, l) => sum + scoreOf(strategy(l), l.price), 0) / QS.length;
}

/** 市区の中央値をそのまま当てはめる人です。相場だけを知っている状態です。 */
const soubaOnly = (l: Land): number => {
  const s = data.souba[`${l.cityCode}/${l.region}`];
  return (s ? s.median : 0) * l.area;
};

/**
 * 相場に加えて、土地の事情を読む人です。
 * 補正の値は収録データの実測（属性ごとの相場比の中央値）から取っています。
 * 2026-11-15 実測：袋地等69% / 市街化調整区域63% / 私道を含む取引85% / 私道に接する89%
 * / 不整形87% / 間口5m未満90% / 面積70㎡未満107%
 */
const soubaPlusRead = (l: Land): number => {
  let k = 1;
  if (l.shape === '袋地等') k *= 0.69;
  else if (l.shape === '不整形') k *= 0.87;
  if (l.zoning === '市街化調整区域') k *= 0.63;
  if (l.remarks.includes('私道')) k *= 0.85;
  else if (l.roadType === '私道') k *= 0.89;
  if (l.frontage !== null && l.frontage < 5) k *= 0.9;
  if (l.area < 70) k *= 1.07;
  return soubaOnly(l) * k;
};

/**
 * 都県の中央値しか知らない人です。市区ごとの違いを知りません。
 * 「市区の相場を知っていること」がどれだけ点になるかを測るための相手役です。
 */
const prefOnly = (l: Land): number => {
  const same = data.lands.filter((x) => x.pref === l.pref).map((x) => x.unitPrice);
  const sorted = [...same].sort((a, b) => a - b);
  const m = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[m]! : (sorted[m - 1]! + sorted[m]!) / 2;
  return median * l.area;
};

/** 当てずっぽうです。 */
const alwaysLow = (): number => 10000000;
/** 全体の中央値をそのまま答える人です。 */
const flat = (): number => 53000000;

describe('実力差が出ること（設計仕様書 9.6）', () => {
  it('相場を知っている人が、当てずっぽうより明確に高い点を取ります', () => {
    const a = average(soubaOnly);
    const b = average(alwaysLow);
    console.log(`相場のみ=${a.toFixed(1)}点 / 常に下限=${b.toFixed(1)}点`);
    expect(a).toBeGreaterThan(b + 20);
  });

  it('相場を知っている人が、一律に答える人より高い点を取ります', () => {
    const a = average(soubaOnly);
    const b = average(flat);
    console.log(`相場のみ=${a.toFixed(1)}点 / 一律5,300万円=${b.toFixed(1)}点`);
    expect(a).toBeGreaterThan(b + 10);
  });

  // ★このテストは「読む力が効く」ことを主張しません。むしろ逆を記録します。
  //   2026-11-15 の実測では、選定前の全1,435件で手置きの7ルールが +1.0点、全12項目を
  //   学習と評価に分けて使っても +0.6点でした。2026-11-16 に出題を選定してからは、
  //   袋地等と市街化調整区域が出題から外れたため、補正は効かないか、わずかに逆効果です。
  //   差がほぼ無いことを固定し、将来データを入れ替えたときに変化が分かるようにします。
  it('事情を読む補正を足しても、点はほとんど変わりません（記録）', () => {
    const a = average(soubaPlusRead);
    const b = average(soubaOnly);
    console.log(`相場+読み=${a.toFixed(1)}点 / 相場のみ=${b.toFixed(1)}点  差 ${(a - b).toFixed(1)}点`);
    expect(Math.abs(a - b)).toBeLessThan(5);
  });

  it('市区の相場を知る人が、都県の相場しか知らない人より明確に高い点を取ります', () => {
    const a = average(soubaOnly);
    const b = average(prefOnly);
    console.log(`市区の相場=${a.toFixed(1)}点 / 都県の相場だけ=${b.toFixed(1)}点  差 ${(a - b).toFixed(1)}点`);
    expect(a).toBeGreaterThan(b + 15);
  });

  it('相場を知っているだけでは満点になりません（読む余地が残っていること）', () => {
    const a = average(soubaOnly);
    expect(a).toBeLessThan(90);
  });
});

/**
 * ★README の「個票を出題するため、市区の中央値どおりに答えても50点未満になる問題が18.9%（172件）残ります」を
 *   数値ごと固定します（2026-11-28 追加）。データを入れ替えたとき、README だけが静かにずれるのを防ぎます。
 */
describe('README に書いた「50点未満 18.9%（172件）」（出題の全件）', () => {
  const quizLands = data.lands.filter((l) => l.quiz);

  it('出題は912件です', () => {
    expect(quizLands.length).toBe(912);
  });

  it('市区の中央値どおりに答えると、50点未満は172件・18.9%です', () => {
    const low = quizLands.filter((l) => scoreOf(soubaOnly(l), l.price) < 50);
    expect(low.length).toBe(172);
    expect(Math.round((low.length / quizLands.length) * 1000) / 10).toBe(18.9);
  });

  it('0点になる問題はありません', () => {
    expect(quizLands.filter((l) => scoreOf(soubaOnly(l), l.price) === 0).length).toBe(0);
  });
});
