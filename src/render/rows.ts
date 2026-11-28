import type { Land } from '../types';

export interface CardRow {
  readonly label: string;
  readonly value: string;
}

const EMPTY = '—';

const text = (s: string): string => (s.trim() === '' ? EMPTY : s);
const unit = (v: number | null, u: string, digits = 0): string =>
  v === null ? EMPTY : `${v.toFixed(digits)} ${u}`;

/**
 * 出題カードの14行を作ります。
 * ★価格に関わる3項目（総額・坪単価・㎡単価）はここに入れません。出題中に答えが見えてしまうためです。
 * ★空欄は「—」にして行自体は残します。欠損があることもデータの事実だからです。
 * ★行の重みづけはしません。どの項目が効くかを制作側が選ぶと、それ自体が加工になるためです。
 */
export function cardRows(l: Land): readonly CardRow[] {
  return [
    { label: '所在', value: `${l.pref} ${l.city} ${l.district}` },
    { label: '地域', value: text(l.region) },
    { label: '面積', value: unit(l.area, '㎡') },
    { label: '土地の形', value: text(l.shape) },
    { label: '間口', value: unit(l.frontage, 'm', 1) },
    { label: '前面道路', value: text(l.roadType) },
    { label: '幅員', value: unit(l.breadth, 'm', 1) },
    { label: '方位', value: text(l.direction) },
    { label: '用途地域', value: text(l.zoning) },
    { label: '建ぺい率', value: unit(l.coverage, '%') },
    { label: '容積率', value: unit(l.far, '%') },
    { label: '利用目的', value: text(l.purpose) },
    { label: '取引の事情', value: text(l.remarks) },
    { label: '取引時期', value: text(l.period) },
  ];
}
