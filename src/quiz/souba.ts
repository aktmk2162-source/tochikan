/**
 * 相場比です。その取引の㎡単価が、群の中央値の何％かを整数で返します。
 * 群の中央値が取れないときは0を返し、呼び出し側が表示しない判断をします。
 *
 * ★掛け算を先に行います。割ってから100倍すると、たとえば 1,005,000 ÷ 1,000,000 × 100 が
 *   浮動小数点の誤差で 100.49999… になり、四捨五入で100%へ落ちてしまいます。
 */
export function soubaRatio(unitPrice: number, median: number): number {
  if (median <= 0) return 0;
  return Math.round((unitPrice * 100) / median);
}
