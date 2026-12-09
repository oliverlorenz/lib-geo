import { mock } from 'vitest-mock-extended';
import type { IsochroneService } from './isochrone.service';
import type { IsochroneResult } from './isochrone.types';

export const mockIsochroneService = mock<IsochroneService>();

export const mockIsochroneResult: IsochroneResult = {
  rangeValue: 900,
  center: { latitude: 52.52, longitude: 13.405 },
  polygon: [
    { latitude: 52.4, longitude: 13.3 },
    { latitude: 52.4, longitude: 13.5 },
    { latitude: 52.6, longitude: 13.5 },
    { latitude: 52.4, longitude: 13.3 },
  ],
};
