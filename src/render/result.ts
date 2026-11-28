import type { Land, Souba } from '../types';
import type { GameState } from '../game/state';
import { totalScore } from '../game/state';
import { errorRate } from '../quiz/score';
import { soubaRatio } from '../quiz/souba';
import { C, H, W, label, wrap, drawButton, roundRect, yen, unitYen, type Button } from './draw';

export interface JudgeView {
  readonly next: Button;
}

/**
 * 1問ごとの判定です。
 * ★要因の解説（「不整形が効いています」等）は出しません。制作側が因果を断定することになるためです。
 *   数字だけを示し、読み取りはプレイヤーに委ねます。
 */
export function drawJudge(
  ctx: CanvasRenderingContext2D,
  land: Land,
  answer: number | null,
  score: number,
  souba: Souba | undefined,
  isLast: boolean,
): JudgeView {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  label(ctx, `${land.pref} ${land.city} ${land.district}`, W / 2, 110, 28, C.sub, 'center');
  label(ctx, `${land.area} ㎡ ・ ${land.region}`, W / 2, 152, 24, C.sub, 'center');

  ctx.fillStyle = C.card;
  roundRect(ctx, 36, 200, W - 72, 300, 14);
  ctx.fill();

  label(ctx, '実際の取引価格', W / 2, 260, 24, C.sub, 'center');
  label(ctx, yen(land.price), W / 2, 340, 66, C.accent, 'center', '500');
  label(ctx, unitYen(land.unitPrice), W / 2, 392, 26, C.sub, 'center');

  if (answer === null) {
    label(ctx, '時間切れ　0 点', W / 2, 460, 30, C.bad, 'center', '500');
  } else {
    const e = Math.round(errorRate(answer, land.price) * 1000) / 10;
    const col = score >= 100 ? C.accent : score > 0 ? C.warn : C.bad;
    label(
      ctx,
      `あなたの回答 ${yen(answer)}　誤差 ${e.toFixed(1)}%　${score} 点`,
      W / 2,
      460,
      27,
      col,
      'center',
      '500',
    );
  }

  // ---- 相場との比較 ----
  ctx.fillStyle = C.card;
  roundRect(ctx, 36, 540, W - 72, 300, 14);
  ctx.fill();

  label(ctx, 'その街の相場と比べると', 60, 592, 24, C.accent, 'left', '500');

  if (souba === undefined) {
    wrap(ctx, '件数が足りないため、この群の相場は表示しません。', 60, 644, W - 120, 23, C.sub, 32);
  } else {
    const ratio = soubaRatio(land.unitPrice, souba.median);
    const n1 = wrap(
      ctx,
      `${land.city}の${land.region}の㎡単価は、中央値 ${unitYen(souba.median)}（n=${souba.n}件）です。`,
      60,
      644,
      W - 120,
      23,
      C.sub,
      32,
    );
    const y2 = 644 + n1 * 32 + 6;
    wrap(
      ctx,
      `半分は ${unitYen(souba.q1)} 〜 ${unitYen(souba.q3)} に入ります。`,
      60,
      y2,
      W - 120,
      23,
      C.sub,
      32,
    );
    const col = ratio >= 110 ? C.warn : ratio <= 90 ? C.bad : C.text;
    label(ctx, `この取引は中央値の ${ratio} %`, 60, y2 + 76, 38, col, 'left', '500');
  }

  const next: Button = {
    x: (W - 360) / 2,
    y: 900,
    w: 360,
    h: 88,
    label: isLast ? '結果を見る' : '次の問題へ',
  };
  drawButton(ctx, next);

  return { next };
}

export interface ResultView {
  readonly again: Button;
  readonly copy: Button;
}

/** 6問を終えたあとの結果画面です。 */
export function drawResult(
  ctx: CanvasRenderingContext2D,
  s: GameState,
  best: number | null,
  copied: boolean,
): ResultView {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  const total = totalScore(s);
  const errs = s.answers.map((a, i) => {
    const q = s.questions[i];
    if (!q || a.answer === null) return null;
    return errorRate(a.answer, q.price);
  });
  const valid = errs.filter((e): e is number => e !== null);
  const avg = valid.length === 0 ? null : valid.reduce((x, y) => x + y, 0) / valid.length;

  label(ctx, '結果', W / 2, 110, 32, C.sub, 'center');
  label(ctx, `${total} / 600 点`, W / 2, 200, 70, C.accent, 'center', '500');
  label(
    ctx,
    avg === null ? '平均誤差率 —' : `平均誤差率 ${(avg * 100).toFixed(1)}%`,
    W / 2,
    252,
    26,
    C.sub,
    'center',
  );
  label(
    ctx,
    best === null ? '自己ベスト —' : `自己ベスト ${Math.max(best, total)} 点`,
    W / 2,
    294,
    24,
    C.sub,
    'center',
  );

  // ---- 6問の一覧 ----
  ctx.fillStyle = C.card;
  roundRect(ctx, 36, 330, W - 72, 560, 14);
  ctx.fill();

  const rowH = 86;
  for (let i = 0; i < s.questions.length; i++) {
    const q = s.questions[i]!;
    const a = s.answers[i];
    const y = 386 + i * rowH;
    label(ctx, `${i + 1}`, 64, y + 6, 24, C.sub, 'left', '500');
    label(ctx, `${q.city} ${q.district}`, 100, y, 23, C.text);
    label(ctx, `${q.area} ㎡`, 100, y + 28, 19, C.sub);
    label(ctx, `正解 ${yen(q.price)}`, W - 64, y, 22, C.accent, 'right');
    const mine = !a || a.answer === null ? '時間切れ' : `回答 ${yen(a.answer)}`;
    label(ctx, `${mine}　${a ? a.score : 0} 点`, W - 64, y + 28, 19, C.sub, 'right');
    if (i < s.questions.length - 1) {
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(64, y + 52);
      ctx.lineTo(W - 64, y + 52);
      ctx.stroke();
    }
  }

  const copy: Button = {
    x: (W - 360) / 2,
    y: 930,
    w: 360,
    h: 84,
    label: copied ? 'コピーしました' : '結果をコピー',
  };
  drawButton(ctx, copy);
  const again: Button = { x: (W - 360) / 2, y: 1040, w: 360, h: 84, label: 'タイトルへ' };
  drawButton(ctx, again);

  label(
    ctx,
    '出典：国土交通省 不動産情報ライブラリ',
    W / 2,
    1180,
    19,
    C.sub,
    'center',
  );
  label(ctx, '重要事項説明や査定・投資判断に用いることはできません', W / 2, 1210, 19, C.sub, 'center');

  return { again, copy };
}
