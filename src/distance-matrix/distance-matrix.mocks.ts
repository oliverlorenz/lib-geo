import { mock } from 'vitest-mock-extended';
import type { DistanceMatrixService } from './distance-matrix.service';
import type { DistanceMatrixCell, DistanceMatrixResult } from './distance-matrix.types';

export const mockDistanceMatrixService = mock<DistanceMatrixService>();

export const mockDistanceMatrixCell: DistanceMatrixCell = {
  distanceMeters: 288000,
  durationSeconds: 9000,
};

export const mockDistanceMatrixResult: DistanceMatrixResult = [
  [mockDistanceMatrixCell, mockDistanceMatrixCell],
  [mockDistanceMatrixCell, mockDistanceMatrixCell],
];
