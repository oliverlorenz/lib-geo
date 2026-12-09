import type { GeocodingResult } from './geocoding.types.js';

type RawGeometry = {
  location: {
    lat: number;
    lng: number;
  };
};

type RawGeocodingEntry = {
  formatted_address: string;
  geometry: RawGeometry;
};

type RawGeocodingApiResponse = {
  status: string;
  results: RawGeocodingEntry[];
};

export class GeocodingMapper {
  public static fromApiResponse(response: RawGeocodingApiResponse): GeocodingResult | undefined {
    const [entry] = response.results;
    if (entry === undefined) {
      return undefined;
    }
    return {
      formattedAddress: entry.formatted_address,
      coordinates: {
        latitude: entry.geometry.location.lat,
        longitude: entry.geometry.location.lng,
      },
    };
  }
}
