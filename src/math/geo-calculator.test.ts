import { describe, expect, it } from 'vitest';
import { GeoCalculator } from './geo-calculator.js';

const berlin = { latitude: 52.520008, longitude: 13.404954 };
const hamburg = { latitude: 53.551086, longitude: 9.993682 };
const lisbon = { latitude: 38.716772, longitude: -9.142383 };

describe('GeoCalculator', () => {
  describe('computeBearing', () => {
    it('returns 0 (north) for due-north movement', () => {
      const result = GeoCalculator.computeBearing(
        { latitude: 0, longitude: 0 },
        { latitude: 1, longitude: 0 },
      );
      expect(result).toBeCloseTo(0, 0);
    });

    it('returns 90 (east) for due-east movement', () => {
      const result = GeoCalculator.computeBearing(
        { latitude: 0, longitude: 0 },
        { latitude: 0, longitude: 1 },
      );
      expect(result).toBeCloseTo(90, 0);
    });

    it('returns bearing in 0–360 range for Berlin to Hamburg', () => {
      const result = GeoCalculator.computeBearing(berlin, hamburg);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThan(360);
      // Hamburg is northwest of Berlin
      expect(result).toBeGreaterThan(270);
      expect(result).toBeLessThan(360);
    });
  });

  describe('computeDestinationPoint', () => {
    it('returns the same point for 0 distance', () => {
      const result = GeoCalculator.computeDestinationPoint(berlin, 90, 0);
      expect(result.latitude).toBeCloseTo(berlin.latitude, 5);
      expect(result.longitude).toBeCloseTo(berlin.longitude, 5);
    });

    it('moves north when bearing is 0', () => {
      const result = GeoCalculator.computeDestinationPoint(berlin, 0, 111000);
      expect(result.latitude).toBeGreaterThan(berlin.latitude);
      expect(result.longitude).toBeCloseTo(berlin.longitude, 1);
    });

    it('round-trips with computeBearing and linear distance', () => {
      const bearing = GeoCalculator.computeBearing(berlin, hamburg);
      const distanceMeters = 255000;
      const destination = GeoCalculator.computeDestinationPoint(berlin, bearing, distanceMeters);
      // Should land near Hamburg (~255 km NW of Berlin)
      expect(destination.latitude).toBeCloseTo(hamburg.latitude, 0);
    });
  });

  describe('computeMidpoint', () => {
    it('returns the start point when both points are identical', () => {
      const result = GeoCalculator.computeMidpoint(berlin, berlin);
      expect(result.latitude).toBeCloseTo(berlin.latitude, 5);
      expect(result.longitude).toBeCloseTo(berlin.longitude, 5);
    });

    it('returns a point between Berlin and Hamburg', () => {
      const result = GeoCalculator.computeMidpoint(berlin, hamburg);
      expect(result.latitude).toBeGreaterThan(Math.min(berlin.latitude, hamburg.latitude));
      expect(result.latitude).toBeLessThan(Math.max(berlin.latitude, hamburg.latitude));
    });

    it('is symmetric', () => {
      const r1 = GeoCalculator.computeMidpoint(berlin, hamburg);
      const r2 = GeoCalculator.computeMidpoint(hamburg, berlin);
      expect(r1.latitude).toBeCloseTo(r2.latitude, 5);
      expect(r1.longitude).toBeCloseTo(r2.longitude, 5);
    });
  });

  describe('computeBoundingBox', () => {
    it('north > south and east > west for a normal location', () => {
      const box = GeoCalculator.computeBoundingBox(berlin, 10000);
      expect(box.north).toBeGreaterThan(box.south);
      expect(box.east).toBeGreaterThan(box.west);
    });

    it('center is within the bounding box', () => {
      const box = GeoCalculator.computeBoundingBox(berlin, 50000);
      expect(berlin.latitude).toBeGreaterThan(box.south);
      expect(berlin.latitude).toBeLessThan(box.north);
      expect(berlin.longitude).toBeGreaterThan(box.west);
      expect(berlin.longitude).toBeLessThan(box.east);
    });

    it('larger radius produces larger bounding box', () => {
      const small = GeoCalculator.computeBoundingBox(berlin, 10000);
      const large = GeoCalculator.computeBoundingBox(berlin, 100000);
      expect(large.north - large.south).toBeGreaterThan(small.north - small.south);
    });
  });

  describe('decimalToDms', () => {
    it('converts positive latitude to N direction', () => {
      const result = GeoCalculator.decimalToDms(52.52, 'lat');
      expect(result.direction).toBe('N');
      expect(result.degrees).toBe(52);
      expect(result.minutes).toBe(31);
    });

    it('converts negative latitude to S direction', () => {
      const result = GeoCalculator.decimalToDms(-33.87, 'lat');
      expect(result.direction).toBe('S');
      expect(result.degrees).toBe(33);
    });

    it('converts positive longitude to E direction', () => {
      const result = GeoCalculator.decimalToDms(13.405, 'lon');
      expect(result.direction).toBe('E');
    });

    it('converts negative longitude to W direction', () => {
      const result = GeoCalculator.decimalToDms(-9.14, 'lon');
      expect(result.direction).toBe('W');
    });
  });

  describe('dmsToDecimal', () => {
    it('converts N DMS back to positive decimal', () => {
      const result = GeoCalculator.dmsToDecimal({
        degrees: 52,
        minutes: 31,
        seconds: 12,
        direction: 'N',
      });
      expect(result).toBeCloseTo(52.52, 1);
    });

    it('converts S DMS to negative decimal', () => {
      const result = GeoCalculator.dmsToDecimal({
        degrees: 33,
        minutes: 52,
        seconds: 12,
        direction: 'S',
      });
      expect(result).toBeLessThan(0);
    });

    it('converts W DMS to negative decimal', () => {
      const result = GeoCalculator.dmsToDecimal({
        degrees: 9,
        minutes: 8,
        seconds: 33,
        direction: 'W',
      });
      expect(result).toBeLessThan(0);
    });

    it('round-trips with decimalToDms', () => {
      const original = 52.520008;
      const dms = GeoCalculator.decimalToDms(original, 'lat');
      const back = GeoCalculator.dmsToDecimal(dms);
      expect(back).toBeCloseTo(original, 4);
    });
  });

  describe('computeSunTimes', () => {
    it('returns sunrise before sunset', () => {
      const date = new Date('2024-06-21T00:00:00Z');
      const { sunrise, sunset } = GeoCalculator.computeSunTimesOrFail(berlin, date);
      expect(sunrise.getTime()).toBeLessThan(sunset.getTime());
    });

    it('returns plausible sunrise and sunset for Berlin on summer solstice (±30 min)', () => {
      const date = new Date('2024-06-21T00:00:00Z');
      const { sunrise, sunset } = GeoCalculator.computeSunTimesOrFail(berlin, date);

      // Berlin ~02:43 UTC sunrise, ~19:09 UTC sunset on June 21
      const sunriseHour = sunrise.getUTCHours() + sunrise.getUTCMinutes() / 60;
      const sunsetHour = sunset.getUTCHours() + sunset.getUTCMinutes() / 60;
      expect(sunriseHour).toBeGreaterThan(2.2);
      expect(sunriseHour).toBeLessThan(3.2);
      expect(sunsetHour).toBeGreaterThan(18.7);
      expect(sunsetHour).toBeLessThan(19.7);
    });

    it('returns plausible sunrise and sunset for Lisbon on winter solstice (±30 min)', () => {
      const date = new Date('2024-12-21T00:00:00Z');
      const { sunrise, sunset } = GeoCalculator.computeSunTimesOrFail(lisbon, date);

      // Lisbon ~07:53 UTC sunrise, ~17:00 UTC sunset on Dec 21
      const sunriseHour = sunrise.getUTCHours() + sunrise.getUTCMinutes() / 60;
      const sunsetHour = sunset.getUTCHours() + sunset.getUTCMinutes() / 60;
      expect(sunriseHour).toBeGreaterThan(7.3);
      expect(sunriseHour).toBeLessThan(8.3);
      expect(sunsetHour).toBeGreaterThan(16.5);
      expect(sunsetHour).toBeLessThan(17.5);
    });
  });

  describe('computeSunTimes in polar regions', () => {
    const tromso = { latitude: 69.65, longitude: 18.96 };

    it('returns undefined during polar night', () => {
      const result = GeoCalculator.computeSunTimes(tromso, new Date('2024-12-21T00:00:00Z'));

      expect(result).toBeUndefined();
    });

    it('returns undefined during midnight sun', () => {
      const result = GeoCalculator.computeSunTimes(tromso, new Date('2024-06-21T00:00:00Z'));

      expect(result).toBeUndefined();
    });

    it('returns sun times outside the polar season', () => {
      const result = GeoCalculator.computeSunTimes(tromso, new Date('2024-03-20T00:00:00Z'));

      expect(result).toBeDefined();
    });
  });

  describe('computeSunTimesOrFail', () => {
    it('returns sun times when the sun rises and sets', () => {
      const result = GeoCalculator.computeSunTimesOrFail(berlin, new Date('2024-06-21T00:00:00Z'));

      expect(result.sunrise.getTime()).toBeLessThan(result.sunset.getTime());
    });

    it('throws a descriptive error during polar night', () => {
      expect(() =>
        GeoCalculator.computeSunTimesOrFail(
          { latitude: 69.65, longitude: 18.96 },
          new Date('2024-12-21T00:00:00Z'),
        ),
      ).toThrow(
        'Failed to compute sun times: the sun does not rise or set at 69.65,18.96 on 2024-12-21',
      );
    });
  });

  describe('computeSlope', () => {
    it('returns 0 for flat terrain', () => {
      expect(GeoCalculator.computeSlope(1000, 0)).toBe(0);
    });

    it('returns positive percentage for uphill', () => {
      expect(GeoCalculator.computeSlope(1000, 100)).toBe(10);
    });

    it('returns negative percentage for downhill', () => {
      expect(GeoCalculator.computeSlope(1000, -100)).toBe(-10);
    });
  });

  describe('estimateHikingTime', () => {
    it('returns 120 minutes for 10 km flat', () => {
      expect(GeoCalculator.estimateHikingTime(10000, 0)).toBe(120);
    });

    it('returns 60 minutes for 600 m elevation gain with no horizontal distance', () => {
      expect(GeoCalculator.estimateHikingTime(0, 600)).toBe(60);
    });

    it('adds horizontal and vertical components', () => {
      // 10 km + 600 m gain = 2h + 1h = 180 min
      expect(GeoCalculator.estimateHikingTime(10000, 600)).toBe(180);
    });
  });

  describe('estimateHikingTimeTobler', () => {
    it('returns positive time for flat segment', () => {
      const result = GeoCalculator.estimateHikingTimeTobler([
        { distanceMeters: 5000, slopePercent: 0 },
      ]);
      expect(result).toBeGreaterThan(0);
    });

    it('returns faster time for slight downhill (-5%) than flat', () => {
      const flat = GeoCalculator.estimateHikingTimeTobler([
        { distanceMeters: 5000, slopePercent: 0 },
      ]);
      const downhill = GeoCalculator.estimateHikingTimeTobler([
        { distanceMeters: 5000, slopePercent: -5 },
      ]);
      expect(downhill).toBeLessThan(flat);
    });

    it('sums time across multiple segments', () => {
      const single = GeoCalculator.estimateHikingTimeTobler([
        { distanceMeters: 10000, slopePercent: 0 },
      ]);
      const split = GeoCalculator.estimateHikingTimeTobler([
        { distanceMeters: 5000, slopePercent: 0 },
        { distanceMeters: 5000, slopePercent: 0 },
      ]);
      expect(split).toBeCloseTo(single, 5);
    });

    it('returns 0 for empty segments array', () => {
      expect(GeoCalculator.estimateHikingTimeTobler([])).toBe(0);
    });
  });

  describe('estimateCalories', () => {
    it('returns positive calories for any movement', () => {
      expect(GeoCalculator.estimateCalories(70, 10000, 0)).toBeGreaterThan(0);
    });

    it('scales with body weight', () => {
      const light = GeoCalculator.estimateCalories(50, 10000, 500);
      const heavy = GeoCalculator.estimateCalories(90, 10000, 500);
      expect(heavy).toBeGreaterThan(light);
    });

    it('adds elevation component on top of horizontal', () => {
      const flat = GeoCalculator.estimateCalories(70, 10000, 0);
      const climb = GeoCalculator.estimateCalories(70, 10000, 500);
      expect(climb).toBeGreaterThan(flat);
    });
  });

  describe('decimalToUtm and utmToDecimal', () => {
    it('places western Norway (Bergen) in the exception zone 32V', () => {
      const utm = GeoCalculator.decimalToUtm({ latitude: 60.39, longitude: 5.32 });
      expect(utm.zone).toBe(32);
      expect(utm.band).toBe('V');
    });

    it('round-trips Bergen through the exception zone 32V', () => {
      const bergen = { latitude: 60.39, longitude: 5.32 };
      const back = GeoCalculator.utmToDecimal(GeoCalculator.decimalToUtm(bergen));
      expect(back.latitude).toBeCloseTo(bergen.latitude, 4);
      expect(back.longitude).toBeCloseTo(bergen.longitude, 4);
    });

    it.each([
      [4, 31],
      [10, 33],
      [15.65, 33],
      [25, 35],
      [40, 37],
    ])('places Svalbard longitude %d in zone %d', (longitude, zone) => {
      const utm = GeoCalculator.decimalToUtm({ latitude: 78.22, longitude });
      expect(utm.zone).toBe(zone);
      expect(utm.band).toBe('X');
    });

    it('places longitude 180 in zone 60', () => {
      const utm = GeoCalculator.decimalToUtm({ latitude: 0, longitude: 180 });
      expect(utm.zone).toBe(60);
    });

    it('keeps the regular zone outside the Norway exception', () => {
      const utm = GeoCalculator.decimalToUtm({ latitude: 55.5, longitude: 5.32 });
      expect(utm.zone).toBe(31);
    });

    it('places Berlin in zone 33U', () => {
      const utm = GeoCalculator.decimalToUtm(berlin);
      expect(utm.zone).toBe(33);
      expect(utm.band).toBe('U');
    });

    it('places Lisbon in zone 29S', () => {
      const utm = GeoCalculator.decimalToUtm(lisbon);
      expect(utm.zone).toBe(29);
      expect(utm.band).toBe('S');
    });

    it('round-trips decimal → UTM → decimal within 1 meter', () => {
      const utm = GeoCalculator.decimalToUtm(berlin);
      const back = GeoCalculator.utmToDecimal(utm);
      expect(back.latitude).toBeCloseTo(berlin.latitude, 4);
      expect(back.longitude).toBeCloseTo(berlin.longitude, 4);
    });

    it('round-trips for southern hemisphere coordinate', () => {
      const sydney = { latitude: -33.87, longitude: 151.21 };
      const utm = GeoCalculator.decimalToUtm(sydney);
      const back = GeoCalculator.utmToDecimal(utm);
      expect(back.latitude).toBeCloseTo(sydney.latitude, 4);
      expect(back.longitude).toBeCloseTo(sydney.longitude, 4);
    });
  });

  describe('computePolygonArea', () => {
    // Rough square ~111km × ~111km ≈ ~12,000 km²
    const roughSquare = [
      { latitude: 51.0, longitude: 13.0 },
      { latitude: 51.0, longitude: 14.0 },
      { latitude: 52.0, longitude: 14.0 },
      { latitude: 52.0, longitude: 13.0 },
    ];

    it('returns area in square meters', () => {
      const area = GeoCalculator.computePolygonArea(roughSquare);
      expect(area).toBeGreaterThan(0);
    });

    it('returns roughly correct area for a 1°×1° box at 51°N', () => {
      const area = GeoCalculator.computePolygonArea(roughSquare);
      // ~7,700 km² at 51°N (cos(51°) ≈ 0.629)
      expect(area).toBeGreaterThan(7_000_000_000);
      expect(area).toBeLessThan(8_500_000_000);
    });

    it('returns 0 for empty polygon', () => {
      expect(GeoCalculator.computePolygonArea([])).toBe(0);
    });
  });

  describe('isPointInPolygon', () => {
    const square = [
      { latitude: 51.0, longitude: 13.0 },
      { latitude: 51.0, longitude: 14.0 },
      { latitude: 52.0, longitude: 14.0 },
      { latitude: 52.0, longitude: 13.0 },
    ];

    it('returns true for a point inside the polygon', () => {
      expect(GeoCalculator.isPointInPolygon({ latitude: 51.5, longitude: 13.5 }, square)).toBe(
        true,
      );
    });

    it('returns false for a point outside the polygon', () => {
      expect(GeoCalculator.isPointInPolygon({ latitude: 50.0, longitude: 13.5 }, square)).toBe(
        false,
      );
    });

    it('returns false for an empty polygon', () => {
      expect(GeoCalculator.isPointInPolygon({ latitude: 51.5, longitude: 13.5 }, [])).toBe(false);
    });
  });

  describe('computePolygonCentroid', () => {
    it('returns the center of a symmetric square', () => {
      const square = [
        { latitude: 0.0, longitude: 0.0 },
        { latitude: 0.0, longitude: 2.0 },
        { latitude: 2.0, longitude: 2.0 },
        { latitude: 2.0, longitude: 0.0 },
      ];

      const centroid = GeoCalculator.computePolygonCentroid(square);

      expect(centroid.latitude).toBeCloseTo(1.0, 4);
      expect(centroid.longitude).toBeCloseTo(1.0, 4);
    });

    it('returns the correct centroid for a triangle', () => {
      const triangle = [
        { latitude: 0.0, longitude: 0.0 },
        { latitude: 0.0, longitude: 3.0 },
        { latitude: 3.0, longitude: 0.0 },
      ];

      const centroid = GeoCalculator.computePolygonCentroid(triangle);

      expect(centroid.latitude).toBeCloseTo(1.0, 4);
      expect(centroid.longitude).toBeCloseTo(1.0, 4);
    });
  });
});
