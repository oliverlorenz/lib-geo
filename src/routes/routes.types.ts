import type { Coordinates } from '../shared/index.js';

export type { Coordinates };

export type AddressLocation = {
  address: string;
};

export type CoordinatesLocation = {
  coordinates: Coordinates;
};

export type Location = AddressLocation | CoordinatesLocation;

export type TravelMode = 'DRIVE' | 'BICYCLE' | 'WALK' | 'TWO_WHEELER' | 'TRANSIT';

export type RouteResult = {
  distanceMeters: number;
  durationSeconds: number;
};
