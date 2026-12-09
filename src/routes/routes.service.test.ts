import { beforeEach, describe, expect, it } from 'vitest';
import { mock } from 'vitest-mock-extended';
import type { MockProxy } from 'vitest-mock-extended';
import type { AxiosInstance } from 'axios';
import { RoutesService } from './routes.service.js';
import type { Location, TravelMode } from './routes.types.js';

const origin: Location = { address: 'Berlin, Germany' };
const destination: Location = { address: 'Hamburg, Germany' };
const travelMode: TravelMode = 'DRIVE';

describe('RoutesService', () => {
  let routesService: RoutesService;
  let mockAxios: MockProxy<AxiosInstance>;

  beforeEach(() => {
    mockAxios = mock<AxiosInstance>();
    routesService = new RoutesService(mockAxios, 'test-api-key');
  });

  describe('computeRoute', () => {
    it('returns RouteResult when API returns routes', async () => {
      mockAxios.post.mockResolvedValue({
        data: { routes: [{ distanceMeters: 288000, duration: '9000s' }] },
      });

      const result = await routesService.computeRoute(origin, destination, travelMode);

      expect(result).toEqual({ distanceMeters: 288000, durationSeconds: 9000 });
    });

    it('returns undefined when API returns empty routes array', async () => {
      mockAxios.post.mockResolvedValue({ data: { routes: [] } });

      const result = await routesService.computeRoute(origin, destination, travelMode);

      expect(result).toBeUndefined();
    });

    it('returns undefined when API returns an empty object because no route exists', async () => {
      mockAxios.post.mockResolvedValue({ data: {} });

      const result = await routesService.computeRoute(origin, destination, travelMode);

      expect(result).toBeUndefined();
    });

    it('sends request with correct headers and body', async () => {
      mockAxios.post.mockResolvedValue({
        data: { routes: [{ distanceMeters: 1000, duration: '60s' }] },
      });

      await routesService.computeRoute(
        { coordinates: { latitude: 52.52, longitude: 13.405 } },
        { address: 'Hamburg, Germany' },
        'WALK',
      );

      expect(mockAxios.post).toHaveBeenCalledWith(
        '/directions/v2:computeRoutes',
        {
          origin: { location: { latLng: { latitude: 52.52, longitude: 13.405 } } },
          destination: { address: 'Hamburg, Germany' },
          travelMode: 'WALK',
        },
        {
          headers: {
            'X-Goog-Api-Key': 'test-api-key',
            'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters',
          },
        },
      );
    });
  });

  describe('computeLinearDistance', () => {
    it('returns 0 for identical coordinates', () => {
      const coords = { latitude: 52.52, longitude: 13.405 };

      expect(routesService.computeLinearDistance(coords, coords)).toBe(0);
    });

    it('returns approximate straight-line distance between Berlin and Hamburg', () => {
      const berlin = { latitude: 52.520008, longitude: 13.404954 };
      const hamburg = { latitude: 53.551086, longitude: 9.993682 };

      const distance = routesService.computeLinearDistance(berlin, hamburg);

      expect(distance).toBeGreaterThan(254000);
      expect(distance).toBeLessThan(256000);
    });

    it('is symmetric', () => {
      const berlin = { latitude: 52.520008, longitude: 13.404954 };
      const hamburg = { latitude: 53.551086, longitude: 9.993682 };

      expect(routesService.computeLinearDistance(berlin, hamburg)).toBe(
        routesService.computeLinearDistance(hamburg, berlin),
      );
    });
  });

  describe('computeRouteOrFail', () => {
    it('returns RouteResult when API returns routes', async () => {
      mockAxios.post.mockResolvedValue({
        data: { routes: [{ distanceMeters: 288000, duration: '9000s' }] },
      });

      const result = await routesService.computeRouteOrFail(origin, destination, travelMode);

      expect(result).toEqual({ distanceMeters: 288000, durationSeconds: 9000 });
    });

    it('throws when API returns empty routes array', async () => {
      mockAxios.post.mockResolvedValue({ data: { routes: [] } });

      await expect(
        routesService.computeRouteOrFail(origin, destination, travelMode),
      ).rejects.toThrow('Failed to compute route: no route returned by API');
    });

    it('throws a descriptive error when API returns an empty object', async () => {
      mockAxios.post.mockResolvedValue({ data: {} });

      await expect(
        routesService.computeRouteOrFail(origin, destination, travelMode),
      ).rejects.toThrow('Failed to compute route: no route returned by API');
    });
  });

  describe('createInstance', () => {
    it('creates a RoutesService with its own axios instance', () => {
      expect(RoutesService.createInstance('test-api-key')).toBeInstanceOf(RoutesService);
    });
  });
});
