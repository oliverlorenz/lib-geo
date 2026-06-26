export type DistanceMatrixCell = {
  distanceMeters: number;
  durationSeconds: number;
};

export type DistanceMatrixResult = (DistanceMatrixCell | undefined)[][];
