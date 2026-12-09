import type { Coordinates } from '../shared/index.js';
import type {
  BoundingBox,
  DmsCoordinate,
  HikingSegment,
  Polygon,
  SunTimes,
  UtmCoordinate,
} from './math.types.js';

const EARTH_RADIUS_METERS = 6371000;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

const UTM_A = 6378137.0;
const UTM_E2 = 0.00669437999014;
const UTM_E2_PRIME = UTM_E2 / (1 - UTM_E2);
const UTM_K0 = 0.9996;

export class GeoCalculator {
  public static computeBearing(from: Coordinates, to: Coordinates): number {
    const lat1 = from.latitude * DEG_TO_RAD;
    const lat2 = to.latitude * DEG_TO_RAD;
    const dLon = (to.longitude - from.longitude) * DEG_TO_RAD;

    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

    return (Math.atan2(y, x) * RAD_TO_DEG + 360) % 360;
  }

  public static computeDestinationPoint(
    start: Coordinates,
    bearingDegrees: number,
    distanceMeters: number,
  ): Coordinates {
    const d = distanceMeters / EARTH_RADIUS_METERS;
    const bearing = bearingDegrees * DEG_TO_RAD;
    const lat1 = start.latitude * DEG_TO_RAD;
    const lon1 = start.longitude * DEG_TO_RAD;

    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(bearing),
    );
    const lon2 =
      lon1 +
      Math.atan2(
        Math.sin(bearing) * Math.sin(d) * Math.cos(lat1),
        Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
      );

    return {
      latitude: lat2 * RAD_TO_DEG,
      longitude: ((lon2 * RAD_TO_DEG + 540) % 360) - 180,
    };
  }

  public static computeMidpoint(from: Coordinates, to: Coordinates): Coordinates {
    const lat1 = from.latitude * DEG_TO_RAD;
    const lat2 = to.latitude * DEG_TO_RAD;
    const lon1 = from.longitude * DEG_TO_RAD;
    const dLon = (to.longitude - from.longitude) * DEG_TO_RAD;

    const bx = Math.cos(lat2) * Math.cos(dLon);
    const by = Math.cos(lat2) * Math.sin(dLon);

    const lat3 = Math.atan2(
      Math.sin(lat1) + Math.sin(lat2),
      Math.sqrt((Math.cos(lat1) + bx) ** 2 + by ** 2),
    );
    const lon3 = lon1 + Math.atan2(by, Math.cos(lat1) + bx);

    return {
      latitude: lat3 * RAD_TO_DEG,
      longitude: ((lon3 * RAD_TO_DEG + 540) % 360) - 180,
    };
  }

  public static computeBoundingBox(center: Coordinates, radiusMeters: number): BoundingBox {
    const latDelta = (radiusMeters / EARTH_RADIUS_METERS) * RAD_TO_DEG;
    const lonDelta = latDelta / Math.cos(center.latitude * DEG_TO_RAD);

    return {
      north: center.latitude + latDelta,
      south: center.latitude - latDelta,
      east: center.longitude + lonDelta,
      west: center.longitude - lonDelta,
    };
  }

  public static decimalToDms(decimal: number, axis: 'lat' | 'lon'): DmsCoordinate {
    const absolute = Math.abs(decimal);
    const degrees = Math.floor(absolute);
    const minutesFloat = (absolute - degrees) * 60;
    const minutes = Math.floor(minutesFloat);
    const seconds = (minutesFloat - minutes) * 60;

    const direction = axis === 'lat' ? (decimal >= 0 ? 'N' : 'S') : decimal >= 0 ? 'E' : 'W';

    return { degrees, minutes, seconds, direction };
  }

  public static dmsToDecimal(dms: DmsCoordinate): number {
    const decimal = dms.degrees + dms.minutes / 60 + dms.seconds / 3600;
    return dms.direction === 'S' || dms.direction === 'W' ? -decimal : decimal;
  }

  public static computeSunTimes(coordinates: Coordinates, date: Date): SunTimes | undefined {
    const { latitude, longitude } = coordinates;

    const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
    const dayOfYear = Math.ceil((date.getTime() - startOfYear) / 86400000);

    // Day angle (radians)
    const B = (360 / 365) * (dayOfYear - 81) * DEG_TO_RAD;

    // Solar declination
    const declination = Math.asin(Math.sin(23.45 * DEG_TO_RAD) * Math.sin(B));

    // Equation of time (minutes)
    const eqT = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

    // Solar noon in UTC hours
    const solarNoonUtc = 12 - (4 * longitude + eqT) / 60;

    // Hour angle at sunrise/sunset
    const latRad = latitude * DEG_TO_RAD;
    const cosH = -Math.tan(latRad) * Math.tan(declination);
    if (cosH > 1 || cosH < -1) {
      return undefined;
    }
    const H = Math.acos(cosH) * RAD_TO_DEG;

    const sunriseUtc = solarNoonUtc - H / 15;
    const sunsetUtc = solarNoonUtc + H / 15;

    const utcHoursToDate = (hours: number): Date => {
      const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
      return new Date(midnight + hours * 3600000);
    };

    return {
      sunrise: utcHoursToDate(sunriseUtc),
      sunset: utcHoursToDate(sunsetUtc),
    };
  }

  public static computeSunTimesOrFail(coordinates: Coordinates, date: Date): SunTimes {
    const result = GeoCalculator.computeSunTimes(coordinates, date);
    if (result === undefined) {
      throw new Error(
        `Failed to compute sun times: the sun does not rise or set at ${coordinates.latitude},${coordinates.longitude} on ${date.toISOString().slice(0, 10)} (polar night or midnight sun)`,
      );
    }
    return result;
  }

  public static computeSlope(horizontalMeters: number, elevationDeltaMeters: number): number {
    return (elevationDeltaMeters / horizontalMeters) * 100;
  }

  public static estimateHikingTime(distanceMeters: number, elevationGainMeters: number): number {
    const hoursByDistance = distanceMeters / 5000;
    const hoursByElevation = elevationGainMeters / 600;
    return (hoursByDistance + hoursByElevation) * 60;
  }

  public static estimateHikingTimeTobler(segments: HikingSegment[]): number {
    let totalMinutes = 0;
    for (const segment of segments) {
      const slope = segment.slopePercent / 100;
      const speedKmh = 6 * Math.exp(-3.5 * Math.abs(slope + 0.05));
      totalMinutes += (segment.distanceMeters / 1000 / speedKmh) * 60;
    }
    return totalMinutes;
  }

  public static estimateCalories(
    weightKg: number,
    distanceMeters: number,
    elevationGainMeters: number,
  ): number {
    return weightKg * (distanceMeters / 1000) + weightKg * 0.008 * elevationGainMeters;
  }

  public static decimalToUtm(coordinates: Coordinates): UtmCoordinate {
    const { latitude, longitude } = coordinates;
    const latRad = latitude * DEG_TO_RAD;
    const zone = GeoCalculator.getUtmZone(latitude, longitude);
    const band = GeoCalculator.getUtmBand(latitude);
    const lon0 = ((zone - 1) * 6 - 180 + 3) * DEG_TO_RAD;

    const N = UTM_A / Math.sqrt(1 - UTM_E2 * Math.sin(latRad) ** 2);
    const T = Math.tan(latRad) ** 2;
    const C = UTM_E2_PRIME * Math.cos(latRad) ** 2;
    const A = Math.cos(latRad) * (longitude * DEG_TO_RAD - lon0);

    const utmE2Sq = UTM_E2 ** 2;
    const utmE2Cu = UTM_E2 ** 3;
    const M =
      UTM_A *
      ((1 - UTM_E2 / 4 - (3 * utmE2Sq) / 64 - (5 * utmE2Cu) / 256) * latRad -
        ((3 * UTM_E2) / 8 + (3 * utmE2Sq) / 32 + (45 * utmE2Cu) / 1024) * Math.sin(2 * latRad) +
        ((15 * utmE2Sq) / 256 + (45 * utmE2Cu) / 1024) * Math.sin(4 * latRad) -
        ((35 * utmE2Cu) / 3072) * Math.sin(6 * latRad));

    const easting =
      UTM_K0 *
        N *
        (A +
          ((1 - T + C) * A ** 3) / 6 +
          ((5 - 18 * T + T ** 2 + 72 * C - 58 * UTM_E2_PRIME) * A ** 5) / 120) +
      500000;

    let northing =
      UTM_K0 *
      (M +
        N *
          Math.tan(latRad) *
          (A ** 2 / 2 +
            ((5 - T + 9 * C + 4 * C ** 2) * A ** 4) / 24 +
            ((61 - 58 * T + T ** 2 + 600 * C - 330 * UTM_E2_PRIME) * A ** 6) / 720));

    if (latitude < 0) {
      northing += 10000000;
    }

    return { easting, northing, zone, band };
  }

  public static utmToDecimal(utm: UtmCoordinate): Coordinates {
    const { easting, northing, zone, band } = utm;
    const x = easting - 500000;
    const y = 'CDEFGHJKLM'.includes(band) ? northing - 10000000 : northing;
    const lon0 = ((zone - 1) * 6 - 180 + 3) * DEG_TO_RAD;

    const M = y / UTM_K0;
    const mu = M / (UTM_A * (1 - UTM_E2 / 4 - (3 * UTM_E2 ** 2) / 64 - (5 * UTM_E2 ** 3) / 256));

    const e1 = (1 - Math.sqrt(1 - UTM_E2)) / (1 + Math.sqrt(1 - UTM_E2));
    const phi1 =
      mu +
      ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
      ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
      ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) +
      ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);

    const N1 = UTM_A / Math.sqrt(1 - UTM_E2 * Math.sin(phi1) ** 2);
    const T1 = Math.tan(phi1) ** 2;
    const C1 = UTM_E2_PRIME * Math.cos(phi1) ** 2;
    const R1 = (UTM_A * (1 - UTM_E2)) / (1 - UTM_E2 * Math.sin(phi1) ** 2) ** 1.5;
    const D = x / (N1 * UTM_K0);

    const lat =
      phi1 -
      ((N1 * Math.tan(phi1)) / R1) *
        (D ** 2 / 2 -
          ((5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * UTM_E2_PRIME) * D ** 4) / 24 +
          ((61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * UTM_E2_PRIME - 3 * C1 ** 2) * D ** 6) /
            720);

    const lon =
      lon0 +
      (D -
        ((1 + 2 * T1 + C1) * D ** 3) / 6 +
        ((5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * UTM_E2_PRIME + 24 * T1 ** 2) * D ** 5) / 120) /
        Math.cos(phi1);

    return { latitude: lat * RAD_TO_DEG, longitude: lon * RAD_TO_DEG };
  }

  public static computePolygonArea(polygon: Polygon): number {
    // Spherical shoelace (Chamberlain & Duquette 2007) — accurate up to ~1000 km scale
    let area = 0;
    const n = polygon.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const current = polygon[i];
      const next = polygon[j];
      if (current === undefined || next === undefined) {
        continue;
      }
      const lon1 = current.longitude * DEG_TO_RAD;
      const lat1 = current.latitude * DEG_TO_RAD;
      const lon2 = next.longitude * DEG_TO_RAD;
      const lat2 = next.latitude * DEG_TO_RAD;
      area += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
    }
    return Math.abs((area * EARTH_RADIUS_METERS ** 2) / 2);
  }

  public static isPointInPolygon(point: Coordinates, polygon: Polygon): boolean {
    const { latitude: py, longitude: px } = point;
    let inside = false;
    const n = polygon.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const pi = polygon[i];
      const pj = polygon[j];
      if (pi === undefined || pj === undefined) {
        continue;
      }
      const yi = pi.latitude;
      const xi = pi.longitude;
      const yj = pj.latitude;
      const xj = pj.longitude;
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  public static computePolygonCentroid(polygon: Polygon): Coordinates {
    let area = 0;
    let cx = 0;
    let cy = 0;
    const n = polygon.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const pi = polygon[i];
      const pj = polygon[j];
      if (pi === undefined || pj === undefined) {
        continue;
      }
      const cross = pi.longitude * pj.latitude - pj.longitude * pi.latitude;
      area += cross;
      cx += (pi.longitude + pj.longitude) * cross;
      cy += (pi.latitude + pj.latitude) * cross;
    }
    area /= 2;
    return { latitude: cy / (6 * area), longitude: cx / (6 * area) };
  }

  private static getUtmZone(latitude: number, longitude: number): number {
    if (latitude >= 56 && latitude < 64 && longitude >= 3 && longitude < 12) {
      return 32;
    }
    if (latitude >= 72 && latitude < 84 && longitude >= 0 && longitude < 42) {
      if (longitude < 9) return 31;
      if (longitude < 21) return 33;
      if (longitude < 33) return 35;
      return 37;
    }
    return Math.min(Math.floor((longitude + 180) / 6) + 1, 60);
  }

  private static getUtmBand(latitude: number): string {
    if (latitude >= 72) return 'X';
    const bands = 'CDEFGHJKLMNPQRSTUVWX';
    const index = Math.floor((latitude + 80) / 8);
    return bands.charAt(Math.max(0, index)) !== '' ? bands.charAt(Math.max(0, index)) : 'N';
  }
}
