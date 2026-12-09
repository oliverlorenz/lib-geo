import axios from 'axios';
import type { AxiosInstance } from 'axios';
import type { Coordinates } from '../shared/index.js';
import { GoogleApiStatus } from '../shared/index.js';
import { ElevationMapper } from './elevation.mapper.js';
import type { ElevationProfile } from './elevation.types.js';

type RawElevationApiResponse = {
  status: string;
  error_message?: string;
  results: Array<{ elevation: number; location: { lat: number; lng: number } }>;
};

export class ElevationService {
  public static createInstance(apiKey: string): ElevationService {
    return new ElevationService(axios.create({ baseURL: 'https://maps.googleapis.com' }), apiKey);
  }

  constructor(
    private readonly axiosInstance: AxiosInstance,
    private readonly apiKey: string,
  ) {}

  public async getElevation(coordinates: Coordinates): Promise<number | undefined> {
    const response = await this.axiosInstance.get<RawElevationApiResponse>(
      '/maps/api/elevation/json',
      {
        params: {
          locations: `${coordinates.latitude},${coordinates.longitude}`,
          key: this.apiKey,
        },
      },
    );
    GoogleApiStatus.assertSuccessful('Elevation', response.data);
    const [point] = ElevationMapper.fromApiResponse(response.data) ?? [];
    return point?.elevationMeters;
  }

  public async getElevationOrFail(coordinates: Coordinates): Promise<number> {
    const result = await this.getElevation(coordinates);
    if (result === undefined) {
      throw new Error(
        `Failed to get elevation: no result returned for ${coordinates.latitude},${coordinates.longitude}`,
      );
    }
    return result;
  }

  public async getElevationProfile(path: Coordinates[]): Promise<ElevationProfile | undefined> {
    const locations = path.map((c) => `${c.latitude},${c.longitude}`).join('|');
    const response = await this.axiosInstance.get<RawElevationApiResponse>(
      '/maps/api/elevation/json',
      { params: { locations, key: this.apiKey } },
    );
    GoogleApiStatus.assertSuccessful('Elevation', response.data);
    const points = ElevationMapper.fromApiResponse(response.data);
    if (points === undefined) {
      return undefined;
    }
    return ElevationMapper.toProfile(points);
  }

  public async getElevationProfileOrFail(path: Coordinates[]): Promise<ElevationProfile> {
    const result = await this.getElevationProfile(path);
    if (result === undefined) {
      throw new Error('Failed to get elevation profile: no results returned by API');
    }
    return result;
  }
}
