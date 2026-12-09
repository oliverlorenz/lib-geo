import type { Coordinates } from '../shared/index.js';

export type IsochroneProfile =
  | 'driving-car'
  | 'driving-hgv'
  | 'cycling-regular'
  | 'cycling-road'
  | 'cycling-mountain'
  | 'cycling-electric'
  | 'foot-walking'
  | 'foot-hiking'
  | 'wheelchair';

export type IsochroneRangeType = 'time' | 'distance';

export type IsochroneResult = {
  rangeValue: number;
  center: Coordinates;
  polygon: Coordinates[];
};

export type IsochroneOptions = {
  rangeType?: IsochroneRangeType;
};
