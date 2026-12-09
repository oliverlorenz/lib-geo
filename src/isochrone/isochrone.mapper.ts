import type { Coordinates } from '../shared/index.js';
import type { IsochroneResult } from './isochrone.types.js';

type RawIsochroneFeature = {
  type: 'Feature';
  properties: {
    value: number;
    center: [number, number];
  };
  geometry: {
    type: 'Polygon';
    coordinates: [number, number][][];
  };
};

type RawIsochroneApiResponse = {
  type: 'FeatureCollection';
  features: RawIsochroneFeature[];
};

export class IsochroneMapper {
  public static fromApiResponse(response: RawIsochroneApiResponse): IsochroneResult[] | undefined {
    if (response.features.length === 0) {
      return undefined;
    }
    return response.features.map((feature) => ({
      rangeValue: feature.properties.value,
      center: IsochroneMapper.centerToCoordinates(feature.properties.center),
      polygon: IsochroneMapper.ringToCoordinates(feature.geometry.coordinates),
    }));
  }

  private static centerToCoordinates(center: [number, number]): Coordinates {
    const [longitude, latitude] = center;
    return { latitude, longitude };
  }

  private static ringToCoordinates(coordinates: [number, number][][]): Coordinates[] {
    const [outerRing] = coordinates;
    if (outerRing === undefined) {
      return [];
    }
    return outerRing.map(([longitude, latitude]) => ({ latitude, longitude }));
  }
}
