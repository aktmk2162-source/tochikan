import type { Land, LandData } from '../types';
import { makeRng } from './rng';

/** Fisher-Yates です。与えた乱数が同じなら、並び替えの結果も同じです。 */
function shuffled<T>(src: readonly T[], rng: () => number): T[] {
  const a = [...src];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i]!;
    a[i] = a[j]!;
    a[j] = t;
  }
  return a;
}

/**
 * 日替わりの6問を選びます。
 * ・同じ市区は1プレイ内に2問までとします
 * ・同じ種なら常に同じ6問になります
 * ★地域区分での振り分けはしません。収録が住宅地だけだからです（商業地と工業地は、
 *   相場を出せる群が少なく、中央値との比が意味を持たないため出題から外しています）。
 * ★quiz の印がある行だけから引きます。印の付け方は tools/buildData.mjs にあります。
 *   相場を知っている人が納得のいく正解にたどり着ける出題だけを残すためです。
 */
export function selectDaily(data: LandData, seed: number): readonly Land[] {
  const rng = makeRng(seed);
  const picked: Land[] = [];
  const cityCount = new Map<string, number>();

  for (const l of shuffled(data.lands.filter((l) => l.quiz), rng)) {
    if (picked.length >= 6) break;
    if ((cityCount.get(l.cityCode) ?? 0) >= 2) continue;
    picked.push(l);
    cityCount.set(l.cityCode, (cityCount.get(l.cityCode) ?? 0) + 1);
  }
  return picked;
}
