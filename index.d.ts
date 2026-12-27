export declare const packed: string;
export type Position = readonly [longitude: number, latitude: number];
export interface RailSection {
  operator: string;
  line: string;
  coordinates: readonly Position[];
}
/** 初回に展開した配列を共有します。読み取り専用として扱ってください。 */
export declare function railSections(): readonly RailSection[];
