import { mock } from 'vitest-mock-extended';
import type { ElevationService } from './elevation.service.js';
import type { ElevationPoint, ElevationProfile, ElevationStats } from './elevation.types.js';

export const mockElevationService = mock<ElevationService>();

export const mockElevationStats: ElevationStats = {
  gainMeters: 450,
  lossMeters: 120,
  minElevationMeters: 800,
  maxElevationMeters: 2100,
};

export const mockElevationPoint: ElevationPoint = {
  coordinates: { latitude: 52.52, longitude: 13.405 },
  elevationMeters: 55,
};

export const mockElevationProfile: ElevationProfile = {
  points: [mockElevationPoint],
  stats: mockElevationStats,
};
