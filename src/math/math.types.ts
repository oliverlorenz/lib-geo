import type { Coordinates } from '../shared/index.js';

export type BoundingBox = {
  north: number;
  south: number;
  east: number;
  west: number;
};

export type DmsCoordinate = {
  degrees: number;
  minutes: number;
  seconds: number;
  direction: 'N' | 'S' | 'E' | 'W';
};

export type SunTimes = {
  sunrise: Date;
  sunset: Date;
};

export type UtmCoordinate = {
  easting: number;
  northing: number;
  zone: number;
  band: string;
};

export type HikingSegment = {
  distanceMeters: number;
  slopePercent: number;
};

export type Polygon = Coordinates[];
