import { describe, expect, it } from 'vitest';
import { RoutesMapper } from './routes.mapper.js';

describe('RoutesMapper', () => {
  describe('fromApiResponse', () => {
    it('returns RouteResult for first route in response', () => {
      const result = RoutesMapper.fromApiResponse({
        routes: [{ distanceMeters: 1000, duration: '300s' }],
      });

      expect(result).toEqual({ distanceMeters: 1000, durationSeconds: 300 });
    });

    it('returns undefined when routes array is empty', () => {
      const result = RoutesMapper.fromApiResponse({ routes: [] });

      expect(result).toBeUndefined();
    });

    it('returns undefined when the response has no routes property (no route found)', () => {
      const result = RoutesMapper.fromApiResponse({});

      expect(result).toBeUndefined();
    });

    it('parses duration string with trailing s to seconds integer', () => {
      const result = RoutesMapper.fromApiResponse({
        routes: [{ distanceMeters: 0, duration: '7200s' }],
      });

      expect(result?.durationSeconds).toBe(7200);
    });
  });

  describe('locationToWaypoint', () => {
    it('converts AddressLocation to address waypoint', () => {
      const result = RoutesMapper.locationToWaypoint({ address: 'Berlin, Germany' });

      expect(result).toEqual({ address: 'Berlin, Germany' });
    });

    it('converts CoordinatesLocation to latLng waypoint', () => {
      const result = RoutesMapper.locationToWaypoint({
        coordinates: { latitude: 52.52, longitude: 13.405 },
      });

      expect(result).toEqual({
        location: { latLng: { latitude: 52.52, longitude: 13.405 } },
      });
    });
  });
});
