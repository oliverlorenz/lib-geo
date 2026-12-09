import { describe, expect, it } from 'vitest';
import { GoogleApiStatus } from './google-api-status.js';

describe('GoogleApiStatus', () => {
  describe('assertSuccessful', () => {
    it('does not throw for status OK', () => {
      expect(() => GoogleApiStatus.assertSuccessful('Geocoding', { status: 'OK' })).not.toThrow();
    });

    it('does not throw for status ZERO_RESULTS', () => {
      expect(() =>
        GoogleApiStatus.assertSuccessful('Geocoding', { status: 'ZERO_RESULTS' }),
      ).not.toThrow();
    });

    it('throws with API name, status and error message for REQUEST_DENIED', () => {
      expect(() =>
        GoogleApiStatus.assertSuccessful('Geocoding', {
          status: 'REQUEST_DENIED',
          error_message: 'The provided API key is invalid.',
        }),
      ).toThrow(
        'Google Geocoding API returned status REQUEST_DENIED: The provided API key is invalid.',
      );
    });

    it('throws with API name and status when no error message is present', () => {
      expect(() =>
        GoogleApiStatus.assertSuccessful('Elevation', { status: 'OVER_QUERY_LIMIT' }),
      ).toThrow('Google Elevation API returned status OVER_QUERY_LIMIT');
    });
  });
});
