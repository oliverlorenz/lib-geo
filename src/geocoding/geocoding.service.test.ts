import { beforeEach, describe, expect, it } from 'vitest';
import { mock } from 'vitest-mock-extended';
import type { MockProxy } from 'vitest-mock-extended';
import type { AxiosInstance } from 'axios';
import { GeocodingService } from './geocoding.service.js';
import type { Coordinates } from './geocoding.types.js';

const rawEntry = {
  formatted_address: 'Berlin, Germany',
  geometry: { location: { lat: 52.52, lng: 13.405 } },
};

const coordinates: Coordinates = { latitude: 52.52, longitude: 13.405 };

describe('GeocodingService', () => {
  let geocodingService: GeocodingService;
  let mockAxios: MockProxy<AxiosInstance>;

  beforeEach(() => {
    mockAxios = mock<AxiosInstance>();
    geocodingService = new GeocodingService(mockAxios, 'test-api-key');
  });

  describe('geocode', () => {
    it('returns GeocodingResult when API returns results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawEntry] } });

      const result = await geocodingService.geocode('Berlin, Germany');

      expect(result).toEqual({
        formattedAddress: 'Berlin, Germany',
        coordinates: { latitude: 52.52, longitude: 13.405 },
      });
    });

    it('returns undefined when API returns empty results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'ZERO_RESULTS', results: [] } });

      const result = await geocodingService.geocode('Nowhere Land');

      expect(result).toBeUndefined();
    });

    it('sends request with address and api key as query params', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawEntry] } });

      await geocodingService.geocode('Berlin, Germany');

      expect(mockAxios.get).toHaveBeenCalledWith('/maps/api/geocode/json', {
        params: { address: 'Berlin, Germany', key: 'test-api-key' },
      });
    });
  });

  describe('geocodeOrFail', () => {
    it('returns GeocodingResult when API returns results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawEntry] } });

      const result = await geocodingService.geocodeOrFail('Berlin, Germany');

      expect(result).toEqual({
        formattedAddress: 'Berlin, Germany',
        coordinates: { latitude: 52.52, longitude: 13.405 },
      });
    });

    it('throws when API returns empty results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'ZERO_RESULTS', results: [] } });

      await expect(geocodingService.geocodeOrFail('Nowhere Land')).rejects.toThrow(
        'Failed to geocode address: no result returned for "Nowhere Land"',
      );
    });
  });

  describe('reverseGeocode', () => {
    it('returns GeocodingResult when API returns results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawEntry] } });

      const result = await geocodingService.reverseGeocode(coordinates);

      expect(result).toEqual({
        formattedAddress: 'Berlin, Germany',
        coordinates: { latitude: 52.52, longitude: 13.405 },
      });
    });

    it('returns undefined when API returns empty results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'ZERO_RESULTS', results: [] } });

      const result = await geocodingService.reverseGeocode(coordinates);

      expect(result).toBeUndefined();
    });

    it('sends request with latlng string and api key as query params', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawEntry] } });

      await geocodingService.reverseGeocode({ latitude: 52.52, longitude: 13.405 });

      expect(mockAxios.get).toHaveBeenCalledWith('/maps/api/geocode/json', {
        params: { latlng: '52.52,13.405', key: 'test-api-key' },
      });
    });
  });

  describe('reverseGeocodeOrFail', () => {
    it('returns GeocodingResult when API returns results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawEntry] } });

      const result = await geocodingService.reverseGeocodeOrFail(coordinates);

      expect(result).toEqual({
        formattedAddress: 'Berlin, Germany',
        coordinates: { latitude: 52.52, longitude: 13.405 },
      });
    });

    it('throws when API returns empty results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'ZERO_RESULTS', results: [] } });

      await expect(geocodingService.reverseGeocodeOrFail(coordinates)).rejects.toThrow(
        'Failed to reverse geocode coordinates: no result returned for 52.52,13.405',
      );
    });
  });

  describe('API error status', () => {
    it('geocode throws with status and error message when API denies the request', async () => {
      mockAxios.get.mockResolvedValue({
        data: {
          status: 'REQUEST_DENIED',
          error_message: 'The provided API key is invalid.',
          results: [],
        },
      });

      await expect(geocodingService.geocode('Berlin')).rejects.toThrow(
        'Google Geocoding API returned status REQUEST_DENIED: The provided API key is invalid.',
      );
    });

    it('reverseGeocode throws when API reports OVER_QUERY_LIMIT', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OVER_QUERY_LIMIT', results: [] } });

      await expect(
        geocodingService.reverseGeocode({ latitude: 52.52, longitude: 13.405 }),
      ).rejects.toThrow('Google Geocoding API returned status OVER_QUERY_LIMIT');
    });
  });

  describe('createInstance', () => {
    it('creates a GeocodingService with its own axios instance', () => {
      expect(GeocodingService.createInstance('test-api-key')).toBeInstanceOf(GeocodingService);
    });
  });
});
