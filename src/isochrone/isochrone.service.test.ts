import { beforeEach, describe, expect, it } from 'vitest';
import { mock } from 'vitest-mock-extended';
import type { MockProxy } from 'vitest-mock-extended';
import type { AxiosInstance } from 'axios';
import { IsochroneService } from './isochrone.service.js';
import type { Coordinates } from '../shared/index.js';

const berlin: Coordinates = { latitude: 52.52, longitude: 13.405 };

const rawFeature = (value: number) => ({
  type: 'Feature' as const,
  properties: { value, center: [13.405, 52.52] as [number, number] },
  geometry: {
    type: 'Polygon' as const,
    coordinates: [
      [
        [13.3, 52.4],
        [13.5, 52.4],
        [13.3, 52.4],
      ] as [number, number][],
    ],
  },
});

const rawResponse = (...values: number[]) => ({
  data: { type: 'FeatureCollection' as const, features: values.map(rawFeature) },
});

describe('IsochroneService', () => {
  let service: IsochroneService;
  let mockAxios: MockProxy<AxiosInstance>;

  beforeEach(() => {
    mockAxios = mock<AxiosInstance>();
    service = new IsochroneService(mockAxios, 'test-api-key');
  });

  describe('getIsochrones', () => {
    it('returns mapped isochrone results', async () => {
      mockAxios.post.mockResolvedValue(rawResponse(900, 1800));

      const result = await service.getIsochrones(berlin, [900, 1800], 'foot-walking');

      expect(result).toHaveLength(2);
      expect(result?.[0]?.rangeValue).toBe(900);
    });

    it('returns undefined when API returns no features', async () => {
      mockAxios.post.mockResolvedValue({
        data: { type: 'FeatureCollection', features: [] },
      });

      const result = await service.getIsochrones(berlin, [900], 'foot-walking');

      expect(result).toBeUndefined();
    });

    it('sends lon,lat (GeoJSON order) not lat,lon', async () => {
      mockAxios.post.mockResolvedValue(rawResponse(900));

      await service.getIsochrones(berlin, [900], 'foot-walking');

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/v2/isochrones/foot-walking',
        expect.objectContaining({
          locations: [[13.405, 52.52]],
        }),
        expect.anything(),
      );
    });

    it('uses time as default range_type', async () => {
      mockAxios.post.mockResolvedValue(rawResponse(900));

      await service.getIsochrones(berlin, [900], 'foot-walking');

      expect(mockAxios.post).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ range_type: 'time' }),
        expect.anything(),
      );
    });

    it('uses distance range_type when specified', async () => {
      mockAxios.post.mockResolvedValue(rawResponse(1000));

      await service.getIsochrones(berlin, [1000], 'cycling-regular', { rangeType: 'distance' });

      expect(mockAxios.post).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ range_type: 'distance' }),
        expect.anything(),
      );
    });

    it('sends Authorization header', async () => {
      mockAxios.post.mockResolvedValue(rawResponse(900));

      await service.getIsochrones(berlin, [900], 'driving-car');

      expect(mockAxios.post).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: 'test-api-key' }),
        }),
      );
    });

    it('includes profile in the URL path', async () => {
      mockAxios.post.mockResolvedValue(rawResponse(900));

      await service.getIsochrones(berlin, [900], 'cycling-road');

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/v2/isochrones/cycling-road',
        expect.anything(),
        expect.anything(),
      );
    });
  });

  describe('getIsochrone', () => {
    it('returns the first result for a single range value', async () => {
      mockAxios.post.mockResolvedValue(rawResponse(900));

      const result = await service.getIsochrone(berlin, 900, 'foot-hiking');

      expect(result?.rangeValue).toBe(900);
    });

    it('returns undefined when API returns no features', async () => {
      mockAxios.post.mockResolvedValue({ data: { type: 'FeatureCollection', features: [] } });

      const result = await service.getIsochrone(berlin, 900, 'foot-walking');

      expect(result).toBeUndefined();
    });
  });

  describe('getIsochroneOrFail', () => {
    it('returns the isochrone when API returns a feature', async () => {
      mockAxios.post.mockResolvedValue(rawResponse(900));

      const result = await service.getIsochroneOrFail(berlin, 900, 'foot-walking');

      expect(result.rangeValue).toBe(900);
    });

    it('throws when result is undefined', async () => {
      mockAxios.post.mockResolvedValue({ data: { type: 'FeatureCollection', features: [] } });

      await expect(service.getIsochroneOrFail(berlin, 900, 'foot-walking')).rejects.toThrow(
        'No isochrone returned',
      );
    });
  });

  describe('getIsochronesOrFail', () => {
    it('returns all isochrones when API returns features', async () => {
      mockAxios.post.mockResolvedValue(rawResponse(900, 1800));

      const result = await service.getIsochronesOrFail(berlin, [900, 1800], 'foot-walking');

      expect(result.map((isochrone) => isochrone.rangeValue)).toEqual([900, 1800]);
    });

    it('throws when result is undefined', async () => {
      mockAxios.post.mockResolvedValue({ data: { type: 'FeatureCollection', features: [] } });

      await expect(service.getIsochronesOrFail(berlin, [900], 'foot-walking')).rejects.toThrow(
        'No isochrones returned',
      );
    });
  });

  describe('createInstance', () => {
    it('creates a IsochroneService with its own axios instance', () => {
      expect(IsochroneService.createInstance('test-api-key')).toBeInstanceOf(IsochroneService);
    });
  });
});
