import { describe, expect, it } from 'vitest';
import { GeocodingMapper } from './geocoding.mapper.js';

const rawEntry = {
  formatted_address: 'Berlin, Germany',
  geometry: { location: { lat: 52.52, lng: 13.405 } },
};

describe('GeocodingMapper', () => {
  describe('fromApiResponse', () => {
    it('returns GeocodingResult for first result in response', () => {
      const result = GeocodingMapper.fromApiResponse({
        status: 'OK',
        results: [rawEntry],
      });

      expect(result).toEqual({
        formattedAddress: 'Berlin, Germany',
        coordinates: { latitude: 52.52, longitude: 13.405 },
      });
    });

    it('returns undefined when results array is empty', () => {
      const result = GeocodingMapper.fromApiResponse({
        status: 'ZERO_RESULTS',
        results: [],
      });

      expect(result).toBeUndefined();
    });

    it('maps lat/lng to latitude/longitude', () => {
      const result = GeocodingMapper.fromApiResponse({
        status: 'OK',
        results: [
          {
            formatted_address: 'Hamburg, Germany',
            geometry: { location: { lat: 53.5511, lng: 9.9937 } },
          },
        ],
      });

      expect(result?.coordinates).toEqual({ latitude: 53.5511, longitude: 9.9937 });
    });
  });
});
