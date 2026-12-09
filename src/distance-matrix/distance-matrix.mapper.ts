import type { DistanceMatrixCell, DistanceMatrixResult } from './distance-matrix.types.js';

type RawElement = {
  status: string;
  distance?: { value: number };
  duration?: { value: number };
};

type RawRow = {
  elements: RawElement[];
};

type RawDistanceMatrixResponse = {
  status: string;
  rows: RawRow[];
};

export class DistanceMatrixMapper {
  public static fromApiResponse(
    response: RawDistanceMatrixResponse,
  ): DistanceMatrixResult | undefined {
    if (response.rows.length === 0) {
      return undefined;
    }

    return response.rows.map((row) =>
      row.elements.map((element): DistanceMatrixCell | undefined => {
        if (
          element.status !== 'OK' ||
          element.distance === undefined ||
          element.duration === undefined
        ) {
          return undefined;
        }
        return {
          distanceMeters: element.distance.value,
          durationSeconds: element.duration.value,
        };
      }),
    );
  }
}
