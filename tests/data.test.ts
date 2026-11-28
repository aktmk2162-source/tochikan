import { describe, it, expect } from 'vitest';
import { loadLandData } from '../src/data/load';

const data = loadLandData();

describe('データの件数（設計仕様書 9.3）', () => {
  it('原データは1,774件です', () => {
    expect(data.excluded.raw).toBe(1774);
  });
  it('除外は116件です（面積11・間口14・低価格96、重複を除く）', () => {
    expect(data.excluded.capArea).toBe(11);
    expect(data.excluded.capFrontage).toBe(14);
    expect(data.excluded.lowPrice).toBe(96);
    expect(data.excluded.total).toBe(116);
  });
  it('除外後は1,658件、出題候補は1,543件、出題対象は1,435件です', () => {
    expect(data.excluded.remain).toBe(1658);
    expect(data.excluded.candidate).toBe(1543);
    expect(data.excluded.shougyou).toBe(101);
    expect(data.excluded.kogyo).toBe(7);
    expect(data.excluded.target).toBe(1435);
    expect(data.lands.length).toBe(1435);
  });
  it('相場を出せない群は115件です', () => {
    expect(data.excluded.smallGroup).toBe(115);
  });
  it('出題対象は住宅地1,435件のみです', () => {
    expect(data.lands.filter((l) => l.region === '住宅地').length).toBe(1435);
    expect(data.lands.filter((l) => l.region === '商業地').length).toBe(0);
  });
  it('取得日は2026-11-15です', () => {
    expect(data.asof).toBe('2026-11-15');
  });
});

describe('データの健全性（設計仕様書 9.1）', () => {
  it('すべての出題対象で、面積>0・総額1,000万円以上・㎡単価>0 です', () => {
    for (const l of data.lands) {
      expect(l.area).toBeGreaterThan(0);
      expect(l.price).toBeGreaterThanOrEqual(10000000);
      expect(l.unitPrice).toBeGreaterThan(0);
    }
  });
  it('頭打ちの値が残っていません', () => {
    for (const l of data.lands) {
      expect(l.area).toBeLessThan(9999);
      if (l.frontage !== null) expect(l.frontage).toBeLessThan(9999);
    }
  });
  it('住宅地だけが含まれます（商業地・工業地・宅地見込地は出題しません）', () => {
    for (const l of data.lands) {
      expect(l.region).toBe('住宅地');
    }
  });
  it('所在は町丁までで、番地を含みません', () => {
    for (const l of data.lands) {
      expect(l.district).not.toMatch(/[0-9]+番|[0-9]+-[0-9]+|丁目[0-9]/);
    }
  });
});

describe('相場（設計仕様書 9.2）', () => {
  it('すべての出題対象が属する群は n>=5 です', () => {
    for (const l of data.lands) {
      const s = data.souba[`${l.cityCode}/${l.region}`];
      expect(s).toBeDefined();
      expect(s!.n).toBeGreaterThanOrEqual(5);
      expect(s!.median).toBeGreaterThan(0);
    }
  });
});

describe('出題の選定（設計仕様書 4.4.1・検査 9.3）', () => {
  const data = loadLandData();

  it('帯の外482件・袋地等/調整区域41件を外し、出題は912件です', () => {
    expect(data.excluded.offBand).toBe(482);
    expect(data.excluded.jijou).toBe(41);
    expect(data.excluded.quiz).toBe(912);
    expect(data.excluded.quizCities).toBe(60);
  });

  it('外した件数と出題の件数を足すと、母集団1,435件になります', () => {
    expect(data.excluded.offBand + data.excluded.jijou + data.excluded.quiz).toBe(
      data.excluded.target,
    );
    expect(data.lands.filter((l) => l.quiz).length).toBe(data.excluded.quiz);
  });

  it('出題する行は、相場との比がすべて70〜160%に入ります', () => {
    for (const l of data.lands.filter((l) => l.quiz)) {
      const s = data.souba[`${l.cityCode}/${l.region}`];
      expect(s).toBeDefined();
      const r = l.unitPrice / s!.median;
      expect(r).toBeGreaterThanOrEqual(0.7);
      expect(r).toBeLessThanOrEqual(1.6);
    }
  });

  it('出題する行に、袋地等と市街化調整区域は入りません', () => {
    for (const l of data.lands.filter((l) => l.quiz)) {
      expect(l.shape).not.toBe('袋地等');
      expect(l.zoning).not.toBe('市街化調整区域');
    }
  });

  it('相場（中央値・四分位・n）は、出題しない行も含めて計算しています', () => {
    // 出題しない行が属する群にも、相場が出ていることを確かめます。
    for (const l of data.lands.filter((l) => !l.quiz)) {
      expect(data.souba[`${l.cityCode}/${l.region}`]).toBeDefined();
    }
    const n = Object.values(data.souba).reduce((s, g) => s + g.n, 0);
    expect(n).toBeGreaterThan(data.excluded.quiz);
  });
});
