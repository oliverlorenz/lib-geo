import { mock } from 'vitest-mock-extended';
import type { RoutesService } from './routes.service.js';
import type { Coordinates, RouteResult } from './routes.types.js';

export const mockRoutesService = mock<RoutesService>();

export const mockCoordinates: Coordinates = {
  latitude: 52.520008,
  longitude: 13.404954,
};

export const mockRouteResult: RouteResult = {
  distanceMeters: 288000,
  durationSeconds: 9000,
};
