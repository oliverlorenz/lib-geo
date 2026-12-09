import { mock } from 'vitest-mock-extended';
import type { GeocodingService } from './geocoding.service';
import type { Coordinates, GeocodingResult } from './geocoding.types';

export const mockGeocodingService = mock<GeocodingService>();

export const mockCoordinates: Coordinates = {
  latitude: 52.520008,
  longitude: 13.404954,
};

export const mockGeocodingResult: GeocodingResult = {
  formattedAddress: 'Berlin, Germany',
  coordinates: { latitude: 52.520008, longitude: 13.404954 },
};
