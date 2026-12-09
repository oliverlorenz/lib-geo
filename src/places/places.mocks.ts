import { mock } from 'vitest-mock-extended';
import type { PlacesService } from './places.service.js';
import type { PlaceResult } from './places.types.js';

export const mockPlacesService = mock<PlacesService>();

export const mockPlaceResult: PlaceResult = {
  id: 'ChIJ_place123',
  name: 'REWE',
  formattedAddress: 'Musterstraße 1, 10115 Berlin',
  coordinates: { latitude: 52.52, longitude: 13.405 },
  types: ['supermarket', 'food'],
  rating: 4.2,
  userRatingCount: 150,
};
