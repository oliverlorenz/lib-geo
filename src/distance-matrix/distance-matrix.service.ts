import axios from 'axios';
import type { AxiosInstance } from 'axios';
import type { Location, TravelMode } from '../routes/index.js';
import { GoogleApiStatus } from '../shared/index.js';
import { DistanceMatrixMapper } from './distance-matrix.mapper.js';
import type { DistanceMatrixResult } from './distance-matrix.types.js';

const TRAVEL_MODE_MAP: Record<TravelMode, string> = {
  DRIVE: 'driving',
  WALK: 'walking',
  BICYCLE: 'bicycling',
  TRANSIT: 'transit',
  TWO_WHEELER: 'driving',
};

type RawDistanceMatrixResponse = {
  status: string;
  error_message?: string;
  rows: Array<{
    elements: Array<{
      status: string;
      distance?: { value: number };
      duration?: { value: number };
    }>;
  }>;
};

export class DistanceMatrixService {
  public static createInstance(apiKey: string): DistanceMatrixService {
    return new DistanceMatrixService(
      axios.create({ baseURL: 'https://maps.googleapis.com' }),
      apiKey,
    );
  }

  private static locationToString(location: Location): string {
    if ('address' in location) {
      return location.address;
    }
    return `${location.coordinates.latitude},${location.coordinates.longitude}`;
  }

  constructor(
    private readonly axiosInstance: AxiosInstance,
    private readonly apiKey: string,
  ) {}

  public async computeMatrix(
    origins: Location[],
    destinations: Location[],
    travelMode: TravelMode,
  ): Promise<DistanceMatrixResult | undefined> {
    const response = await this.axiosInstance.get<RawDistanceMatrixResponse>(
      '/maps/api/distancematrix/json',
      {
        params: {
          origins: origins.map(DistanceMatrixService.locationToString).join('|'),
          destinations: destinations.map(DistanceMatrixService.locationToString).join('|'),
          mode: TRAVEL_MODE_MAP[travelMode],
          key: this.apiKey,
        },
      },
    );
    GoogleApiStatus.assertSuccessful('Distance Matrix', response.data);
    return DistanceMatrixMapper.fromApiResponse(response.data);
  }

  public async computeMatrixOrFail(
    origins: Location[],
    destinations: Location[],
    travelMode: TravelMode,
  ): Promise<DistanceMatrixResult> {
    const result = await this.computeMatrix(origins, destinations, travelMode);
    if (result === undefined) {
      throw new Error('Failed to compute distance matrix: no data returned by API');
    }
    return result;
  }
}
