# lib-geo

TypeScript library for geo utilities: routing, geocoding, straight-line math, distance matrices, elevation, and hiking calculations. Uses Google Maps APIs where needed; pure math where no API is required.

## Google API Setup

### Which APIs to enable

In the [Google Cloud Console](https://console.cloud.google.com/apis/library), enable the following APIs for your project:

| API | Used by | Billed per |
| --- | --- | --- |
| **Routes API** | `RoutesService.computeRoute()` | Route computed |
| **Geocoding API** | `GeocodingService.geocode()` / `.reverseGeocode()` | Request |
| **Distance Matrix API** | `DistanceMatrixService.computeMatrix()` | Element (origins × destinations) |
| **Elevation API** | `ElevationService.getElevation()` / `.getElevationProfile()` | Request |
| **Places API (New)** | `PlacesService.searchNearby()` | Request |

**OpenRouteService** (free, no billing required):

| API | Used by | Free limit |
| --- | --- | --- |
| **Isochrones API** | `IsochroneService.getIsochrone()` / `.getIsochrones()` | 2000 requests/day |

Get a free API key at [openrouteservice.org](https://openrouteservice.org/dev/#/signup). No credit card required.

`GeoCalculator` and `RoutesService.computeLinearDistance()` are pure math — no API required, no billing.

### Getting an API key

1. Open [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
2. Click **Create Credentials → API key**
3. Restrict the key to the four APIs above (optional but recommended)
4. Optionally add IP or referrer restrictions

The API key is a single string used for all four services:

```ts
const apiKey = process.env.GOOGLE_MAPS_API_KEY;

const routes    = RoutesService.createInstance(apiKey);
const geocoding = GeocodingService.createInstance(apiKey);
const matrix    = DistanceMatrixService.createInstance(apiKey);
const elevation = ElevationService.createInstance(apiKey);
```

Store it in an environment variable, never commit it to source control.

### Billing

All four APIs require a billing account. Google provides a **$200/month free credit** that covers:

- ~40,000 geocoding requests
- ~40,000 elevation requests
- ~40,000 distance matrix elements
- ~10,000 routes

See [Google Maps Platform pricing](https://mapsplatform.google.com/pricing/) for current rates.

## Installation

```bash
npm install @oliverlorenz/lib-geo
```

The package is ESM-only and requires Node.js ≥ 22:

```ts
import { RoutesService, GeoCalculator } from '@oliverlorenz/lib-geo';
```

## Migrating from 1.x to 2.x

- **ESM-only:** use `import { … } from '@oliverlorenz/lib-geo'`. `require()` only works on Node.js ≥ 22.12 (`require(esm)`); on older versions switch to ESM or use `await import('@oliverlorenz/lib-geo')`.
- **`GeoCalculator.computeSunTimes()`** returns `SunTimes | undefined`: `undefined` during polar night or midnight sun. Use `computeSunTimesOrFail()` to keep a non-optional result (it throws in those cases).
- **API errors throw** (since 1.0.1): Geocoding, Elevation and Distance Matrix throw on statuses like `REQUEST_DENIED` or `OVER_QUERY_LIMIT` instead of returning `undefined`. See [Error handling](#error-handling).

## Usage

### Routes — distances and travel times

Uses the [Google Routes API v2](https://developers.google.com/maps/documentation/routes).

```ts
import { RoutesService } from '@oliverlorenz/lib-geo';

const service = RoutesService.createInstance('YOUR_API_KEY');

// Both address strings and coordinates are accepted as origin/destination
const route = await service.computeRoute(
  { address: 'Berlin, Germany' },
  { coordinates: { latitude: 53.5511, longitude: 9.9937 } },
  'DRIVE',
);

if (route !== undefined) {
  console.log(route.distanceMeters);  // e.g. 288000
  console.log(route.durationSeconds); // e.g. 9000
}

// Throws if no route is returned
const route2 = await service.computeRouteOrFail(
  { address: 'Berlin, Germany' },
  { address: 'Hamburg, Germany' },
  'TRANSIT',
);
```

**Travel modes:** `'DRIVE'` | `'BICYCLE'` | `'WALK'` | `'TWO_WHEELER'` | `'TRANSIT'`

#### Straight-line distance (Luftlinie)

No API call required — computed locally via the Haversine formula:

```ts
const distance = service.computeLinearDistance(
  { latitude: 52.520008, longitude: 13.404954 }, // Berlin
  { latitude: 53.551086, longitude: 9.993682 },  // Hamburg
);
// ~255000 meters
```

**Location types:**

```ts
// Address string
{ address: string }

// Coordinates
{ coordinates: { latitude: number; longitude: number } }
```

**Result type:**

```ts
type RouteResult = {
  distanceMeters: number;
  durationSeconds: number;
};
```

### Geocoding — address ↔ coordinates

Uses the [Google Geocoding API](https://developers.google.com/maps/documentation/geocoding).

```ts
import { GeocodingService } from '@oliverlorenz/lib-geo';

const service = GeocodingService.createInstance('YOUR_API_KEY');

// Forward geocoding: address → coordinates
const result = await service.geocode('Berlin, Germany');
console.log(result?.coordinates); // { latitude: 52.52, longitude: 13.405 }

// Reverse geocoding: coordinates → address
const result2 = await service.reverseGeocode({ latitude: 52.52, longitude: 13.405 });
console.log(result2?.formattedAddress); // 'Berlin, Germany'

// OrFail variants throw instead of returning undefined
const result3 = await service.geocodeOrFail('Berlin, Germany');
const result4 = await service.reverseGeocodeOrFail({ latitude: 52.52, longitude: 13.405 });
```

**Result type:**

```ts
type GeocodingResult = {
  formattedAddress: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
};
```

### Distance Matrix — n Origins × m Destinations

Uses the [Google Distance Matrix API](https://developers.google.com/maps/documentation/distance-matrix).

```ts
import { DistanceMatrixService } from '@oliverlorenz/lib-geo';

const service = DistanceMatrixService.createInstance('YOUR_API_KEY');

const matrix = await service.computeMatrix(
  [{ address: 'Berlin, Germany' }, { address: 'Hamburg, Germany' }],
  [{ address: 'Munich, Germany' }, { address: 'Cologne, Germany' }],
  'DRIVE',
);

// matrix[originIndex][destinationIndex]
console.log(matrix?.[0]?.[0]?.distanceMeters);  // Berlin → Munich distance
console.log(matrix?.[0]?.[0]?.durationSeconds); // Berlin → Munich duration
```

Cells are `undefined` when no route exists between origin and destination.

### Isochrones — reachable area within time or distance

Uses the [OpenRouteService Isochrones API](https://openrouteservice.org/dev/#/api-docs/v2/isochrones/{profile}/post) — free, no billing required.

```ts
import { IsochroneService } from '@oliverlorenz/lib-geo';

const service = IsochroneService.createInstance('YOUR_ORS_API_KEY');

// Area reachable within 15 minutes on foot
const isochrone = await service.getIsochrone(
  { latitude: 52.52, longitude: 13.405 },
  900,  // seconds
  'foot-walking',
);

console.log(isochrone?.polygon);    // Coordinates[] — outer boundary
console.log(isochrone?.rangeValue); // 900
console.log(isochrone?.center);     // { latitude: 52.52, longitude: 13.405 }

// Multiple shells: 5, 10, 15 minutes by bike
const shells = await service.getIsochrones(
  { latitude: 52.52, longitude: 13.405 },
  [300, 600, 900],
  'cycling-regular',
);

// Distance-based (meters instead of seconds)
const walkable = await service.getIsochrone(
  { latitude: 52.52, longitude: 13.405 },
  2000,  // meters
  'foot-hiking',
  { rangeType: 'distance' },
);

// OrFail variants throw instead of returning undefined
const area = await service.getIsochroneOrFail(...);
const areas = await service.getIsochronesOrFail(...);
```

**Profiles:** `'driving-car'` | `'driving-hgv'` | `'cycling-regular'` | `'cycling-road'` | `'cycling-mountain'` | `'cycling-electric'` | `'foot-walking'` | `'foot-hiking'` | `'wheelchair'`

**Result type:**

```ts
type IsochroneResult = {
  rangeValue: number;       // seconds (time) or meters (distance)
  center: Coordinates;
  polygon: Coordinates[];   // outer boundary of the reachable area
};
```

The `polygon` coordinates can be passed directly to `GeoCalculator.isPointInPolygon()` or `GeoCalculator.computePolygonArea()`.

### Places — nearby search

Uses the [Google Places API (New)](https://developers.google.com/maps/documentation/places/web-service/nearby-search).

```ts
import { PlacesService } from '@oliverlorenz/lib-geo';

const service = PlacesService.createInstance('YOUR_API_KEY');

// Find supermarkets within 500m, sorted by distance
const places = await service.searchNearby(
  { latitude: 52.52, longitude: 13.405 },
  500,
  { types: ['supermarket'] },
);

places?.forEach((p) => {
  console.log(p.name);             // 'REWE'
  console.log(p.formattedAddress); // 'Musterstraße 1, 10115 Berlin'
  console.log(p.coordinates);      // { latitude: 52.52, longitude: 13.405 }
  console.log(p.rating);           // 4.2
});

// OrFail variant throws instead of returning undefined
const places2 = await service.searchNearbyOrFail(
  { latitude: 52.52, longitude: 13.405 },
  1000,
  { types: ['restaurant'], maxResults: 5, rankBy: 'POPULARITY' },
);
```

**Options:**

```ts
type NearbySearchOptions = {
  types?: string[];       // Google place types, e.g. 'supermarket', 'restaurant', 'pharmacy'
  maxResults?: number;    // 1–20, default: API default (20)
  rankBy?: 'DISTANCE' | 'POPULARITY'; // default: 'DISTANCE'
};
```

**Common place types:** `supermarket`, `restaurant`, `pharmacy`, `hospital`, `gas_station`, `atm`, `parking`, `lodging`, `cafe`, `bakery`, `gym`. Full list: [Place Types](https://developers.google.com/maps/documentation/places/web-service/place-types).

**Result type:**

```ts
type PlaceResult = {
  id: string;
  name: string;
  formattedAddress: string;
  coordinates: Coordinates;
  types: string[];
  rating: number | undefined;
  userRatingCount: number | undefined;
};
```

### Elevation — height at a point or along a path

Uses the [Google Elevation API](https://developers.google.com/maps/documentation/elevation).

```ts
import { ElevationService } from '@oliverlorenz/lib-geo';

const service = ElevationService.createInstance('YOUR_API_KEY');

// Elevation at a single coordinate (meters above sea level)
const elevation = await service.getElevation({ latitude: 52.52, longitude: 13.405 });
// e.g. 34.5

// Elevation profile along a path
const profile = await service.getElevationProfile([
  { latitude: 47.42, longitude: 10.98 }, // Oberstdorf
  { latitude: 47.55, longitude: 10.75 }, // Immenstadt
]);

if (profile !== undefined) {
  console.log(profile.stats.gainMeters);           // total ascent in meters
  console.log(profile.stats.lossMeters);           // total descent in meters
  console.log(profile.stats.maxElevationMeters);   // highest point
  console.log(profile.stats.minElevationMeters);   // lowest point
}

// OrFail variants throw instead of returning undefined
const elevation2 = await service.getElevationOrFail({ latitude: 52.52, longitude: 13.405 });
const profile2   = await service.getElevationProfileOrFail([...]);
```

**Result types:**

```ts
type ElevationPoint = {
  coordinates: Coordinates;
  elevationMeters: number;
};

type ElevationStats = {
  gainMeters: number;        // total uphill (positive)
  lossMeters: number;        // total downhill (positive)
  minElevationMeters: number;
  maxElevationMeters: number;
};

type ElevationProfile = {
  points: ElevationPoint[];
  stats: ElevationStats;
};
```

### GeoCalculator — pure math, no API key

```ts
import { GeoCalculator } from '@oliverlorenz/lib-geo';

const berlin = { latitude: 52.52, longitude: 13.405 };
const hamburg = { latitude: 53.55, longitude: 9.99 };

// Compass bearing from A to B (0–360°, clockwise from north)
GeoCalculator.computeBearing(berlin, hamburg); // ~315

// Coordinate at distance + bearing from a starting point
GeoCalculator.computeDestinationPoint(berlin, 315, 255000); // ~Hamburg

// Geographic midpoint between two coordinates
GeoCalculator.computeMidpoint(berlin, hamburg);

// Bounding box around a coordinate with a radius in meters
GeoCalculator.computeBoundingBox(berlin, 50000);
// { north, south, east, west }

// Decimal degrees ↔ degrees/minutes/seconds
GeoCalculator.decimalToDms(52.52, 'lat');   // { degrees: 52, minutes: 31, seconds: 12.03, direction: 'N' }
GeoCalculator.dmsToDecimal({ degrees: 52, minutes: 31, seconds: 12, direction: 'N' }); // 52.52

// Sunrise and sunset times for a coordinate and date (±30 min accuracy)
const sunTimes = GeoCalculator.computeSunTimes(berlin, new Date('2024-06-21'));
console.log(sunTimes?.sunrise.toISOString()); // ~2024-06-21T02:43:00Z
console.log(sunTimes?.sunset.toISOString());  // ~2024-06-21T19:09:00Z

// undefined during polar night or midnight sun; the OrFail variant throws instead
GeoCalculator.computeSunTimes({ latitude: 69.65, longitude: 18.96 }, new Date('2024-12-21')); // undefined
const { sunrise, sunset } = GeoCalculator.computeSunTimesOrFail(berlin, new Date('2024-06-21'));
```

#### Polygon operations

```ts
// Area of a polygon in square meters
const area = GeoCalculator.computePolygonArea(isochrone.polygon);
// e.g. 12_500_000 → 12.5 km²

// Is a point inside a polygon? (ray-casting algorithm)
const inside = GeoCalculator.isPointInPolygon(
  { latitude: 52.51, longitude: 13.40 },
  isochrone.polygon,
);

// Geographic centroid of a polygon
const center = GeoCalculator.computePolygonCentroid(isochrone.polygon);
```

#### Hiking calculations

```ts
// Slope gradient in percent (positive = uphill, negative = downhill)
GeoCalculator.computeSlope(1000, 100);  // 10 (%)
GeoCalculator.computeSlope(1000, -50); // -5 (%)

// Naismith's Rule: estimated hiking time in minutes
// (1h per 5 km + 1h per 600 m elevation gain)
GeoCalculator.estimateHikingTime(10000, 600); // 180 min

// Tobler's Hiking Function: time in minutes based on slope per segment
// More accurate than Naismith — accounts for slope direction and steepness
GeoCalculator.estimateHikingTimeTobler([
  { distanceMeters: 5000, slopePercent: 15 },  // uphill
  { distanceMeters: 3000, slopePercent: -8 },  // downhill
]);

// Calorie estimate based on body weight, distance, and elevation gain
GeoCalculator.estimateCalories(75, 15000, 800); // kcal

// UTM coordinate conversion (WGS84)
const utm = GeoCalculator.decimalToUtm({ latitude: 52.52, longitude: 13.405 });
// { zone: 33, band: 'U', easting: 391624, northing: 5819693 }

const coords = GeoCalculator.utmToDecimal({ zone: 33, band: 'U', easting: 391624, northing: 5819693 });
// { latitude: 52.52, longitude: 13.405 }
```

### Error handling

Every service method comes in two variants:

- The base method (e.g. `geocode()`) returns `undefined` when the API finds nothing (no route, `ZERO_RESULTS`, empty result list).
- The `OrFail` variant (e.g. `geocodeOrFail()`) throws a descriptive `Error` instead of returning `undefined`.

Both variants throw when the request itself fails:

- HTTP errors (e.g. `403`, `429`, `5xx`) are thrown by axios.
- The Geocoding, Elevation and Distance Matrix APIs report errors with HTTP 200 and a `status` field. Any status other than `OK` or `ZERO_RESULTS` (e.g. `REQUEST_DENIED` for an invalid key, `OVER_QUERY_LIMIT`) throws an `Error` like `Google Geocoding API returned status REQUEST_DENIED: The provided API key is invalid.`

### Dependency injection

All services accept an `AxiosInstance` via constructor for full control (useful for testing or custom interceptors):

```ts
import axios from 'axios';
import { RoutesService, GeocodingService } from '@oliverlorenz/lib-geo';

const axiosInstance = axios.create({ timeout: 5000 });
const routesService = new RoutesService(axiosInstance, 'YOUR_API_KEY');
const geocodingService = new GeocodingService(axiosInstance, 'YOUR_API_KEY');
```
