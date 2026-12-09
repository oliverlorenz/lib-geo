import { beforeEach, describe, expect, it } from 'vitest';
import { mock } from 'vitest-mock-extended';
import type { MockProxy } from 'vitest-mock-extended';
import type { AxiosInstance } from 'axios';
import { DistanceMatrixService } from './distance-matrix.service.js';
import type { Location, TravelMode } from '../routes/index.js';

const origins: Location[] = [{ address: 'Berlin, Germany' }, { address: 'Hamburg, Germany' }];
const destinations: Location[] = [{ address: 'Munich, Germany' }, { address: 'Cologne, Germany' }];
const travelMode: TravelMode = 'DRIVE';

const rawOkElement = {
  status: 'OK',
  distance: { value: 600000, text: '600 km' },
  duration: { value: 18000, text: '5 hours' },
};

const rawResponse = {
  status: 'OK',
  rows: [{ elements: [rawOkElement, rawOkElement] }, { elements: [rawOkElement, rawOkElement] }],
};

describe('DistanceMatrixService', () => {
  let service: DistanceMatrixService;
  let mockAxios: MockProxy<AxiosInstance>;

  beforeEach(() => {
    mockAxios = mock<AxiosInstance>();
    service = new DistanceMatrixService(mockAxios, 'test-api-key');
  });

  describe('computeMatrix', () => {
    it('returns DistanceMatrixResult when API responds with rows', async () => {
      mockAxios.get.mockResolvedValue({ data: rawResponse });

      const result = await service.computeMatrix(origins, destinations, travelMode);

      expect(result).toHaveLength(2);
      expect(result?.[0]).toHaveLength(2);
      expect(result?.[0]?.[0]).toEqual({ distanceMeters: 600000, durationSeconds: 18000 });
    });

    it('returns undefined when API responds with empty rows', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', rows: [] } });

      const result = await service.computeMatrix(origins, destinations, travelMode);

      expect(result).toBeUndefined();
    });

    it('sends origins and destinations as pipe-separated strings', async () => {
      mockAxios.get.mockResolvedValue({ data: rawResponse });

      await service.computeMatrix(
        [{ address: 'Berlin, Germany' }, { coordinates: { latitude: 53.55, longitude: 9.99 } }],
        [{ address: 'Munich, Germany' }],
        'WALK',
      );

      expect(mockAxios.get).toHaveBeenCalledWith('/maps/api/distancematrix/json', {
        params: {
          origins: 'Berlin, Germany|53.55,9.99',
          destinations: 'Munich, Germany',
          mode: 'walking',
          key: 'test-api-key',
        },
      });
    });

    it('maps TravelMode DRIVE to driving', async () => {
      mockAxios.get.mockResolvedValue({ data: rawResponse });

      await service.computeMatrix(origins, destinations, 'DRIVE');

      expect(mockAxios.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: expect.objectContaining({ mode: 'driving' }) }),
      );
    });

    it('maps TravelMode BICYCLE to bicycling', async () => {
      mockAxios.get.mockResolvedValue({ data: rawResponse });

      await service.computeMatrix(origins, destinations, 'BICYCLE');

      expect(mockAxios.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: expect.objectContaining({ mode: 'bicycling' }) }),
      );
    });
  });

  describe('computeMatrixOrFail', () => {
    it('returns DistanceMatrixResult when API responds with rows', async () => {
      mockAxios.get.mockResolvedValue({ data: rawResponse });

      const result = await service.computeMatrixOrFail(origins, destinations, travelMode);

      expect(result).toHaveLength(2);
    });

    it('throws when API responds with empty rows', async () => {
      mockAxios.get.mockResolvedValue({ data: { status: 'OK', rows: [] } });

      await expect(service.computeMatrixOrFail(origins, destinations, travelMode)).rejects.toThrow(
        'Failed to compute distance matrix: no data returned by API',
      );
    });
  });

  describe('API error status', () => {
    it('computeMatrix throws with status and error message when API denies the request', async () => {
      mockAxios.get.mockResolvedValue({
        data: {
          status: 'REQUEST_DENIED',
          error_message: 'The provided API key is invalid.',
          rows: [],
        },
      });

      await expect(service.computeMatrix(origins, destinations, 'DRIVE')).rejects.toThrow(
        'Google Distance Matrix API returned status REQUEST_DENIED: The provided API key is invalid.',
      );
    });
  });

  describe('createInstance', () => {
    it('creates a DistanceMatrixService with its own axios instance', () => {
      expect(DistanceMatrixService.createInstance('test-api-key')).toBeInstanceOf(
        DistanceMatrixService,
      );
    });
  });
});
