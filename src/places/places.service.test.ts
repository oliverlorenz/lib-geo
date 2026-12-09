import { beforeEach, describe, expect, it } from 'vitest';
import { mock } from 'vitest-mock-extended';
import type { MockProxy } from 'vitest-mock-extended';
import type { AxiosInstance } from 'axios';
import { PlacesService } from './places.service.js';
import type { Coordinates } from '../shared/index.js';

const berlin: Coordinates = { latitude: 52.52, longitude: 13.405 };

const rawPlace = (overrides?: object) => ({
  id: 'ChIJ_place123',
  displayName: { text: 'REWE' },
  formattedAddress: 'Musterstraße 1, 10115 Berlin',
  location: { latitude: 52.52, longitude: 13.405 },
  types: ['supermarket'],
  rating: 4.2,
  userRatingCount: 150,
  ...overrides,
});

describe('PlacesService', () => {
  let service: PlacesService;
  let mockAxios: MockProxy<AxiosInstance>;

  beforeEach(() => {
    mockAxios = mock<AxiosInstance>();
    service = new PlacesService(mockAxios, 'test-api-key');
  });

  describe('searchNearby', () => {
    it('returns mapped places for a valid response', async () => {
      mockAxios.post.mockResolvedValue({ data: { places: [rawPlace()] } });

      const result = await service.searchNearby(berlin, 500);

      expect(result).toHaveLength(1);
      expect(result?.[0]?.name).toBe('REWE');
    });

    it('returns undefined when API returns no places', async () => {
      mockAxios.post.mockResolvedValue({ data: {} });

      const result = await service.searchNearby(berlin, 500);

      expect(result).toBeUndefined();
    });

    it('sends correct request body with default options', async () => {
      mockAxios.post.mockResolvedValue({ data: { places: [rawPlace()] } });

      await service.searchNearby(berlin, 500);

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/v1/places:searchNearby',
        {
          locationRestriction: {
            circle: { center: { latitude: 52.52, longitude: 13.405 }, radius: 500 },
          },
          rankPreference: 'DISTANCE',
        },
        expect.objectContaining({
          headers: expect.objectContaining({ 'X-Goog-Api-Key': 'test-api-key' }),
        }),
      );
    });

    it('includes includedTypes when types option is provided', async () => {
      mockAxios.post.mockResolvedValue({ data: { places: [rawPlace()] } });

      await service.searchNearby(berlin, 500, { types: ['supermarket'] });

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/v1/places:searchNearby',
        expect.objectContaining({ includedTypes: ['supermarket'] }),
        expect.anything(),
      );
    });

    it('includes maxResultCount when maxResults option is provided', async () => {
      mockAxios.post.mockResolvedValue({ data: { places: [rawPlace()] } });

      await service.searchNearby(berlin, 500, { maxResults: 5 });

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/v1/places:searchNearby',
        expect.objectContaining({ maxResultCount: 5 }),
        expect.anything(),
      );
    });

    it('uses POPULARITY rankPreference when specified', async () => {
      mockAxios.post.mockResolvedValue({ data: { places: [rawPlace()] } });

      await service.searchNearby(berlin, 500, { rankBy: 'POPULARITY' });

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/v1/places:searchNearby',
        expect.objectContaining({ rankPreference: 'POPULARITY' }),
        expect.anything(),
      );
    });

    it('sends X-Goog-FieldMask header', async () => {
      mockAxios.post.mockResolvedValue({ data: { places: [rawPlace()] } });

      await service.searchNearby(berlin, 500);

      expect(mockAxios.post).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          headers: expect.objectContaining({
            'X-Goog-FieldMask': expect.stringContaining('places.displayName'),
          }),
        }),
      );
    });
  });

  describe('searchNearbyOrFail', () => {
    it('returns places when API responds', async () => {
      mockAxios.post.mockResolvedValue({ data: { places: [rawPlace()] } });

      const result = await service.searchNearbyOrFail(berlin, 500);

      expect(result).toHaveLength(1);
    });

    it('throws when API returns no places', async () => {
      mockAxios.post.mockResolvedValue({ data: {} });

      await expect(service.searchNearbyOrFail(berlin, 500)).rejects.toThrow('No places found');
    });
  });

  describe('createInstance', () => {
    it('creates a PlacesService with its own axios instance', () => {
      expect(PlacesService.createInstance('test-api-key')).toBeInstanceOf(PlacesService);
    });
  });
});
