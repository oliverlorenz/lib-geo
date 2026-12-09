import type { Coordinates } from '../shared/index.js';

export type PlaceResult = {
  id: string;
  name: string;
  formattedAddress: string;
  coordinates: Coordinates;
  types: string[];
  rating: number | undefined;
  userRatingCount: number | undefined;
};

export type NearbySearchOptions = {
  types?: string[];
  maxResults?: number;
  rankBy?: 'DISTANCE' | 'POPULARITY';
};
