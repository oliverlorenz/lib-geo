import type { ElevationPoint, ElevationProfile, ElevationStats } from './elevation.types.js';

type RawElevationResult = {
  elevation: number;
  location: { lat: number; lng: number };
};

type RawElevationApiResponse = {
  status: string;
  results: RawElevationResult[];
};

export class ElevationMapper {
  public static fromApiResponse(response: RawElevationApiResponse): ElevationPoint[] | undefined {
    if (response.results.length === 0) {
      return undefined;
    }
    return response.results.map((result) => ({
      coordinates: { latitude: result.location.lat, longitude: result.location.lng },
      elevationMeters: result.elevation,
    }));
  }

  public static computeStats(points: ElevationPoint[]): ElevationStats {
    const [first] = points;
    if (first === undefined) {
      return { gainMeters: 0, lossMeters: 0, minElevationMeters: 0, maxElevationMeters: 0 };
    }

    let gainMeters = 0;
    let lossMeters = 0;
    let minElevationMeters = first.elevationMeters;
    let maxElevationMeters = first.elevationMeters;

    for (let i = 1; i < points.length; i++) {
      const current = points[i];
      const prev = points[i - 1];
      if (current === undefined || prev === undefined) {
        continue;
      }
      const delta = current.elevationMeters - prev.elevationMeters;
      if (delta > 0) {
        gainMeters += delta;
      } else {
        lossMeters += -delta;
      }
      minElevationMeters = Math.min(minElevationMeters, current.elevationMeters);
      maxElevationMeters = Math.max(maxElevationMeters, current.elevationMeters);
    }

    return { gainMeters, lossMeters, minElevationMeters, maxElevationMeters };
  }

  public static toProfile(points: ElevationPoint[]): ElevationProfile {
    return { points, stats: ElevationMapper.computeStats(points) };
  }
}
