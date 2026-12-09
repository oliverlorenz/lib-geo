import { describe, expect, it } from 'vitest';
import { ElevationMapper } from './elevation.mapper.js';

const rawResult = (elevation: number) => ({
  elevation,
  location: { lat: 52.52, lng: 13.405 },
});

describe('ElevationMapper', () => {
  describe('fromApiResponse', () => {
    it('maps results to ElevationPoint array', () => {
      const result = ElevationMapper.fromApiResponse({
        status: 'OK',
        results: [rawResult(500)],
      });

      expect(result).toEqual([
        { coordinates: { latitude: 52.52, longitude: 13.405 }, elevationMeters: 500 },
      ]);
    });

    it('returns undefined when results array is empty', () => {
      const result = ElevationMapper.fromApiResponse({ status: 'ZERO_RESULTS', results: [] });

      expect(result).toBeUndefined();
    });
  });

  describe('computeStats', () => {
    it('returns zero stats for empty points array', () => {
      const stats = ElevationMapper.computeStats([]);

      expect(stats).toEqual({
        gainMeters: 0,
        lossMeters: 0,
        minElevationMeters: 0,
        maxElevationMeters: 0,
      });
    });

    it('returns zero gain and loss for single point', () => {
      const stats = ElevationMapper.computeStats([
        { coordinates: { latitude: 0, longitude: 0 }, elevationMeters: 100 },
      ]);

      expect(stats.gainMeters).toBe(0);
      expect(stats.lossMeters).toBe(0);
    });

    it('accumulates gain for ascending profile', () => {
      const points = [100, 200, 350].map((e) => ({
        coordinates: { latitude: 0, longitude: 0 },
        elevationMeters: e,
      }));

      const stats = ElevationMapper.computeStats(points);

      expect(stats.gainMeters).toBe(250);
      expect(stats.lossMeters).toBe(0);
    });

    it('accumulates loss for descending profile', () => {
      const points = [350, 200, 100].map((e) => ({
        coordinates: { latitude: 0, longitude: 0 },
        elevationMeters: e,
      }));

      const stats = ElevationMapper.computeStats(points);

      expect(stats.gainMeters).toBe(0);
      expect(stats.lossMeters).toBe(250);
    });

    it('tracks min and max elevation across profile', () => {
      const points = [200, 50, 400, 150].map((e) => ({
        coordinates: { latitude: 0, longitude: 0 },
        elevationMeters: e,
      }));

      const stats = ElevationMapper.computeStats(points);

      expect(stats.minElevationMeters).toBe(50);
      expect(stats.maxElevationMeters).toBe(400);
    });
  });

  describe('toProfile', () => {
    it('combines points and computed stats', () => {
      const points = [100, 200].map((e) => ({
        coordinates: { latitude: 0, longitude: 0 },
        elevationMeters: e,
      }));

      const profile = ElevationMapper.toProfile(points);

      expect(profile.points).toHaveLength(2);
      expect(profile.stats.gainMeters).toBe(100);
    });
  });
});
