import { describe, expect, it } from 'vitest';
import { IsochroneMapper } from './isochrone.mapper.js';

const rawFeature = (value: number) => ({
  type: 'Feature' as const,
  properties: { value, center: [13.405, 52.52] as [number, number] },
  geometry: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [13.3, 52.4],
        [13.5, 52.4],
        [13.5, 52.6],
        [13.3, 52.4],
      ] as [number, number][],
    ],
  },
});

describe('IsochroneMapper', () => {
  describe('fromApiResponse', () => {
    it('maps a feature to IsochroneResult', () => {
      const result = IsochroneMapper.fromApiResponse({
        type: 'FeatureCollection',
        features: [rawFeature(900)],
      });

      expect(result).toHaveLength(1);
      expect(result?.[0]?.rangeValue).toBe(900);
      expect(result?.[0]?.center).toEqual({ latitude: 52.52, longitude: 13.405 });
    });

    it('maps polygon ring from GeoJSON [lon, lat] to Coordinates', () => {
      const [result] =
        IsochroneMapper.fromApiResponse({
          type: 'FeatureCollection',
          features: [rawFeature(900)],
        }) ?? [];

      expect(result?.polygon[0]).toEqual({ latitude: 52.4, longitude: 13.3 });
    });

    it('returns multiple results for multiple features', () => {
      const result = IsochroneMapper.fromApiResponse({
        type: 'FeatureCollection',
        features: [rawFeature(900), rawFeature(1800)],
      });

      expect(result).toHaveLength(2);
      expect(result?.[1]?.rangeValue).toBe(1800);
    });

    it('returns undefined for empty features array', () => {
      const result = IsochroneMapper.fromApiResponse({
        type: 'FeatureCollection',
        features: [],
      });

      expect(result).toBeUndefined();
    });
  });
});
