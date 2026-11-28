import type { LandData } from '../types';
import json from './land.json';

/** 生成済みの land.json を型づけして返します。実行時に外部へ通信しません。 */
export function loadLandData(): LandData {
  return json as unknown as LandData;
}
