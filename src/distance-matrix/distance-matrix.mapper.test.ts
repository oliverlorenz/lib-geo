import { describe, expect, it } from 'vitest';
import { DistanceMatrixMapper } from './distance-matrix.mapper.js';

const okElement = {
  status: 'OK',
  distance: { value: 288000, text: '288 km' },
  duration: { value: 9000, text: '2.5 hours' },
};

describe('DistanceMatrixMapper', () => {
  describe('fromApiResponse', () => {
    it('returns mapped matrix for a valid 1×1 response', () => {
      const result = DistanceMatrixMapper.fromApiResponse({
        status: 'OK',
        rows: [{ elements: [okElement] }],
      });

      expect(result).toEqual([[{ distanceMeters: 288000, durationSeconds: 9000 }]]);
    });

    it('returns a 2×2 matrix for two origins and two destinations', () => {
      const result = DistanceMatrixMapper.fromApiResponse({
        status: 'OK',
        rows: [{ elements: [okElement, okElement] }, { elements: [okElement, okElement] }],
      });

      expect(result).toHaveLength(2);
      expect(result?.[0]).toHaveLength(2);
    });

    it('returns undefined cell for element with non-OK status', () => {
      const result = DistanceMatrixMapper.fromApiResponse({
        status: 'OK',
        rows: [{ elements: [{ status: 'ZERO_RESULTS' }] }],
      });

      expect(result).toEqual([[undefined]]);
    });

    it('returns undefined when rows array is empty', () => {
      const result = DistanceMatrixMapper.fromApiResponse({ status: 'OK', rows: [] });

      expect(result).toBeUndefined();
    });
  });
});
