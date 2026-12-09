import axios from 'axios';
import type { AxiosInstance } from 'axios';
import type { Coordinates } from '../shared/index.js';
import { PlacesMapper } from './places.mapper.js';
import type { NearbySearchOptions, PlaceResult } from './places.types.js';

const FIELD_MASK =
  'places.id,places.displayName,places.formattedAddress,places.location,places.types,places.rating,places.userRatingCount';

type RawPlacesApiResponse = {
  places?: Array<{
    id: string;
    displayName: { text: string };
    formattedAddress: string;
    location: { latitude: number; longitude: number };
    types: string[];
    rating?: number;
    userRatingCount?: number;
  }>;
};

export class PlacesService {
  public static createInstance(apiKey: string): PlacesService {
    return new PlacesService(axios.create({ baseURL: 'https://places.googleapis.com' }), apiKey);
  }

  constructor(
    private readonly axiosInstance: AxiosInstance,
    private readonly apiKey: string,
  ) {}

  public async searchNearby(
    center: Coordinates,
    radiusMeters: number,
    options: NearbySearchOptions = {},
  ): Promise<PlaceResult[] | undefined> {
    const response = await this.axiosInstance.post<RawPlacesApiResponse>(
      '/v1/places:searchNearby',
      {
        locationRestriction: {
          circle: {
            center: { latitude: center.latitude, longitude: center.longitude },
            radius: radiusMeters,
          },
        },
        ...(options.types !== undefined && options.types.length > 0
          ? { includedTypes: options.types }
          : {}),
        ...(options.maxResults !== undefined ? { maxResultCount: options.maxResults } : {}),
        rankPreference: options.rankBy ?? 'DISTANCE',
      },
      {
        headers: {
          'X-Goog-Api-Key': this.apiKey,
          'X-Goog-FieldMask': FIELD_MASK,
        },
      },
    );
    return PlacesMapper.fromApiResponse(response.data);
  }

  public async searchNearbyOrFail(
    center: Coordinates,
    radiusMeters: number,
    options: NearbySearchOptions = {},
  ): Promise<PlaceResult[]> {
    const result = await this.searchNearby(center, radiusMeters, options);
    if (result === undefined) {
      throw new Error(
        `No places found within ${radiusMeters}m of ${center.latitude},${center.longitude}`,
      );
    }
    return result;
  }
}
