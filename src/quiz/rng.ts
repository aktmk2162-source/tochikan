/**
 * JST（UTC+9）の年月日から種を作ります。
 * 日本で日付が変わった時点で出題が入れ替わるようにするためです。
 */
export function seedFromDate(d: Date): number {
  const jst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  const y = jst.getUTCFullYear();
  const m = jst.getUTCMonth() + 1;
  const day = jst.getUTCDate();
  return y * 10000 + m * 100 + day;
}

/**
 * mulberry32 です。種が同じなら常に同じ並びを返します。
 * 外部ライブラリを使わないため、短く枯れたものを選んでいます。
 */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
