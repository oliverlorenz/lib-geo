import type { Coordinates } from '../shared/index.js';

export type ElevationPoint = {
  coordinates: Coordinates;
  elevationMeters: number;
};

export type ElevationStats = {
  gainMeters: number;
  lossMeters: number;
  minElevationMeters: number;
  maxElevationMeters: number;
};

export type ElevationProfile = {
  points: ElevationPoint[];
  stats: ElevationStats;
};
