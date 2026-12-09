import { beforeEach, describe, expect, it } from 'vitest';
import { mock } from 'vitest-mock-extended';
import type { MockProxy } from 'vitest-mock-extended';
import type { AxiosInstance } from 'axios';
import { ElevationService } from './elevation.service.js';
import type { Coordinates } from '../shared/index.js';

const berlin: Coordinates = { latitude: 52.52, longitude: 13.405 };

const rawResult = (elevation: number) => ({
  elevation,
  location: { lat: 52.52, lng: 13.405 },
});

describe('ElevationService', () => {
  let service: ElevationService;
  let mockAxios: MockProxy<AxiosInstance>;

  beforeEach(() => {
    mockAxios = mock<AxiosInstance>();
    service = new ElevationService(mockAxios, 'test-api-key');
  });

  describe('getElevation', () => {
    it('returns elevation in meters for a valid coordinate', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawResult(55)] } });

      const result = await service.getElevation(berlin);

      expect(result).toBe(55);
    });

    it('returns undefined when API returns no results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'ZERO_RESULTS', results: [] } });

      const result = await service.getElevation(berlin);

      expect(result).toBeUndefined();
    });

    it('sends lat,lng and api key as query params', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawResult(55)] } });

      await service.getElevation(berlin);

      expect(mockAxios.get).toHaveBeenCalledWith('/maps/api/elevation/json', {
        params: { locations: '52.52,13.405', key: 'test-api-key' },
      });
    });
  });

  describe('getElevationOrFail', () => {
    it('returns elevation when API responds', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawResult(55)] } });

      const result = await service.getElevationOrFail(berlin);

      expect(result).toBe(55);
    });

    it('throws when API returns no results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'ZERO_RESULTS', results: [] } });

      await expect(service.getElevationOrFail(berlin)).rejects.toThrow('Failed to get elevation');
    });
  });

  describe('getElevationProfile', () => {
    it('returns ElevationProfile with stats for a path', async () => {
      mockAxios.get.mockResolvedValue({
        data: {
          status: 'OK',
          results: [rawResult(100), rawResult(250), rawResult(180)],
        },
      });

      const result = await service.getElevationProfile([berlin, berlin, berlin]);

      expect(result?.points).toHaveLength(3);
      expect(result?.stats.gainMeters).toBe(150);
      expect(result?.stats.lossMeters).toBe(70);
    });

    it('returns undefined when API returns no results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'ZERO_RESULTS', results: [] } });

      const result = await service.getElevationProfile([berlin]);

      expect(result).toBeUndefined();
    });

    it('sends pipe-separated locations', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', results: [rawResult(100)] } });

      await service.getElevationProfile([
        { latitude: 52.52, longitude: 13.405 },
        { latitude: 53.55, longitude: 9.99 },
      ]);

      expect(mockAxios.get).toHaveBeenCalledWith('/maps/api/elevation/json', {
        params: { locations: '52.52,13.405|53.55,9.99', key: 'test-api-key' },
      });
    });
  });

  describe('getElevationProfileOrFail', () => {
    it('returns profile when API responds', async () => {
      mockAxios.get.mockResolvedValue({
        data: { status: 'OK', results: [rawResult(100), rawResult(200)] },
      });

      const result = await service.getElevationProfileOrFail([berlin, berlin]);

      expect(result.points).toHaveLength(2);
    });

    it('throws when API returns no results', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'ZERO_RESULTS', results: [] } });

      await expect(service.getElevationProfileOrFail([berlin])).rejects.toThrow(
        'Failed to get elevation profile',
      );
    });
  });

  describe('API error status', () => {
    it('getElevation throws with status and error message when API denies the request', async () => {
      mockAxios.get.mockResolvedValue({
        data: {
          status: 'REQUEST_DENIED',
          error_message: 'The provided API key is invalid.',
          results: [],
        },
      });

      await expect(service.getElevation(berlin)).rejects.toThrow(
        'Google Elevation API returned status REQUEST_DENIED: The provided API key is invalid.',
      );
    });

    it('getElevationProfile throws when API reports INVALID_REQUEST', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'INVALID_REQUEST', results: [] } });

      await expect(service.getElevationProfile([berlin])).rejects.toThrow(
        'Google Elevation API returned status INVALID_REQUEST',
      );
    });
  });

  describe('createInstance', () => {
    it('creates a ElevationService with its own axios instance', () => {
      expect(ElevationService.createInstance('test-api-key')).toBeInstanceOf(ElevationService);
    });
  });
});
