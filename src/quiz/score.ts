/** 誤差率です。正解に対する差の割合を返します。 */
export function errorRate(answer: number, correct: number): number {
  if (correct <= 0) return 1;
  return Math.abs(answer - correct) / correct;
}

/**
 * 1問あたりの点です。
 * 誤差10%以内で100点、50%以上で0点、その間は線形です。
 * 満点の幅を10%としたのは、正解の価格が有効2桁以内に丸められているためです。
 * answer が null のときは時間切れで、0点とします。
 */
export function scoreOf(answer: number | null, correct: number): number {
  if (answer === null) return 0;
  const e = errorRate(answer, correct);
  if (e <= 0.1) return 100;
  if (e >= 0.5) return 0;
  return Math.round((100 * (0.5 - e)) / 0.4);
}
