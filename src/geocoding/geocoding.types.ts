import type { Coordinates } from '../shared/index';

export type { Coordinates };

export type GeocodingResult = {
  formattedAddress: string;
  coordinates: Coordinates;
};
