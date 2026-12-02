import type { LandData } from '../types';
import { C, H, W, label, wrap, countWrap, drawButton, roundRect, type Button } from './draw';
import { pickLineBox, TITLE_LINE_BOXES } from './layout';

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
// ★「個人制作のゲームです」とは書きません（2026-12-02 決定）。制作は作業と公開の主体を
//   示すにとどめ、著作権の帰属には触れません（職務著作に当たるかは未確認のためです）。
const FUYO =
  '制作：北野晶夫（個人として制作・公開しています）。特定の不動産の取引を勧誘するものではなく、重要事項説明や査定・投資判断に用いることはできません。';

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
  // ★出典・加工・免責・不勧誘の4文は、枠の中に収まっていなければなりません
  //   （画面の外に出ると、表示したことになりません）。
  //   ★行送りは固定にしないでください（2026-11-28）。1行に入る文字数は書体で変わり、
  //   9段落のいま、Yu Gothic UI では全23行ですが、Yu Gothic・Meiryo・Noto Sans JP・
  //   MS Gothic・sans-serif では全28行になります（2026-12-03 実測。
  //   `tests\layout.test.ts` の定数が正本です）。Hiragino Sans・Noto Sans CJK JP も
  //   広い側に入ると考えられます（★推測。この端末に無く、実機では確かめていません）。
  //   固定にしていたため、Windows 以外の端末で最後の不勧誘文が
  //   画面（高さ1280）の外に出て描かれていませんでした。
  //   いまは描く前に行数を数え、収まる行送りを `pickLineBox` で選んでいます。
  //   ★文章を足すときは、(1) `tests\layout.test.ts` の実測の定数を測り直し、(2) 検査が通ることを
  //   確かめ、(3) Yu Gothic UI を外した描画でも目で見てください。定数が古いままだと、
  //   検査は通るのに実機でははみ出す、という 2026-11-28 と同じ見落としが起きます。
  //   ★余裕は3行しかありません（いま28行。入るのは31行まで。これは**段落を増やさない**
  //   場合の限界で、段落を1つ足すと余白が1つ増えるため31行でも枠を超えます）。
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
    // ★「2,000㎡以上」は国土交通省の公表仕様ですが、原データの値 9999 がその機械表現で
    //   あることの対応づけは制作側の推論です。推測と事実を分けて書きます（2026-11-28）。
    `除外：原データ${e.raw.toLocaleString('ja-JP')}件のうち${e.total}件を除いています（面積の頭打ち${e.capArea}件、間口の頭打ち${e.capFrontage}件、総額1,000万円未満${e.lowPrice}件。うち5件は2つ以上に当たるため、重複を除いて${e.total}件）。相場を出せない群の${e.smallGroup}件も出題しません。`,
    `面積の頭打ちについて：原データの値は 9999 です。国土交通省は2,000㎡以上の大規模取引をまとめて「2,000㎡以上」と公表しており、この9999がその表現に当たるものと推測します（対応づけの明示は見つかっていません）。`,
    `商業地${e.shougyou}件と工業地${e.kogyo}件も出題しません。相場を出せる市区が少なく、1市区あたりの件数も少ないため、中央値との比が意味を持たないためです。`,
    `出題の選定：残る${e.target.toLocaleString('ja-JP')}件のうち、市区の中央値との比が70%未満・160%超の${e.offBand}件は出題しません。この帯の内側に残った袋地等・市街化調整区域の${e.jijou}件も出題しません。相場の中央値と四分位は、外した分を含む住宅地${e.target.toLocaleString('ja-JP')}件で出しています。`,
    SHUTTEN,
    KAKOU,
    MENSEKI,
    FUYO,
  ];
  // ★まず行数だけ数え、枠の下端（1256）より上に最後の行が来る行送りを選びます。
  const counts = lines.map((s) => countWrap(ctx, s, maxW, 19));
  const box = pickLineBox(counts, y, 1240, TITLE_LINE_BOXES);
  for (const s of lines) {
    const n = wrap(ctx, s, x, y, maxW, 19, C.sub, box.lineH);
    y += n * box.lineH + box.gap;
  }

  return { start, mute };
}
