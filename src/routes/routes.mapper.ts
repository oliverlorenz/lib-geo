import type { Location, RouteResult } from './routes.types.js';

type RawWaypoint =
  | { address: string }
  | { location: { latLng: { latitude: number; longitude: number } } };

type RawRoute = {
  distanceMeters: number;
  duration: string;
};

type RawRoutesApiResponse = {
  routes?: RawRoute[];
};

export class RoutesMapper {
  public static fromApiResponse(response: RawRoutesApiResponse): RouteResult | undefined {
    const [route] = response.routes ?? [];
    if (route === undefined) {
      return undefined;
    }
    return {
      distanceMeters: route.distanceMeters,
      durationSeconds: RoutesMapper.parseDuration(route.duration),
    };
  }

  public static locationToWaypoint(location: Location): RawWaypoint {
    if ('address' in location) {
      return { address: location.address };
    }
    return {
      location: {
        latLng: {
          latitude: location.coordinates.latitude,
          longitude: location.coordinates.longitude,
        },
      },
    };
  }

  private static parseDuration(duration: string): number {
    return parseInt(duration.replace('s', ''), 10);
  }
}
