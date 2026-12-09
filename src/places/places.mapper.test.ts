import { describe, expect, it } from 'vitest';
import { PlacesMapper } from './places.mapper.js';

const rawPlace = (overrides?: object) => ({
  id: 'ChIJ_place123',
  displayName: { text: 'REWE' },
  formattedAddress: 'Musterstraße 1, 10115 Berlin',
  location: { latitude: 52.52, longitude: 13.405 },
  types: ['supermarket', 'food'],
  rating: 4.2,
  userRatingCount: 150,
  ...overrides,
});

describe('PlacesMapper', () => {
  describe('fromApiResponse', () => {
    it('maps a place to PlaceResult', () => {
      const result = PlacesMapper.fromApiResponse({ places: [rawPlace()] });

      expect(result).toEqual([
        {
          id: 'ChIJ_place123',
          name: 'REWE',
          formattedAddress: 'Musterstraße 1, 10115 Berlin',
          coordinates: { latitude: 52.52, longitude: 13.405 },
          types: ['supermarket', 'food'],
          rating: 4.2,
          userRatingCount: 150,
        },
      ]);
    });

    it('maps multiple places', () => {
      const result = PlacesMapper.fromApiResponse({
        places: [rawPlace({ id: 'a' }), rawPlace({ id: 'b' })],
      });

      expect(result).toHaveLength(2);
    });

    it('returns undefined when places array is empty', () => {
      expect(PlacesMapper.fromApiResponse({ places: [] })).toBeUndefined();
    });

    it('returns undefined when places key is missing', () => {
      expect(PlacesMapper.fromApiResponse({})).toBeUndefined();
    });

    it('maps optional rating and userRatingCount as undefined when absent', () => {
      const place = rawPlace();
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-explicit-any
      delete (place as any).rating;
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-explicit-any
      delete (place as any).userRatingCount;

      const [result] = PlacesMapper.fromApiResponse({ places: [place] }) ?? [];

      expect(result?.rating).toBeUndefined();
      expect(result?.userRatingCount).toBeUndefined();
    });
  });
});
