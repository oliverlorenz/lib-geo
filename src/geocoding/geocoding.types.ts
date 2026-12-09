import type { Coordinates } from '../shared/index.js';

export type { Coordinates };

export type GeocodingResult = {
  formattedAddress: string;
  coordinates: Coordinates;
};
