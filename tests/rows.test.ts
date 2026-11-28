import { describe, it, expect } from 'vitest';
import { cardRows } from '../src/render/rows';
import { loadLandData } from '../src/data/load';
import type { Land } from '../src/types';

const sample: Land = {
  id: 0,
  pref: '東京都',
  city: '新宿区',
  cityCode: '13104',
  district: '原町',
  region: '住宅地',
  area: 65,
  shape: '不整形',
  frontage: 9.2,
  roadType: '私道',
  breadth: 4,
  direction: '西',
  zoning: '第１種住居地域',
  coverage: 60,
  far: 300,
  purpose: '住宅',
  remarks: '私道を含む取引',
  period: '2026年第1四半期',
  price: 95000000,
  unitPrice: 1400000,
  quiz: true,
};

describe('出題カードの行（設計仕様書 3.2）', () => {
  it('14行です', () => {
    expect(cardRows(sample).length).toBe(14);
  });
  it('ラベルの並びは決まっています', () => {
    expect(cardRows(sample).map((r) => r.label)).toEqual([
      '所在',
      '地域',
      '面積',
      '土地の形',
      '間口',
      '前面道路',
      '幅員',
      '方位',
      '用途地域',
      '建ぺい率',
      '容積率',
      '利用目的',
      '取引の事情',
      '取引時期',
    ]);
  });
  it('値を単位つきで整えます', () => {
    const v = Object.fromEntries(cardRows(sample).map((r) => [r.label, r.value]));
    expect(v['所在']).toBe('東京都 新宿区 原町');
    expect(v['面積']).toBe('65 ㎡');
    expect(v['間口']).toBe('9.2 m');
    expect(v['幅員']).toBe('4.0 m');
    expect(v['建ぺい率']).toBe('60 %');
    expect(v['容積率']).toBe('300 %');
    expect(v['取引時期']).toBe('2026年第1四半期');
  });
  it('空欄は「—」にして、行を消しません', () => {
    const empty: Land = {
      ...sample,
      frontage: null,
      breadth: null,
      purpose: '',
      remarks: '',
      coverage: null,
      far: null,
    };
    const rows = cardRows(empty);
    expect(rows.length).toBe(14);
    const v = Object.fromEntries(rows.map((r) => [r.label, r.value]));
    expect(v['間口']).toBe('—');
    expect(v['幅員']).toBe('—');
    expect(v['利用目的']).toBe('—');
    expect(v['取引の事情']).toBe('—');
    expect(v['建ぺい率']).toBe('—');
    expect(v['容積率']).toBe('—');
  });
  it('価格に関わる値をどの行にも出しません', () => {
    for (const r of cardRows(sample)) {
      expect(r.value).not.toContain('95000000');
      expect(r.value).not.toContain('1400000');
      expect(r.value).not.toContain('9,500');
      expect(r.label).not.toContain('価格');
      expect(r.label).not.toContain('単価');
    }
  });
  it('収録データ全件で14行になり、空文字の値が出ません', () => {
    for (const l of loadLandData().lands) {
      const rows = cardRows(l);
      expect(rows.length).toBe(14);
      for (const r of rows) expect(r.value.length).toBeGreaterThan(0);
    }
  });
});
