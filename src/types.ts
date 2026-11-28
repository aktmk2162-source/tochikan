/** 地域区分です。原データの Region をそのまま使います。 */
export type Region = '住宅地' | '商業地' | '工業地' | '宅地見込地';

/** 出題する取引1件です。価格の2項目は正解で、出題中は表示しません。 */
export interface Land {
  readonly id: number;
  readonly pref: string;
  readonly city: string;
  readonly cityCode: string;
  readonly district: string;
  readonly region: Region;
  readonly area: number;
  readonly shape: string;
  readonly frontage: number | null;
  readonly roadType: string;
  readonly breadth: number | null;
  readonly direction: string;
  readonly zoning: string;
  readonly coverage: number | null;
  readonly far: number | null;
  readonly purpose: string;
  readonly remarks: string;
  readonly period: string;
  readonly price: number;
  readonly unitPrice: number;
  /** 出題に使うかどうかの印です。false の行も相場の計算には入っています。 */
  readonly quiz: boolean;
}

/** 市区×地域区分ごとの㎡単価の中央値です。 */
export interface Souba {
  readonly key: string;
  readonly median: number;
  readonly q1: number;
  readonly q3: number;
  readonly n: number;
}

/** 除外の内訳です。画面の「データについて」に出します。 */
export interface Excluded {
  readonly raw: number;
  readonly capArea: number;
  readonly capFrontage: number;
  readonly lowPrice: number;
  readonly total: number;
  readonly remain: number;
  readonly smallGroup: number;
  readonly candidate: number;
  readonly shougyou: number;
  readonly kogyo: number;
  readonly target: number;
  readonly cities: number;
  /** 相場との比が帯（70〜160%）の外で、出題しない件数です。 */
  readonly offBand: number;
  /** 袋地等・市街化調整区域で、出題しない件数です。 */
  readonly jijou: number;
  /** 実際に出題する件数と、その市区の数です。 */
  readonly quiz: number;
  readonly quizCities: number;
}

export interface LandData {
  readonly asof: string;
  readonly lands: readonly Land[];
  readonly souba: Readonly<Record<string, Souba>>;
  readonly excluded: Excluded;
}
