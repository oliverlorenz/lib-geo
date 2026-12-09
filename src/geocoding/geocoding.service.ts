import axios from 'axios';
import type { AxiosInstance } from 'axios';
import { GoogleApiStatus } from '../shared/index.js';
import { GeocodingMapper } from './geocoding.mapper.js';
import type { Coordinates, GeocodingResult } from './geocoding.types.js';

type RawGeocodingApiResponse = {
  status: string;
  error_message?: string;
  results: Array<{
    formatted_address: string;
    geometry: { location: { lat: number; lng: number } };
  }>;
};

export class GeocodingService {
  public static createInstance(apiKey: string): GeocodingService {
    return new GeocodingService(axios.create({ baseURL: 'https://maps.googleapis.com' }), apiKey);
  }

  constructor(
    private readonly axiosInstance: AxiosInstance,
    private readonly apiKey: string,
  ) {}

  public async geocode(address: string): Promise<GeocodingResult | undefined> {
    const response = await this.axiosInstance.get<RawGeocodingApiResponse>(
      '/maps/api/geocode/json',
      { params: { address, key: this.apiKey } },
    );
    GoogleApiStatus.assertSuccessful('Geocoding', response.data);
    return GeocodingMapper.fromApiResponse(response.data);
  }

  public async geocodeOrFail(address: string): Promise<GeocodingResult> {
    const result = await this.geocode(address);
    if (result === undefined) {
      throw new Error(`Failed to geocode address: no result returned for "${address}"`);
    }
    return result;
  }

  public async reverseGeocode(coordinates: Coordinates): Promise<GeocodingResult | undefined> {
    const response = await this.axiosInstance.get<RawGeocodingApiResponse>(
      '/maps/api/geocode/json',
      {
        params: {
          latlng: `${coordinates.latitude},${coordinates.longitude}`,
          key: this.apiKey,
        },
      },
    );
    GoogleApiStatus.assertSuccessful('Geocoding', response.data);
    return GeocodingMapper.fromApiResponse(response.data);
  }

  public async reverseGeocodeOrFail(coordinates: Coordinates): Promise<GeocodingResult> {
    const result = await this.reverseGeocode(coordinates);
    if (result === undefined) {
      throw new Error(
        `Failed to reverse geocode coordinates: no result returned for ${coordinates.latitude},${coordinates.longitude}`,
      );
    }
    return result;
  }
}
