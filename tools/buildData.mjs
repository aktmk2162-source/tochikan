// 原データ（不動産情報ライブラリ XIT001 の取得結果）から、ゲームが使う land.json を作ります。
// 出典：国土交通省 不動産情報ライブラリ（https://www.reinfolib.mlit.go.jp/）
// ★APIキーは一切含めません。原データの取得は別工程です。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const SRC = join(root, 'data-src', 'reinfolib_land_2026H1_20261115.json');
const DEST = join(root, 'src', 'data', 'land.json');
const ASOF = '2026-11-15';

const num = (s) => {
  const v = Number(String(s ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(v) && v > 0 ? v : null;
};

const raw = JSON.parse(readFileSync(SRC, 'utf8'));

// ---- 除外（設計仕様書 4.2）----
const isCapArea = (r) => (num(r.Area) ?? 0) >= 9999;
const isCapFrontage = (r) => (num(r.Frontage) ?? 0) >= 9999;
const isLowPrice = (r) => (num(r.TradePrice) ?? 0) < 10000000;
const capArea = raw.filter(isCapArea).length;
const capFrontage = raw.filter(isCapFrontage).length;
const lowPrice = raw.filter(isLowPrice).length;
const kept = raw.filter((r) => !isCapArea(r) && !isCapFrontage(r) && !isLowPrice(r));
const total = raw.length - kept.length;

// ---- 相場（設計仕様書 4.3）市区×地域区分の㎡単価の中央値と四分位 ----
const quantile = (sorted, p) => {
  const i = (sorted.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
};
const groups = new Map();
for (const r of kept) {
  const key = `${r.MunicipalityCode}/${r.Region}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(num(r.UnitPrice) ?? 0);
}
const souba = {};
for (const [key, arr] of groups) {
  if (arr.length < 5) continue;
  const s = [...arr].sort((x, y) => x - y);
  souba[key] = {
    key,
    median: Math.round(quantile(s, 0.5)),
    q1: Math.round(quantile(s, 0.25)),
    q3: Math.round(quantile(s, 0.75)),
    n: s.length,
  };
}

// ---- 出題候補と出題対象 ----
// ★出題は住宅地だけにします。商業地は相場を出せるのが11市区しかなく、1群あたりの件数の
//   中央値が7件と小さいため、中央値との比が意味を持ちません（実測で最大667%）。
//   都心の商業地はそもそも群に入っていません。工業地も同じ理由です。
const candidate = kept.filter((r) => souba[`${r.MunicipalityCode}/${r.Region}`]);
const smallGroup = kept.length - candidate.length;
const shougyou = candidate.filter((r) => r.Region === '商業地').length;
const kogyo = candidate.filter((r) => r.Region !== '住宅地' && r.Region !== '商業地').length;
const target = candidate.filter((r) => r.Region === '住宅地');

const lands = target.map((r, i) => ({
  id: i,
  pref: r.Prefecture,
  city: r.Municipality,
  cityCode: r.MunicipalityCode,
  district: r.DistrictName,
  region: r.Region,
  area: num(r.Area),
  shape: r.LandShape ?? '',
  frontage: num(r.Frontage),
  roadType: r.Classification ?? '',
  breadth: num(r.Breadth),
  direction: r.Direction ?? '',
  zoning: r.CityPlanning ?? '',
  coverage: num(r.CoverageRatio),
  far: num(r.FloorAreaRatio),
  purpose: r.Purpose ?? '',
  remarks: r.Remarks ?? '',
  period: r.Period ?? '',
  price: num(r.TradePrice),
  unitPrice: num(r.UnitPrice),
}));


// ---- 出題の選定（設計仕様書 4.4）----
// ★行は消しません。出題するかどうかを quiz の印で持ちます。相場（中央値・四分位・n）は
//   出題対象のすべてで計算したままです。選定は「出題に使うか」だけを決めます。
//   ねらいは「市区の相場を知っている人が、納得のいく正解にたどり着ける出題」にすることです。
//   ① 市区×住宅地の中央値との比が 70%未満または160%超の取引は出題しません。収録している
//      14項目からは説明のつかない開きで、相場を知っていても当てられないためです。比が70%の
//      取引に相場どおり答えると18点、160%の取引では31点にしかなりません。
//   ② 袋地等と市街化調整区域は出題しません。①を通ったものだけを見ると、袋地等は中央値の
//      100%、市街化調整区域は103%と相場並みで、事情を読んで安く見積もる人ほど外すためです。
//      （①をかける前の全件では、袋地等69%・市街化調整区域63%です。実測 2026-11-16）
const BAND_LOW = 0.7;
const BAND_HIGH = 1.6;
const ratioOf = (l) => l.unitPrice / souba[`${l.cityCode}/${l.region}`].median;
let offBand = 0;
let jijou = 0;
for (const l of lands) {
  const r = ratioOf(l);
  if (r < BAND_LOW || r > BAND_HIGH) {
    l.quiz = false;
    offBand += 1;
  } else if (l.shape === '袋地等' || l.zoning === '市街化調整区域') {
    l.quiz = false;
    jijou += 1;
  } else {
    l.quiz = true;
  }
}
const quizRows = lands.filter((l) => l.quiz);
const quizCities = new Set(quizRows.map((l) => l.cityCode));

const cities = new Set(lands.map((l) => l.cityCode));

const out = {
  asof: ASOF,
  lands,
  souba,
  excluded: {
    raw: raw.length,
    capArea,
    capFrontage,
    lowPrice,
    total,
    remain: kept.length,
    smallGroup,
    candidate: candidate.length,
    shougyou,
    kogyo,
    target: target.length,
    cities: cities.size,
    offBand,
    jijou,
    quiz: quizRows.length,
    quizCities: quizCities.size,
  },
};

mkdirSync(dirname(DEST), { recursive: true });
writeFileSync(DEST, JSON.stringify(out), 'utf8');
console.log(
  `OK: ${DEST}\n` +
    `  原データ ${raw.length} / 除外 ${total}（面積 ${capArea}・間口 ${capFrontage}・低価格 ${lowPrice}）\n` +
    `  残り ${kept.length} / 相場を出せない ${smallGroup} / 出題候補 ${candidate.length}\n` +
    `  うち商業地 ${shougyou}・工業地等 ${kogyo} を外し、出題対象 ${target.length}件（${cities.size}市区）\n` +
    `  相場の群 ${Object.keys(souba).length}
` +
    `  出題の選定：帯の外 ${offBand}・袋地等/調整区域 ${jijou} を外し、出題 ${quizRows.length}件（${quizCities.size}市区）`,
);
