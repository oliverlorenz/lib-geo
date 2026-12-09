import axios from 'axios';
import type { AxiosInstance } from 'axios';
import { RoutesMapper } from './routes.mapper.js';
import type { Coordinates, Location, RouteResult, TravelMode } from './routes.types.js';

const EARTH_RADIUS_METERS = 6371000;

export class RoutesService {
  public static createInstance(apiKey: string): RoutesService {
    return new RoutesService(axios.create({ baseURL: 'https://routes.googleapis.com' }), apiKey);
  }

  private static toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  constructor(
    private readonly axiosInstance: AxiosInstance,
    private readonly apiKey: string,
  ) {}

  public computeLinearDistance(from: Coordinates, to: Coordinates): number {
    const dLat = RoutesService.toRadians(to.latitude - from.latitude);
    const dLon = RoutesService.toRadians(to.longitude - from.longitude);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(RoutesService.toRadians(from.latitude)) *
        Math.cos(RoutesService.toRadians(to.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return EARTH_RADIUS_METERS * c;
  }

  public async computeRoute(
    origin: Location,
    destination: Location,
    travelMode: TravelMode,
  ): Promise<RouteResult | undefined> {
    const response = await this.axiosInstance.post<{
      routes?: Array<{ distanceMeters: number; duration: string }>;
    }>(
      '/directions/v2:computeRoutes',
      {
        origin: RoutesMapper.locationToWaypoint(origin),
        destination: RoutesMapper.locationToWaypoint(destination),
        travelMode,
      },
      {
        headers: {
          'X-Goog-Api-Key': this.apiKey,
          'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters',
        },
      },
    );
    return RoutesMapper.fromApiResponse(response.data);
  }

  public async computeRouteOrFail(
    origin: Location,
    destination: Location,
    travelMode: TravelMode,
  ): Promise<RouteResult> {
    const result = await this.computeRoute(origin, destination, travelMode);
    if (result === undefined) {
      throw new Error('Failed to compute route: no route returned by API');
    }
    return result;
  }
}
