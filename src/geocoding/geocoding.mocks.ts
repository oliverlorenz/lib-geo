import { mock } from 'vitest-mock-extended';
import type { GeocodingService } from './geocoding.service.js';
import type { Coordinates, GeocodingResult } from './geocoding.types.js';

export const mockGeocodingService = mock<GeocodingService>();

export const mockCoordinates: Coordinates = {
  latitude: 52.520008,
  longitude: 13.404954,
};

export const mockGeocodingResult: GeocodingResult = {
  formattedAddress: 'Berlin, Germany',
  coordinates: { latitude: 52.520008, longitude: 13.404954 },
};
