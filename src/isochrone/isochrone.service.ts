import axios from 'axios';
import type { AxiosInstance } from 'axios';
import type { Coordinates } from '../shared/index.js';
import { IsochroneMapper } from './isochrone.mapper.js';
import type { IsochroneOptions, IsochroneProfile, IsochroneResult } from './isochrone.types.js';

type RawIsochroneApiResponse = {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: { value: number; center: [number, number] };
    geometry: { type: 'Polygon'; coordinates: [number, number][][] };
  }>;
};

export class IsochroneService {
  public static createInstance(apiKey: string): IsochroneService {
    return new IsochroneService(
      axios.create({ baseURL: 'https://api.openrouteservice.org' }),
      apiKey,
    );
  }

  constructor(
    private readonly axiosInstance: AxiosInstance,
    private readonly apiKey: string,
  ) {}

  public async getIsochrone(
    center: Coordinates,
    rangeValue: number,
    profile: IsochroneProfile,
    options: IsochroneOptions = {},
  ): Promise<IsochroneResult | undefined> {
    const results = await this.getIsochrones(center, [rangeValue], profile, options);
    const [first] = results ?? [];
    return first;
  }

  public async getIsochroneOrFail(
    center: Coordinates,
    rangeValue: number,
    profile: IsochroneProfile,
    options: IsochroneOptions = {},
  ): Promise<IsochroneResult> {
    const result = await this.getIsochrone(center, rangeValue, profile, options);
    if (result === undefined) {
      throw new Error(
        `No isochrone returned for ${center.latitude},${center.longitude} range=${rangeValue}`,
      );
    }
    return result;
  }

  public async getIsochrones(
    center: Coordinates,
    rangeValues: number[],
    profile: IsochroneProfile,
    options: IsochroneOptions = {},
  ): Promise<IsochroneResult[] | undefined> {
    const response = await this.axiosInstance.post<RawIsochroneApiResponse>(
      `/v2/isochrones/${profile}`,
      {
        locations: [[center.longitude, center.latitude]],
        range: rangeValues,
        range_type: options.rangeType ?? 'time',
      },
      { headers: { Authorization: this.apiKey, 'Content-Type': 'application/json' } },
    );
    return IsochroneMapper.fromApiResponse(response.data);
  }

  public async getIsochronesOrFail(
    center: Coordinates,
    rangeValues: number[],
    profile: IsochroneProfile,
    options: IsochroneOptions = {},
  ): Promise<IsochroneResult[]> {
    const result = await this.getIsochrones(center, rangeValues, profile, options);
    if (result === undefined) {
      throw new Error(`No isochrones returned for ${center.latitude},${center.longitude}`);
    }
    return result;
  }
}
