import type { LandData } from '../types';
import { C, H, W, label, wrap, drawButton, roundRect, type Button } from './draw';

export interface TitleView {
  readonly start: Button;
  readonly mute: Button;
}

/** 不動産情報ライブラリの利用条件として、一字一句そのまま載せる文です。 */
const SHUTTEN = '出典：国土交通省 不動産情報ライブラリ（https://www.reinfolib.mlit.go.jp/）';
const KAKOU =
  '本ゲームは同APIで取得した土地の取引価格情報から、一部を除外して収録し、市区・地域区分ごとの中央値を算出したものです。国土交通省が作成したものではありません。';
const MENSEKI =
  'このサービスは、国土交通省の不動産情報ライブラリのAPI機能を使用していますが、提供情報の最新性、正確性、完全性等が保証されたものではありません';
const FUYO =
  '個人制作のゲームです。特定の不動産の取引を勧誘するものではなく、重要事項説明や査定・投資判断に用いることはできません。';

export function drawTitle(
  ctx: CanvasRenderingContext2D,
  dateLabel: string,
  data: LandData,
  best: number | null,
  muted: boolean,
): TitleView {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  label(ctx, 'TOCHIKAN', W / 2, 180, 76, C.accent, 'center', '500');
  label(ctx, '土地の取引価格を当てる', W / 2, 230, 30, C.text, 'center');
  // ★試されるのは「事情を読む力」ではなく「その街の相場感」です（2026-11-16 実測。設計仕様書 2.1）。
  label(ctx, '試されるのは、その街の相場感です', W / 2, 272, 24, C.sub, 'center');

  label(ctx, '6問・各15秒　1プレイ 約90秒', W / 2, 310, 26, C.sub, 'center');
  label(ctx, `本日の問題　${dateLabel}`, W / 2, 356, 26, C.sub, 'center');
  label(
    ctx,
    best === null ? '自己ベスト　—' : `自己ベスト　${best} / 600 点`,
    W / 2,
    402,
    26,
    C.sub,
    'center',
  );

  const start: Button = { x: (W - 360) / 2, y: 450, w: 360, h: 92, label: 'はじめる' };
  drawButton(ctx, start);

  const mute: Button = { x: W - 150, y: 40, w: 110, h: 56, label: muted ? '音 切' : '音 入' };
  drawButton(ctx, mute);

  // ---- データについて ----
  const x = 50;
  const maxW = W - 100;
  // ★枠の高さは文章の量に合わせています。出典・免責・用途制限の3文は
  //   枠の中に収まっていなければなりません（画面の外に出ると表示したことになりません）。
  //   文章を足すときは必ず実機の描画で収まりを確かめてください（2026-11-28 にはみ出しを修正）。
  let y = 596;
  ctx.fillStyle = C.card;
  roundRect(ctx, 36, 556, W - 72, 700, 14);
  ctx.fill();

  label(ctx, 'データについて', x, y, 24, C.accent, 'left', '500');
  y += 40;

  const e = data.excluded;
  const lines = [
    `収録：2026年 第1・第2四半期の土地（宅地）の取引価格情報 ${e.target.toLocaleString('ja-JP')}件。うち出題は ${e.quiz.toLocaleString('ja-JP')}件・${e.quizCities}市区です（取得日 ${data.asof}）。`,
    // ★件数の内訳は足し算が合いません（2つ以上の条件に当たるものがあるため）。そのことを明記します。
    `除外：原データ${e.raw.toLocaleString('ja-JP')}件のうち${e.total}件を除いています（面積の頭打ち「2,000㎡以上」${e.capArea}件、間口の頭打ち${e.capFrontage}件、総額1,000万円未満${e.lowPrice}件。うち5件は2つ以上に当たるため、重複を除いて${e.total}件）。相場を出せない群の${e.smallGroup}件も出題しません。`,
    `商業地${e.shougyou}件と工業地${e.kogyo}件も出題しません。相場を出せる市区が少なく、1市区あたりの件数も少ないため、中央値との比が意味を持たないためです。`,
    `出題の選定：残る${e.target.toLocaleString('ja-JP')}件のうち、市区の中央値との比が70%未満・160%超の${e.offBand}件は出題しません。この帯の内側に残った袋地等・市街化調整区域の${e.jijou}件も出題しません。相場の中央値と四分位は、外した分を含む${e.target.toLocaleString('ja-JP')}件で出しています。`,
    SHUTTEN,
    KAKOU,
    MENSEKI,
    FUYO,
  ];
  for (const s of lines) {
    const n = wrap(ctx, s, x, y, maxW, 19, C.sub, 27);
    y += n * 27 + 14;
  }

  return { start, mute };
}
